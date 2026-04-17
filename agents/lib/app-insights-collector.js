/**
 * @module AppInsightsCollector
 *
 * Queries Azure App Insights and Azure Monitor to collect request metrics,
 * CPU, and memory data for a specific performance test execution window.
 *
 * Requires Azure CLI to be authenticated before use (az login or AzureCLI@2 task).
 *
 * Usage (standalone):
 *   const { AppInsightsCollector } = require('./app-insights-collector');
 *   const collector = new AppInsightsCollector({ subscriptionId, resourceGroup, appInsightsName, appServiceName });
 *   await collector.init();
 *   const data = await collector.collect({ startTime, endTime, endpointName, k6Metrics });
 */

const https = require("https");
const { execSync } = require("child_process");
const { Buffer } = require("buffer");

class AppInsightsCollector {
  /**
   * @param {object} config
   * @param {string} config.subscriptionId   - Azure subscription ID
   * @param {string} config.resourceGroup    - Resource group containing App Insights
   * @param {string} config.appInsightsName  - App Insights component name
   * @param {string} config.appServiceName   - App Service name (for CPU/memory metrics)
   */
  constructor({ subscriptionId, resourceGroup, appInsightsName, appServiceName }) {
    this.subscriptionId = subscriptionId;
    this.resourceGroup = resourceGroup;
    this.appInsightsName = appInsightsName;
    this.appServiceName = appServiceName;
    this.appId = null;
    this._aiToken = null;
  }

  /**
   * Initialize: resolve App Insights App ID and fetch Azure tokens.
   * Must be called before collect().
   */
  async init() {
    console.log(`  🔍 Resolving App Insights: ${this.appInsightsName}...`);
    this.appId = execSync(
      `az resource show --subscription "${this.subscriptionId}" --resource-group "${this.resourceGroup}" --resource-type "Microsoft.Insights/components" --name "${this.appInsightsName}" --query "properties.AppId" -o tsv`,
      { encoding: "utf-8" }
    ).trim();

    console.log(`  🔑 Acquiring Azure tokens...`);
    this._aiToken = execSync(
      `az account get-access-token --subscription "${this.subscriptionId}" --resource "https://api.applicationinsights.io" --query accessToken -o tsv`,
      { encoding: "utf-8" }
    ).trim();

    console.log(`  ✅ Connected to App ID: ${this.appId}`);
  }

  /**
   * Collect all metrics for a given test execution window.
   *
   * @param {object} params
   * @param {string} params.startTime    - ISO UTC start time (e.g. "2026-04-14T10:20:00Z")
   * @param {string} params.endTime      - ISO UTC end time
   * @param {string} params.endpointName - App Insights request name (e.g. "GET /api/models")
   * @param {object} params.k6Metrics    - Raw k6 metrics object from summary JSON
   * @param {object} params.k6Meta       - Raw k6 _meta object from summary JSON
   * @returns {Promise<object>} Collected data for PDF generation
   */
  async collect({ startTime, endTime, endpointName, k6Metrics, k6Meta }) {
    console.log(`  📊 Querying App Insights for: ${endpointName}`);
    console.log(`     Window: ${startTime} → ${endTime}`);

    const [requestSummary, requestTimeline, cpuMemoryTimeline] = await Promise.all([
      this._getRequestSummary(startTime, endTime, endpointName),
      this._getRequestTimeline(startTime, endTime, endpointName),
      this._getCpuMemoryTimeline(startTime, endTime),
    ]);

    return {
      appInsightsName: this.appInsightsName,
      appServiceName: this.appServiceName,
      testWindow: { startTime, endTime },
      endpointName,
      requestSummary,
      requestTimeline,
      cpuMemoryTimeline,
      k6Metrics,
      k6Meta,
    };
  }

  // ---------------------------------------------------------------------------
  // App Insights queries
  // ---------------------------------------------------------------------------

