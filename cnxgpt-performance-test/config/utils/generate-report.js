const fs = require("fs");
const path = require("path");

const reportsDir = path.resolve(__dirname, "..", "..", "reports");

function generateReport() {
  const summaryFiles = fs
    .readdirSync(reportsDir)
    .filter((f) => f.endsWith(".json"))
    .sort()
    .reverse();

  if (!summaryFiles.length) {
    console.error("No JSON summary files found in reports/");
    process.exit(1);
  }

  const allResults = summaryFiles.map((file) => {
    const data = JSON.parse(fs.readFileSync(path.join(reportsDir, file), "utf-8"));
    const meta = data._meta || {};
    const name = meta.script ? meta.script.replace(".pt.js", "") : file.replace(".json", "");
    return {
      name,
      data,
      scenario: meta.scenario || "—",
      timestamp: meta.timestamp || "—",
      runId: meta.runId || "unknown",
      file,
    };
  });

  // Group by runId so all tests in the same batch are together
  const runs = {};
  for (const r of allResults) {
    const runKey = r.runId;
    if (!runs[runKey]) {
      runs[runKey] = [];
    }
    runs[runKey].push(r);
  }

  // Sort runs by key descending (latest first), push 'unknown' to the bottom
  const sortedRunKeys = Object.keys(runs).sort((a, b) => {
    if (a === "unknown") {
      return 1;
    }
    if (b === "unknown") {
      return -1;
    }
    return b.localeCompare(a);
  });

  const timestamp = new Date().toISOString().replace("T", " ").slice(0, 19);
  const html = buildHtml(runs, sortedRunKeys, allResults.length, timestamp);
  const outputPath = path.join(reportsDir, "report.html");
  fs.writeFileSync(outputPath, html);
  console.log(`📊 Report generated: ${outputPath}`);
}

function getMetric(metrics, key, stat) {
  const m = metrics[key];
  if (!m) {
    return "—";
  }
  const val = m[stat];
  if (val === undefined || val === null) {
    return "—";
  }
  if (stat === "rate" || stat === "value") {
    if (typeof val === "number" && val <= 1 && key === "http_req_failed") {
      return (val * 100).toFixed(2) + "%";
    }
  }
  if (typeof val === "number" && stat !== "count" && stat !== "passes" && stat !== "fails") {
    return val > 100 ? (val / 1000).toFixed(2) + "s" : val.toFixed(2) + "ms";
  }
  return val;
}

function getCount(metrics, key) {
  const m = metrics[key];
  if (!m) {
    return 0;
  }
  return m.count || m.value || 0;
}

function formatBytes(bytes) {
  if (bytes === 0 || bytes === "—") {
    return "0 B";
  }
  if (bytes > 1048576) {
    return (bytes / 1048576).toFixed(2) + " MB";
  }
  if (bytes > 1024) {
    return (bytes / 1024).toFixed(1) + " KB";
  }
  return bytes + " B";
}