  async _getRequestSummary(startTime, endTime, endpointName) {
    // First, try exact match
    let query = `
      requests
      | where timestamp >= datetime(${startTime}) and timestamp < datetime(${endTime})
      | where name == "${endpointName}"
      | summarize
          totalRequests  = count(),
          avgDuration    = iif(count() == 0, real(null), avg(duration)),
          minDuration    = min(duration),
          medianDuration = percentile(duration, 50),
          maxDuration    = max(duration),
          p90Duration    = percentile(duration, 90),
          p95Duration    = percentile(duration, 95),
          failedRequests = countif(success == false),
          failureRate    = iif(count() == 0, real(null), round(100.0 * countif(success == false) / count(), 2))
    `;
    let result = await this._queryAppInsights(query);
    let summary = this._rowToObject(result);

    // If no requests found, try a contains match and log available names
    if (!summary || summary.totalRequests === 0) {
      const endpointPath = endpointName.replace(/^(GET|POST|PUT|DELETE|PATCH)\s+/, "");
      console.log(`  ⚠️  No exact match for "${endpointName}". Trying contains match on "${endpointPath}"...`);

      // Discover what request names exist in the time window
      const discoverQuery = `
        requests
        | where timestamp >= datetime(${startTime}) and timestamp < datetime(${endTime})
        | where name contains "${endpointPath}" or url contains "${endpointPath}"
        | summarize count() by name
        | order by count_ desc
        | take 10
      `;
      const discoverResult = await this._queryAppInsights(discoverQuery);
      const discoveredNames = this._tableToArray(discoverResult);

      if (discoveredNames.length > 0) {
        const bestMatch = discoveredNames[0].name;
        console.log(
          `  🔍 Found matching request names: ${discoveredNames.map((d) => `"${d.name}" (${d.count_})`).join(", ")}`
        );
        console.log(`  🎯 Using best match: "${bestMatch}"`);

        query = `
          requests
          | where timestamp >= datetime(${startTime}) and timestamp < datetime(${endTime})
          | where name == "${bestMatch}"
          | summarize
              totalRequests  = count(),
              avgDuration    = iif(count() == 0, real(null), avg(duration)),
              minDuration    = min(duration),
              medianDuration = percentile(duration, 50),
              maxDuration    = max(duration),
              p90Duration    = percentile(duration, 90),
              p95Duration    = percentile(duration, 95),
              failedRequests = countif(success == false),
              failureRate    = iif(count() == 0, real(null), round(100.0 * countif(success == false) / count(), 2))
        `;
        result = await this._queryAppInsights(query);
        summary = this._rowToObject(result);
      } else {
        // Log all available request names for debugging
        const allNamesQuery = `
          requests
          | where timestamp >= datetime(${startTime}) and timestamp < datetime(${endTime})
          | summarize count() by name
          | order by count_ desc
          | take 15
        `;
        const allNamesResult = await this._queryAppInsights(allNamesQuery);
        const allNames = this._tableToArray(allNamesResult);
        if (allNames.length > 0) {
          console.log(`  ℹ️  Available request names in this window:`);
          allNames.forEach((n) => console.log(`       - "${n.name}" (${n.count_} requests)`));
        } else {
          console.log(`  ℹ️  No requests found at all in this time window.`);
        }
      }
    }

    return summary;
  }

  async _getRequestTimeline(startTime, endTime, endpointName) {
    // Try exact match first, then contains match on the path portion
    let query = `
      requests
      | where timestamp >= datetime(${startTime}) and timestamp < datetime(${endTime})
      | where name == "${endpointName}"
      | summarize
          requests    = count(),
          avgDuration = avg(duration),
          maxDuration = max(duration),
          failures    = countif(success == false)
        by bin(timestamp, 5m)
      | order by timestamp asc
    `;
    let result = await this._queryAppInsights(query);
    let timeline = this._tableToArray(result);

    if (timeline.length === 0) {
      const endpointPath = endpointName.replace(/^(GET|POST|PUT|DELETE|PATCH)\s+/, "");
      query = `
        requests
        | where timestamp >= datetime(${startTime}) and timestamp < datetime(${endTime})
        | where name contains "${endpointPath}" or url contains "${endpointPath}"
        | summarize
            requests    = count(),
            avgDuration = avg(duration),
            maxDuration = max(duration),
            failures    = countif(success == false)
          by bin(timestamp, 5m)
        | order by timestamp asc
      `;
      result = await this._queryAppInsights(query);
      timeline = this._tableToArray(result);
    }

    return timeline;
  }

  // ---------------------------------------------------------------------------
  // App Insights — CPU / Memory via performanceCounters table
  // More reliable than Azure Monitor REST API for containerised App Service.
  // ---------------------------------------------------------------------------

  async _getCpuMemoryTimeline(startTime, endTime) {
    const query = `
      performanceCounters
      | where timestamp >= datetime(${startTime}) and timestamp < datetime(${endTime})
      | where name in ("% Processor Time", "Private Bytes")
      | summarize
          cpuAvg      = avgif(value, name == "% Processor Time"),
          cpuMax      = maxif(value, name == "% Processor Time"),
          memAvgBytes = avgif(value, name == "Private Bytes"),
          memMaxBytes = maxif(value, name == "Private Bytes")
        by bin(timestamp, 5m)
      | order by timestamp asc
    `;
    const result = await this._queryAppInsights(query);
    return this._tableToArray(result).map((p) => ({
      timestamp: p.timestamp,
      cpuAvg: p.cpuAvg ?? null,
      cpuMax: p.cpuMax ?? null,
      memAvgBytes: p.memAvgBytes ?? null,
      memMaxBytes: p.memMaxBytes ?? null,
      memAvgMB: p.memAvgBytes !== null && p.memAvgBytes !== undefined ? Math.round(p.memAvgBytes / 1024 / 1024) : null,
      memMaxMB: p.memMaxBytes !== null && p.memMaxBytes !== undefined ? Math.round(p.memMaxBytes / 1024 / 1024) : null,
    }));
  }

  // ---------------------------------------------------------------------------
  // HTTP helpers
  // ---------------------------------------------------------------------------

  _queryAppInsights(query) {
    const body = JSON.stringify({ query });
    return this._post("api.applicationinsights.io", `/v1/apps/${this.appId}/query`, body, this._aiToken);
  }

  _post(hostname, path, body, token) {
    return new Promise((resolve, reject) => {
      const options = {
        hostname,
        path,
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
          "Content-Length": Buffer.byteLength(body),
        },
      };
      const req = https.request(options, (res) => {
        let d = "";
        res.on("data", (c) => (d += c));
        res.on("end", () => {
          try {
            const parsed = JSON.parse(d);
            if (parsed.error) {
              reject(new Error(parsed.error.message));
            } else {
              resolve(parsed);
            }
          } catch {
            reject(new Error(`Failed to parse response: ${d.substring(0, 200)}`));
          }
        });
      });
      req.on("error", reject);
      req.write(body);
      req.end();
    });
  }

  _get(hostname, path, token) {
    return new Promise((resolve, reject) => {
      const options = {
        hostname,
        path,
        method: "GET",
        headers: { Authorization: `Bearer ${token}` },
      };
      const req = https.request(options, (res) => {
        let d = "";
        res.on("data", (c) => (d += c));
        res.on("end", () => {
          try {
            resolve(JSON.parse(d));
          } catch {
            reject(new Error(`Failed to parse response: ${d.substring(0, 200)}`));
          }
        });
      });
      req.on("error", reject);
      req.end();
    });
  }

  // ---------------------------------------------------------------------------
  // Result parsers
  // ---------------------------------------------------------------------------

  _rowToObject(result) {
    const table = result?.tables?.[0];
    if (!table || !table.rows?.length) {
      return null;
    }
    const cols = table.columns.map((c) => c.name);
    return Object.fromEntries(cols.map((c, i) => [c, table.rows[0][i]]));
  }

  _tableToArray(result) {
    const table = result?.tables?.[0];
    if (!table) {
      return [];
    }
    const cols = table.columns.map((c) => c.name);
    return table.rows.map((row) => Object.fromEntries(cols.map((c, i) => [c, row[i]])));
  }
}

module.exports = { AppInsightsCollector };