function buildHtml(runs, sortedRunKeys, totalFiles, reportTimestamp) {
  // Parse breakpoint JSONL detail file and compute per-stage metrics
  function parseBreakpointData(meta) {
    if (!meta || !meta.stages || !meta.detailFile) {
      return null;
    }
    const detailPath = meta.detailFile;
    if (!fs.existsSync(detailPath)) {
      return null;
    }

    // Stage time boundaries in seconds
    const stageBoundaries = [];
    let cumulative = 0;
    for (const stage of meta.stages) {
      const durationSec = parseInt(stage.duration) * (stage.duration.includes("m") ? 60 : 1);
      stageBoundaries.push({ start: cumulative, end: cumulative + durationSec, ...stage });
      cumulative += durationSec;
    }

    // Read JSONL and collect http_req_duration points
    const lines = fs.readFileSync(detailPath, "utf-8").split("\n");
    let testStartTime = null;
    const points = [];

    for (const line of lines) {
      if (!line.trim()) {
        continue;
      }
      try {
        const entry = JSON.parse(line);
        if (entry.type === "Point" && entry.metric === "http_req_duration") {
          const ts = new Date(entry.data.time).getTime();
          if (!testStartTime) {
            testStartTime = ts;
          }
          points.push({
            elapsed: (ts - testStartTime) / 1000,
            duration: entry.data.value,
          });
        }
        if (entry.type === "Point" && entry.metric === "http_req_failed" && !testStartTime) {
          testStartTime = new Date(entry.data.time).getTime();
        }
      } catch {
        // skip malformed lines
      }
    }

    if (points.length === 0) {
      return null;
    }

    // Compute per-stage metrics
    const stageResults = stageBoundaries.map((stage) => {
      const stagePoints = points.filter((p) => p.elapsed >= stage.start && p.elapsed < stage.end);
      const durations = stagePoints.map((p) => p.duration);
      if (durations.length === 0) {
        return { ...stage, requests: 0, avg: 0, min: 0, max: 0, p95: 0, errorRate: 0, reqPerSec: 0 };
      }
      durations.sort((a, b) => a - b);
      const sum = durations.reduce((a, b) => a + b, 0);
      const durationSec = stage.end - stage.start;
      return {
        ...stage,
        requests: durations.length,
        avg: sum / durations.length,
        min: durations[0],
        max: durations[durations.length - 1],
        p95: durations[Math.floor(durations.length * 0.95)],
        reqPerSec: (durations.length / durationSec).toFixed(1),
      };
    });

    // Now read JSONL again for http_req_failed to get error counts per stage
    const failPoints = [];
    for (const line of lines) {
      if (!line.trim()) {
        continue;
      }
      try {
        const entry = JSON.parse(line);
        if (entry.type === "Point" && entry.metric === "http_req_failed") {
          const ts = new Date(entry.data.time).getTime();
          failPoints.push({
            elapsed: (ts - testStartTime) / 1000,
            failed: entry.data.value === 1,
          });
        }
      } catch {
        // skip
      }
    }

    stageResults.forEach((stage) => {
      const stageFails = failPoints.filter((p) => p.elapsed >= stage.start && p.elapsed < stage.end);
      const failCount = stageFails.filter((p) => p.failed).length;
      stage.errors = failCount;
      stage.errorRate = stageFails.length > 0 ? ((failCount / stageFails.length) * 100).toFixed(1) : "0.0";
    });

    // Identify breakpoint: first stage where error rate > 5% or avg response > 10s
    let breakpointStage = null;
    for (const stage of stageResults) {
      if (parseFloat(stage.errorRate) > 5 || stage.avg > 10000) {
        breakpointStage = stage.label;
        break;
      }
    }

    return { stageResults, breakpointStage };
  }
  const runSections = sortedRunKeys
    .map((runKey, runIndex) => {
      const results = runs[runKey];
      const isLatest = runIndex === 0;
      const firstTimestamp = results[0]?.timestamp || "—";
      const runLabel = firstTimestamp !== "—" ? firstTimestamp.replace("T", " ").slice(0, 19) : runKey;
      const scenario = [...new Set(results.map((r) => r.scenario))].join(", ");
      const releaseVersion = results[0]?.data?._meta?.releaseVersion || "—";
      const envUrl = results[0]?.data?._meta?.environment || "—";

      const summaryRows = results
        .map((r) => {
          const m = r.data.metrics;
          const checks = m.checks || {};
          const passed = (checks.passes || 0) > 0 && (checks.fails || 0) === 0;
          const statusClass = passed ? "pass" : "fail";
          const statusIcon = passed ? "✅" : "❌";
          const totalChecks = (checks.passes || 0) + (checks.fails || 0);
          const actualVUs = m.vus ? m.vus.max : "—";
          const configuredVUs = r.data._meta?.configuredVUs;
          const vusDisplay = configuredVUs ? `${actualVUs} / ${configuredVUs}` : actualVUs;
          const iters = getCount(m, "iterations");
          const duration = m.iteration_duration ? ((m.iteration_duration.avg * iters) / 1000).toFixed(0) + "s" : "—";
          const buildUrl = r.data._meta?.buildUrl || "Local Run";
          const sourceCell =
            buildUrl !== "Local Run" ? `<a href="${buildUrl}" target="_blank">Pipeline</a>` : "Local Run";
          const description = r.data._meta?.description || "—";

          // AI Analysis column
          const analysis = r.data._meta?.analysis;
          let analysisCell = '<span class="ai-na">—</span>';
          if (analysis) {
            const severityClass = `ai-${analysis.severity || "unknown"}`;
            analysisCell = `<div class="ai-cell"><span class="ai-badge ${severityClass}">${(analysis.severity || "unknown").toUpperCase()}</span><span class="ai-text">${analysis.observation || "—"}</span></div>`;
          }

          return `
          <tr class="${statusClass}">
            <td>${statusIcon} ${r.name}</td>
            <td>${r.scenario}</td>
            <td class="desc-cell">${description}</td>
            <td>${getMetric(m, "http_req_duration", "avg")}</td>
            <td>${getMetric(m, "http_req_duration", "min")}</td>
            <td>${getMetric(m, "http_req_duration", "med")}</td>
            <td>${getMetric(m, "http_req_duration", "max")}</td>
            <td>${getMetric(m, "http_req_duration", "p(90)")}</td>
            <td>${getMetric(m, "http_req_duration", "p(95)")}</td>
            <td>${getCount(m, "http_reqs")}</td>
            <td>${getMetric(m, "http_req_failed", "value")}</td>
            <td>${checks.passes || 0} / ${totalChecks}</td>
            <td>${vusDisplay}</td>
            <td>${iters}</td>
            <td>${duration}</td>
            <td>${analysisCell}</td>
            <td>${sourceCell}</td>
          </tr>`;
        })
        .join("\n");

      const detailSections = results
        .map((r) => {
          const m = r.data.metrics;
          const checks = m.checks || {};
          const statusCounters = [
            "status_200",
            "status_400",
            "status_401",
            "status_403",
            "status_404",
            "status_500",
            "status_502",
            "status_503",
            "status_504",
          ];
          const statusRows = statusCounters
            .filter((s) => getCount(m, s) > 0)
            .map((s) => `<tr><td>${s.replace("status_", "HTTP ")}</td><td>${getCount(m, s)}</td></tr>`)
            .join("\n");

          return `
          <div class="detail-card">
            <h3>${r.name} <span style="font-size:13px; color:#666; font-weight:400;">— ${r.scenario}</span></h3>
            <div class="detail-grid">
              <div>
                <h4>Response Time</h4>
                <table>
                  <tr><td>Average</td><td>${getMetric(m, "http_req_duration", "avg")}</td></tr>
                  <tr><td>Minimum</td><td>${getMetric(m, "http_req_duration", "min")}</td></tr>
                  <tr><td>Median</td><td>${getMetric(m, "http_req_duration", "med")}</td></tr>
                  <tr><td>Maximum</td><td>${getMetric(m, "http_req_duration", "max")}</td></tr>
                  <tr><td>P90</td><td>${getMetric(m, "http_req_duration", "p(90)")}</td></tr>
                  <tr><td>P95</td><td>${getMetric(m, "http_req_duration", "p(95)")}</td></tr>
                </table>
              </div>
              <div>
                <h4>Network</h4>
                <table>
                  <tr><td>Requests</td><td>${getCount(m, "http_reqs")}</td></tr>
                  <tr><td>Failed</td><td>${getMetric(m, "http_req_failed", "value")}</td></tr>
                  <tr><td>Data Received</td><td>${formatBytes(getCount(m, "data_received"))}</td></tr>
                  <tr><td>Data Sent</td><td>${formatBytes(getCount(m, "data_sent"))}</td></tr>
                </table>
              </div>
              <div>
                <h4>Status Codes</h4>
                <table>${statusRows || "<tr><td colspan='2'>No data</td></tr>"}</table>
              </div>
              <div>
                <h4>Checks</h4>
                <table>
                  <tr><td>Passed</td><td>${checks.passes || 0}</td></tr>
                  <tr><td>Failed</td><td>${checks.fails || 0}</td></tr>
                </table>
              </div>
              <div>
                <h4>Execution</h4>
                <table>
                  <tr><td>VUs (peak)</td><td>${m.vus ? m.vus.max : "—"}</td></tr>
                  ${r.data._meta?.configuredVUs ? `<tr><td>VUs (configured)</td><td>${r.data._meta.configuredVUs}</td></tr>` : ""}
                  <tr><td>Iterations</td><td>${getCount(m, "iterations")}</td></tr>
                  <tr><td>Total Duration</td><td>${m.iteration_duration ? ((m.iteration_duration.avg * getCount(m, "iterations")) / 1000).toFixed(0) + "s" : "—"}</td></tr>
                  <tr><td>Req/s</td><td>${m.http_reqs ? m.http_reqs.rate.toFixed(2) : "—"}</td></tr>
                </table>
              </div>
            </div>
            ${(() => {
              if (r.scenario !== "breakpointTest" || !r.data._meta) {
                return "";
              }
              const bp = parseBreakpointData(r.data._meta);
              if (!bp) {
                return "";
              }
              const bpBanner = bp.breakpointStage
                ? `<div class="bp-banner bp-fail">⚠️ Breakpoint identified at: <strong>${bp.breakpointStage}</strong> (error rate &gt; 5% or avg response &gt; 10s)</div>`
                : `<div class="bp-banner bp-pass">✅ No breakpoint detected — all stages within acceptable thresholds</div>`;

              const stageRows = bp.stageResults
                .map((s) => {
                  const isBreak = parseFloat(s.errorRate) > 5 || s.avg > 10000;
                  const rowClass = isBreak ? "bp-stage-fail" : s.requests === 0 ? "bp-stage-empty" : "";
                  const fmtAvg = s.avg > 100 ? (s.avg / 1000).toFixed(2) + "s" : s.avg.toFixed(0) + "ms";
                  const fmtMin = s.min > 100 ? (s.min / 1000).toFixed(2) + "s" : s.min.toFixed(0) + "ms";
                  const fmtMax = s.max > 100 ? (s.max / 1000).toFixed(2) + "s" : s.max.toFixed(0) + "ms";
                  const fmtP95 = s.p95 > 100 ? (s.p95 / 1000).toFixed(2) + "s" : (s.p95 || 0).toFixed(0) + "ms";
                  return `<tr class="${rowClass}">
                    <td>${s.label}</td>
                    <td>${s.duration}</td>
                    <td>${s.targetRate} req/s</td>
                    <td>${s.reqPerSec} req/s</td>
                    <td>${s.requests}</td>
                    <td>${fmtAvg}</td>
                    <td>${fmtMin}</td>
                    <td>${fmtMax}</td>
                    <td>${fmtP95}</td>
                    <td>${s.errors || 0}</td>
                    <td>${s.errorRate}%</td>
                  </tr>`;
                })
                .join("\n");

              return `
              <div class="bp-section">
                <h4>🔍 Breakpoint Analysis</h4>
                ${bpBanner}
                <table class="bp-table">
                  <thead>
                    <tr>
                      <th>Stage</th><th>Duration</th><th>Target Rate</th><th>Actual Rate</th><th>Requests</th><th>Avg</th><th>Min</th><th>Max</th><th>P95</th><th>Errors</th><th>Error Rate</th>
                    </tr>
                  </thead>
                  <tbody>${stageRows}</tbody>
                </table>
              </div>`;
            })()}
            ${(() => {
              const analysis = r.data._meta?.analysis;
              if (!analysis) {
                return "";
              }
              const severityClass = `ai-${analysis.severity || "unknown"}`;
              return `
              <div class="ai-section">
                <h4>🤖 AI Analysis</h4>
                <div class="ai-detail">
                  <span class="ai-badge ${severityClass}">${(analysis.severity || "unknown").toUpperCase()}</span>
                  <p><strong>Observation:</strong> ${analysis.observation || "—"}</p>
                  <p><strong>Recommendation:</strong> ${analysis.recommendation || "—"}</p>
                </div>
              </div>`;
            })()}
          </div>`;
        })
        .join("\n");

      return `
      <div class="run-section ${isLatest ? "latest" : "previous"}">
        <div class="run-header" onclick="this.parentElement.classList.toggle('collapsed')">
          <h2>${isLatest ? "🟢 Latest Run" : "⏱ Previous Run"} — ${runLabel} <span class="run-badge">${scenario} · ${results.length} test(s)</span> <span class="run-badge">🏷 ${releaseVersion}</span></h2>
          <span class="toggle-icon">▼</span>
        </div>
        <div class="run-body">
          ${envUrl !== "—" ? `<div class="env-banner">🌐 Environment: <a href="${envUrl}" target="_blank">${envUrl}</a></div>` : ""}
          <table class="summary-table">
            <thead>
              <tr>
                <th>Test</th><th>Scenario</th><th>Description</th><th>Avg</th><th>Min</th><th>Med</th><th>Max</th><th>P90</th><th>P95</th><th>Reqs</th><th>Failed</th><th>Checks</th><th>VUs (peak/cfg)</th><th>Iters</th><th>Duration</th><th>AI Analysis</th><th>Source</th>
              </tr>
            </thead>
            <tbody>${summaryRows}</tbody>
          </table>
          <h3 style="font-size:16px; margin:16px 0 12px;">Details</h3>
          ${detailSections}
        </div>
      </div>`;
    })
    .join("\n");

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>K6 Performance Test Report</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #f5f5f5; color: #333; padding: 24px; }
    h1 { font-size: 24px; margin-bottom: 4px; }
    .timestamp { color: #666; font-size: 14px; margin-bottom: 24px; }
    .run-section { margin-bottom: 32px; }
    .run-header { display: flex; justify-content: space-between; align-items: center; cursor: pointer; background: #1a1a2e; color: #fff; padding: 12px 20px; border-radius: 8px 8px 0 0; user-select: none; }
    .run-header h2 { font-size: 16px; font-weight: 600; }
    .run-badge { font-size: 12px; font-weight: 400; opacity: 0.8; margin-left: 8px; }
    .toggle-icon { font-size: 12px; transition: transform 0.2s; }
    .run-section.collapsed .toggle-icon { transform: rotate(-90deg); }
    .run-section.collapsed .run-body { display: none; }
    .run-section.previous .run-header { background: #444; }
    .run-body { background: #fff; border-radius: 0 0 8px 8px; padding: 20px; box-shadow: 0 1px 3px rgba(0,0,0,0.1); }
    .summary-table { width: 100%; border-collapse: collapse; margin-bottom: 16px; }
    .summary-table th { background: #f0f0f0; color: #333; padding: 10px 12px; text-align: left; font-size: 12px; border-bottom: 2px solid #ddd; }
    .summary-table td { padding: 8px 12px; border-bottom: 1px solid #eee; font-size: 13px; }
    .summary-table tr.pass td:first-child { border-left: 4px solid #22c55e; }
    .summary-table tr.fail td:first-child { border-left: 4px solid #ef4444; }
    .summary-table tr:hover { background: #f9f9f9; }
    .detail-card { background: #fafafa; border-radius: 8px; padding: 16px; margin-bottom: 12px; border: 1px solid #eee; }
    .detail-card h3 { font-size: 15px; margin-bottom: 12px; padding-bottom: 6px; border-bottom: 1px solid #ddd; }
    .detail-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 14px; }
    .detail-grid h4 { font-size: 12px; color: #666; margin-bottom: 6px; }
    .detail-grid table { width: 100%; font-size: 12px; }
    .detail-grid td { padding: 3px 0; }
    .detail-grid td:last-child { text-align: right; font-weight: 600; }
    .bp-section { margin-top: 16px; border-top: 2px solid #1a1a2e; padding-top: 16px; }
    .bp-section h4 { font-size: 14px; margin-bottom: 10px; }
    .bp-banner { padding: 10px 16px; border-radius: 6px; font-size: 13px; margin-bottom: 12px; }
    .bp-pass { background: #f0fdf4; border: 1px solid #22c55e; color: #166534; }
    .bp-fail { background: #fef2f2; border: 1px solid #ef4444; color: #991b1b; }
    .bp-table { width: 100%; border-collapse: collapse; font-size: 12px; }
    .bp-table th { background: #f0f0f0; padding: 8px 10px; text-align: left; border-bottom: 2px solid #ddd; }
    .bp-table td { padding: 6px 10px; border-bottom: 1px solid #eee; }
    .bp-stage-fail { background: #fef2f2; }
    .bp-stage-fail td { color: #991b1b; font-weight: 600; }
    .bp-stage-empty td { color: #999; }
    .summary-table a { color: #2563eb; text-decoration: none; font-weight: 600; }
    .summary-table a:hover { text-decoration: underline; }
    .ai-badge { display: inline-block; padding: 3px 10px; border-radius: 12px; font-size: 11px; font-weight: 700; letter-spacing: 0.5px; white-space: nowrap; }
    .ai-healthy { background: #dcfce7; color: #166534; }
    .ai-warning { background: #fef9c3; color: #854d0e; }
    .ai-critical { background: #fecaca; color: #991b1b; }
    .ai-unknown { background: #e5e7eb; color: #374151; }
    .ai-na { color: #999; }
    .ai-cell { display: flex; align-items: flex-start; gap: 8px; }
    .ai-text { font-size: 12px; color: #444; line-height: 1.4; }
    .ai-section { margin-top: 16px; border-top: 2px solid #6366f1; padding-top: 16px; }
    .ai-section h4 { font-size: 14px; margin-bottom: 10px; }
    .ai-detail { background: #f8f7ff; border: 1px solid #c7d2fe; border-radius: 8px; padding: 14px 18px; font-size: 13px; }
    .ai-detail p { margin: 6px 0; }
    .ai-detail .ai-badge { margin-bottom: 8px; }
    .env-banner { background: #eef6ff; border: 1px solid #93c5fd; border-radius: 6px; padding: 10px 16px; margin-bottom: 16px; font-size: 13px; color: #1e40af; }
    .env-banner a { color: #2563eb; text-decoration: none; font-weight: 600; }
    .env-banner a:hover { text-decoration: underline; }
    .desc-cell { font-size: 12px; color: #555; font-style: italic; max-width: 220px; }
  </style>
</head>
<body>
  <h1>K6 Performance Test Report</h1>
  <p class="timestamp">Generated: ${reportTimestamp} — ${totalFiles} result(s) across ${sortedRunKeys.length} run(s)</p>
  ${runSections}
</body>
</html>`;
}

module.exports = { generateReport };

if (require.main === module) {
  generateReport();
}
