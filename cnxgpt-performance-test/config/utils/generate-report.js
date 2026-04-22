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
      const environment = results[0]?.data?._meta?.environment || "";

      // Check for combined PDF report
      const pdfDir = path.join(reportsDir, "pdf");
      const combinedPdfFiles = fs.existsSync(pdfDir)
        ? fs.readdirSync(pdfDir).filter((f) => f.startsWith("combined-report") && f.endsWith(".pdf"))
        : [];
      const combinedPdfLink =
        combinedPdfFiles.length > 0
          ? `<a href="pdf/${combinedPdfFiles[combinedPdfFiles.length - 1]}" target="_blank" class="full-report-btn" onclick="event.stopPropagation();">📄 Full Report</a>`
          : `<button class="full-report-btn" onclick="event.stopPropagation(); printRunSection(this);">📄 Full Report</button>`;

      const summaryRows = results
        .map((r) => {
          const m = r.data.metrics;
          const checks = m.checks || {};
          const totalChecks = (checks.passes || 0) + (checks.fails || 0);
          const httpFailRate =
            m.http_req_failed && m.http_req_failed.value !== null ? m.http_req_failed.value * 100 : 0;
          const statusClass = httpFailRate < 0.5 ? "pass" : httpFailRate <= 5 ? "warning" : "fail";
          const statusIcon = httpFailRate < 0.5 ? "✅" : httpFailRate <= 5 ? "⚠️" : "❌";
          const actualVUs = m.vus ? m.vus.max : "—";
          const configuredVUs = r.data._meta?.configuredVUs;
          const vusDisplay = configuredVUs ? `${actualVUs} / ${configuredVUs}` : actualVUs;
          const iters = getCount(m, "iterations");
          const duration = m.iteration_duration ? ((m.iteration_duration.avg * iters) / 1000).toFixed(0) + "s" : "—";
          const buildUrl = r.data._meta?.buildUrl || "Local Run";
          const sourceCell =
            buildUrl !== "Local Run" ? `<a href="${buildUrl}" target="_blank">Pipeline</a>` : "Local Run";

          // AI Analysis column
          const analysis = r.data._meta?.analysis;
          let analysisCell = '<span class="ai-na">—</span>';
          if (analysis) {
            const severityClass = `ai-${analysis.severity || "unknown"}`;
            analysisCell = `<div class="ai-cell"><span class="ai-badge ${severityClass}">${(analysis.severity || "unknown").toUpperCase()}</span><span class="ai-text">${analysis.observation || "—"}</span></div>`;
          }

          // AI description
          const description = r.data._meta?.description || "";

          return `
          <tr class="${statusClass}">
            <td>${statusIcon} ${r.name}${description ? `<div style="font-size:11px;color:#666;margin-top:2px;">${description}</div>` : ""}</td>
            <td>${r.scenario}</td>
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
            ${r.data._meta?.description ? `<p style="font-size:12px; color:#888; margin-bottom:12px;">${r.data._meta.description}</p>` : ""}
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
              // Stress test stage analysis
              const st = r.data._meta?.stress;
              if (r.scenario !== "stressTest" || !st || !st.stageResults) {
                return "";
              }
              const stBanner = st.failedStage
                ? `<div class="bp-banner bp-fail">⚠️ Stress failure at: <strong>${st.failedStage}</strong> — Max supported: <strong>${st.maxSupportedVUs} concurrent users</strong></div>`
                : `<div class="bp-banner bp-pass">✅ No stress failure — all stages passed up to <strong>${st.maxSupportedVUs} concurrent users</strong></div>`;

              const stageRows = st.stageResults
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
                    <td>${s.targetVUs} VUs</td>
                    <td>${s.requests}</td>
                    <td>${s.reqPerSec} req/s</td>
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
                <h4>📊 Stress Test Analysis</h4>
                ${stBanner}
                <table class="bp-table">
                  <thead>
                    <tr>
                      <th>Stage</th><th>Duration</th><th>Target VUs</th><th>Requests</th><th>Actual Rate</th><th>Avg</th><th>Min</th><th>Max</th><th>P95</th><th>Errors</th><th>Error Rate</th>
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
            ${(() => {
              // App Insights inline data (read from local pdf/ directory)
              const scriptBase = r.file.replace(".json", "");
              const dataFile = path.join(reportsDir, "pdf", `app-insights-data_${scriptBase}.json`);
              if (!fs.existsSync(dataFile)) {
                return "";
              }
              try {
                const aiData = JSON.parse(fs.readFileSync(dataFile, "utf-8"));
                const rs = aiData.requestSummary || {};
                const fmtMs = (v) => {
                  if (v === null || v === undefined || v === "NaN" || (typeof v === "number" && isNaN(v))) {
                    return "—";
                  }
                  return v > 1000 ? (v / 1000).toFixed(2) + "s" : Math.round(v) + "ms";
                };
                const fmtMB = (v) => (v !== null && v !== undefined ? v + " MB" : "—");

                // Find matching PDF file for local download link
                const pdfDir = path.join(reportsDir, "pdf");
                const pdfFiles = fs.existsSync(pdfDir)
                  ? fs.readdirSync(pdfDir).filter((f) => f.endsWith(".pdf") && f.includes(scriptBase))
                  : [];
                const pdfLink =
                  pdfFiles.length > 0
                    ? `<a href="pdf/${pdfFiles[pdfFiles.length - 1]}" target="_blank" style="font-size:12px; margin-left:12px; background:#0078d4; color:#fff; padding:4px 10px; border-radius:4px; text-decoration:none; font-weight:600;">📥 Download App Insights PDF</a>`
                    : "";

                const timeline = aiData.requestTimeline || [];
                const timelineRows = timeline
                  .map((t) => {
                    const time = new Date(t.timestamp).toISOString().slice(11, 16);
                    return `<tr><td>${time}</td><td>${t.requests}</td><td>${fmtMs(t.avgDuration)}</td><td>${fmtMs(t.maxDuration)}</td><td>${t.failures || 0}</td></tr>`;
                  })
                  .join("");

                const cpuMem = aiData.cpuMemoryTimeline || [];
                const cpuRows = cpuMem
                  .map((p) => {
                    const time = new Date(p.timestamp).toISOString().slice(11, 16);
                    return `<tr><td>${time}</td><td>${p.cpuAvg !== null && p.cpuAvg !== undefined ? p.cpuAvg.toFixed(1) : "—"}</td><td>${p.cpuMax !== null && p.cpuMax !== undefined ? p.cpuMax.toFixed(1) : "—"}</td><td>${fmtMB(p.memAvgMB)}</td><td>${fmtMB(p.memMaxMB)}</td></tr>`;
                  })
                  .join("");

                return `
                <div style="margin-top:16px; border-top:2px solid #0078d4; padding-top:16px;">
                  <h4 style="font-size:14px; margin-bottom:10px; color:#0078d4;">🔎 Azure App Insights — Server-Side Metrics ${pdfLink}</h4>
                  <div style="font-size:11px; color:#666; margin-bottom:8px;">
                    📡 Source: <strong>${aiData.appInsightsName || "—"}</strong> ·
                    Endpoint: <strong>${aiData.endpointName || "—"}</strong> ·
                    Window: ${aiData.testWindow?.startTime?.slice(11, 19) || "—"} → ${aiData.testWindow?.endTime?.slice(11, 19) || "—"}
                  </div>
                  <div style="display:grid; grid-template-columns:repeat(auto-fit,minmax(280px,1fr)); gap:14px;">
                    <div style="background:#f0f7ff; border:1px solid #cce4f7; border-radius:8px; padding:14px;">
                      <h5 style="font-size:12px; color:#004578; margin-bottom:8px;">📡 Server-Side Request Metrics</h5>
                      <table style="width:100%; font-size:12px;">
                        <tr><td>Total Requests</td><td style="text-align:right; font-weight:600;">${rs.totalRequests ?? "—"}</td></tr>
                        <tr><td>Failed</td><td style="text-align:right; font-weight:600;">${rs.failedRequests ?? 0} (${rs.failureRate !== null && rs.failureRate !== undefined && rs.failureRate !== "NaN" ? rs.failureRate + "%" : "—"})</td></tr>
                        <tr><td>Avg Duration</td><td style="text-align:right; font-weight:600;">${fmtMs(rs.avgDuration)}</td></tr>
                        <tr><td>P90 / P95</td><td style="text-align:right; font-weight:600;">${fmtMs(rs.p90Duration)} / ${fmtMs(rs.p95Duration)}</td></tr>
                        <tr><td>Max Duration</td><td style="text-align:right; font-weight:600;">${fmtMs(rs.maxDuration)}</td></tr>
                      </table>
                    </div>
                    ${
                      timelineRows
                        ? `
                    <div style="background:#f0f7ff; border:1px solid #cce4f7; border-radius:8px; padding:14px;">
                      <h5 style="font-size:12px; color:#004578; margin-bottom:8px;">⏱ Request Timeline</h5>
                      <div style="max-height:200px; overflow-y:auto;">
                      <table style="width:100%; font-size:12px;">
                        <tr style="background:#e0efff;"><td><strong>Time</strong></td><td><strong>Reqs</strong></td><td><strong>Avg</strong></td><td><strong>Max</strong></td><td><strong>Fails</strong></td></tr>
                        ${timelineRows}
                      </table>
                      </div>
                    </div>`
                        : ""
                    }
                    ${
                      cpuRows
                        ? `
                    <div style="background:#f0f7ff; border:1px solid #cce4f7; border-radius:8px; padding:14px;">
                      <h5 style="font-size:12px; color:#004578; margin-bottom:8px;">🖥 CPU & Memory</h5>
                      <div style="max-height:200px; overflow-y:auto;">
                      <table style="width:100%; font-size:12px;">
                        <tr style="background:#e0efff;"><td><strong>Time</strong></td><td><strong>CPU Avg</strong></td><td><strong>CPU Max</strong></td><td><strong>Mem Avg</strong></td><td><strong>Mem Max</strong></td></tr>
                        ${cpuRows}
                      </table>
                      </div>
                    </div>`
                        : ""
                    }
                  </div>
                </div>`;
              } catch {
                return "";
              }
            })()}
          </div>`;
        })
        .join("\n");

      return `
      <div class="run-section ${isLatest ? "latest" : "previous"}">
        <div class="run-header" onclick="this.parentElement.classList.toggle('collapsed')">
          <h2>${isLatest ? "🟢 Latest Run" : "⏱ Previous Run"} — ${runLabel} <span class="run-badge">${scenario} · ${results.length} test(s)</span> <span class="run-badge">🏷 ${releaseVersion}</span>${environment ? ` <span class="run-badge">🌐 ${environment}</span>` : ""}${combinedPdfLink}</h2>
          <span class="toggle-icon">▼</span>
        </div>
        <div class="run-body">
          <table class="summary-table">
            <thead>
              <tr>
                <th class="th-tip" data-tip="Test script name and description">Test</th><th class="th-tip" data-tip="Test scenario type (smoke, load, stress, etc.)">Scenario</th><th class="th-tip" data-tip="Average response time across all requests">Avg</th><th class="th-tip" data-tip="Fastest response time recorded">Min</th><th class="th-tip" data-tip="Median response time (50th percentile)">Med</th><th class="th-tip" data-tip="Slowest response time recorded">Max</th><th class="th-tip" data-tip="90% of requests were faster than this">P90</th><th class="th-tip" data-tip="95% of requests were faster than this">P95</th><th class="th-tip" data-tip="Total HTTP requests made">Reqs</th><th class="th-tip" data-tip="Percentage of requests that returned non-200 status">Failed</th><th class="th-tip" data-tip="Passed / Total assertion checks">Checks</th><th class="th-tip" data-tip="Actual peak VUs / configured target VUs">VUs (peak/cfg)</th><th class="th-tip" data-tip="Total iterations completed">Iters</th><th class="th-tip" data-tip="Estimated total test duration">Duration</th><th class="th-tip" data-tip="AI-generated severity: HEALTHY, WARNING, or CRITICAL">AI Analysis</th><th class="th-tip" data-tip="Pipeline link or Local Run">Source</th>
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
    .summary-table tr.warning td:first-child { border-left: 4px solid #f59e0b; }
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
    .help-icon { display: inline-flex; align-items: center; justify-content: center; width: 26px; height: 26px; border-radius: 50%; background: #e5e7eb; color: #1a1a2e; font-size: 15px; font-weight: 700; cursor: pointer; margin-left: 10px; vertical-align: middle; transition: all 0.2s; border: none; }
    .help-icon:hover { background: #1a1a2e; color: #fff; }
    .help-overlay { display: none; position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0,0,0,0.5); z-index: 1000; align-items: center; justify-content: center; }
    .help-overlay.visible { display: flex; }
    .help-dialog { background: #fff; border-radius: 12px; padding: 32px; max-width: 720px; width: 90%; max-height: 85vh; overflow-y: auto; box-shadow: 0 20px 60px rgba(0,0,0,0.3); position: relative; }
    .help-dialog h2 { font-size: 20px; margin-bottom: 20px; color: #1a1a2e; }
    .help-dialog h3 { font-size: 15px; margin: 18px 0 8px; color: #1a1a2e; display: flex; align-items: center; gap: 8px; }
    .help-dialog p { font-size: 13px; color: #555; line-height: 1.6; margin-bottom: 8px; }
    .help-dialog .help-close { position: absolute; top: 16px; right: 16px; background: none; border: none; font-size: 22px; cursor: pointer; color: #999; padding: 4px 8px; }
    .help-dialog .help-close:hover { color: #333; }
    .help-stage-table { width: 100%; border-collapse: collapse; font-size: 12px; margin: 8px 0 16px; }
    .help-stage-table th { background: #f0f0f0; padding: 6px 10px; text-align: left; font-size: 11px; border-bottom: 2px solid #ddd; }
    .help-stage-table td { padding: 5px 10px; border-bottom: 1px solid #eee; }
    .help-badge { display: inline-block; padding: 2px 8px; border-radius: 10px; font-size: 11px; font-weight: 600; }
    .help-badge-stress { background: #fef3c7; color: #92400e; }
    .help-badge-bp { background: #dbeafe; color: #1e40af; }
    .help-badge-smoke { background: #dcfce7; color: #166534; }
    .help-threshold { background: #fef2f2; border: 1px solid #fecaca; border-radius: 6px; padding: 10px 14px; font-size: 12px; margin: 8px 0; }
    .help-threshold code { background: #fee2e2; padding: 1px 4px; border-radius: 3px; font-size: 11px; }
    .th-tip { position: relative; cursor: help; }
    .th-tip::after { content: attr(data-tip); position: absolute; bottom: 100%; left: 50%; transform: translateX(-50%); background: #1a1a2e; color: #fff; padding: 6px 10px; border-radius: 6px; font-size: 11px; font-weight: 400; white-space: nowrap; opacity: 0; pointer-events: none; transition: opacity 0.2s; z-index: 10; }
    .th-tip:hover::after { opacity: 1; }
    .full-report-btn { display: inline-block; margin-left: 12px; padding: 4px 12px; border-radius: 4px; font-size: 12px; font-weight: 600; cursor: pointer; text-decoration: none; border: none; background: #22c55e; color: #fff; vertical-align: middle; transition: background 0.2s; }
    .full-report-btn:hover { background: #16a34a; }
    @media print { .run-section:not(.printing) { display: none; } .run-header { display: none; } body { padding: 0; background: #fff; } }
  </style>
</head>
<body>
  <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
  <h1>K6 Performance Test Report <button class="help-icon" onclick="document.getElementById('helpOverlay').classList.add('visible')" title="What do these tests mean?">?</button></h1>
  <img src="https://cte-admin.ixplatform.ai/b2c_assets/images/dark_ix_logo.svg" alt="iX Logo" style="height:36px;" />
  </div>
  <!-- Help Dialog -->
  <div class="help-overlay" id="helpOverlay" onclick="if(event.target===this)this.classList.remove('visible')">
    <div class="help-dialog">
      <button class="help-close" onclick="document.getElementById('helpOverlay').classList.remove('visible')">&times;</button>
      <h2>📖 Understanding Performance Test Types</h2>
      <h3><span class="help-badge help-badge-stress">STRESS TEST</span> What does it do?</h3>
      <p>The <strong>stress test</strong> pushes the system beyond normal operating limits by ramping concurrent users (VUs) through increasing stages. It answers: <em>"At what number of concurrent users does the system fail?"</em></p>
      <p>Each stage multiplies the configured VUs. For example, with <code>VUS=100</code>:</p>
      <table class="help-stage-table"><thead><tr><th>Stage</th><th>Duration</th><th>Target VUs</th><th>Purpose</th></tr></thead><tbody>
        <tr><td>Stage 1</td><td>2 min</td><td>100 (1×)</td><td>Warm up — baseline load</td></tr>
        <tr><td>Stage 2</td><td>5 min</td><td>200 (2×)</td><td>Double the load — find degradation</td></tr>
        <tr><td>Stage 3</td><td>2 min</td><td>300 (3×)</td><td>Triple the load — push to failure</td></tr>
        <tr><td>Stage 4</td><td>2 min</td><td>0</td><td>Ramp down — test recovery</td></tr>
      </tbody></table>
      <div class="help-threshold"><strong>How failure is detected:</strong> A stage is marked as <span style="color:#991b1b;font-weight:600;">failed</span> when:<br>• <code>Error rate &gt; 5%</code> — too many requests are failing<br>• <code>Avg response time &gt; 10 seconds</code> — responses are unacceptably slow<br><br>The report shows the <strong>max supported VUs</strong> — the highest VU target from the last stage that passed.</div>
      <h3><span class="help-badge help-badge-bp">BREAKPOINT TEST</span> What does it do?</h3>
      <p>The <strong>breakpoint test</strong> gradually increases the <em>request rate</em> (requests per second) to find the exact throughput limit. Unlike the stress test, it controls <strong>how fast requests are sent</strong>, not how many users are connected. It answers: <em>"At what request rate does the system fail?"</em></p>
      <p>k6 automatically allocates as many VUs as needed (up to a max) to sustain the target rate. Example:</p>
      <table class="help-stage-table"><thead><tr><th>Stage</th><th>Duration</th><th>Target Rate</th><th>Purpose</th></tr></thead><tbody>
        <tr><td>Stage 1</td><td>2 min</td><td>10 req/s</td><td>Warm up — baseline throughput</td></tr>
        <tr><td>Stage 2</td><td>5 min</td><td>50 req/s</td><td>Moderate throughput — find degradation</td></tr>
        <tr><td>Stage 3</td><td>5 min</td><td>100 req/s</td><td>High throughput — push limits</td></tr>
        <tr><td>Stage 4</td><td>5 min</td><td>200 req/s</td><td>Extreme throughput — find breaking point</td></tr>
        <tr><td>Stage 5</td><td>2 min</td><td>0 req/s</td><td>Ramp down — test recovery</td></tr>
      </tbody></table>
      <div class="help-threshold"><strong>How failure is detected:</strong> Same thresholds as stress test (<code>error rate &gt; 5%</code> or <code>avg &gt; 10s</code>).<br><br>The number of VUs at failure depends on server response time — slower responses require more VUs to sustain the same rate.</div>
      <h3><span class="help-badge" style="background:#ede9fe;color:#5b21b6;">JOURNEY TEST</span> What does it do?</h3>
      <p>The <strong>journey test</strong> simulates a realistic end-to-end user workflow: browsing assistants, loading conversation history, reading messages, and sending a chat message — with natural think time between steps. It answers: <em>"Can the system handle real concurrent users doing a full workflow?"</em></p>
      <p>Each stage ramps and holds VUs with longer hold times than the stress test to account for the ~90s iteration time of the full journey. Example with <code>VUS=2000</code>:</p>
      <table class="help-stage-table"><thead><tr><th>Stage</th><th>Duration</th><th>Target VUs</th><th>Purpose</th></tr></thead><tbody>
        <tr><td>Stage 1</td><td>2 min</td><td>500 (25%)</td><td>Warm up — baseline user load</td></tr>
        <tr><td>Stage 2</td><td>4 min</td><td>500 (25%)</td><td>Hold — observe baseline stability</td></tr>
        <tr><td>Stage 3</td><td>2 min</td><td>1500 (75%)</td><td>Ramp — increase concurrent users</td></tr>
        <tr><td>Stage 4</td><td>4 min</td><td>1500 (75%)</td><td>Hold — observe behaviour at scale</td></tr>
        <tr><td>Stage 5</td><td>2 min</td><td>2000 (100%)</td><td>Ramp — peak concurrent users</td></tr>
        <tr><td>Stage 6</td><td>6 min</td><td>2000 (100%)</td><td>Hold — sustained peak load</td></tr>
        <tr><td>Stage 7</td><td>2 min</td><td>0</td><td>Ramp down — recovery</td></tr>
      </tbody></table>
      <div class="help-threshold"><strong>Note:</strong> Each VU sleeps 30s after the chat step to simulate a user reading the LLM response. This means at peak load, only ~10–15% of VUs are hitting the chat endpoint simultaneously — far more realistic than a pure stress test.</div>
      <h3><span class="help-badge help-badge-smoke">OTHER TESTS</span></h3>
      <p><strong>Smoke Test</strong> — Quick health check with 10 VUs × 10 iterations. Verifies endpoints are up and responding correctly.</p>
      <p><strong>Load Test</strong> — Simulates expected production traffic with configurable VUs and iterations.</p>
      <p><strong>Soak Test</strong> — Extended 2-hour run at 50% VUs to detect memory leaks and degradation over time.</p>
      <p><strong>Spike Test</strong> — Sudden 5× VU surge and drop to test how the system handles traffic bursts.</p>
      <h3>📊 Report Columns Explained</h3>
      <table class="help-stage-table"><thead><tr><th>Column</th><th>What It Means</th></tr></thead><tbody>
        <tr><td><strong>Avg / Min / Med / Max</strong></td><td>Response time statistics (average, minimum, median, maximum)</td></tr>
        <tr><td><strong>P90 / P95</strong></td><td>90th and 95th percentile response times — 90% or 95% of requests were faster than this</td></tr>
        <tr><td><strong>Reqs</strong></td><td>Total number of HTTP requests made</td></tr>
        <tr><td><strong>Failed</strong></td><td>Percentage of requests that returned non-200 status codes</td></tr>
        <tr><td><strong>Checks</strong></td><td>Passed / Total assertion checks (status code, response format)</td></tr>
        <tr><td><strong>VUs (peak/cfg)</strong></td><td>Actual peak concurrent users / configured target VUs</td></tr>
        <tr><td><strong>AI Analysis</strong></td><td>AI-generated severity assessment: <span class="help-badge" style="background:#dcfce7;color:#166534;">HEALTHY</span> <span class="help-badge" style="background:#fef9c3;color:#854d0e;">WARNING</span> <span class="help-badge" style="background:#fecaca;color:#991b1b;">CRITICAL</span></td></tr>
      </tbody></table>
    </div>
  </div>
  <p class="timestamp">Generated: ${reportTimestamp} — ${totalFiles} result(s) across ${sortedRunKeys.length} run(s)</p>
  ${runSections}
  <script>
    function printRunSection(btn) {
      var section = btn.closest('.run-section');
      if (!section) return;
      var wasCollapsed = section.classList.contains('collapsed');
      section.classList.remove('collapsed');
      section.classList.add('printing');
      setTimeout(function() { window.print(); section.classList.remove('printing'); if (wasCollapsed) section.classList.add('collapsed'); }, 200);
    }
  </script>
</body>
</html>`;
}

module.exports = { generateReport };

if (require.main === module) {
  generateReport();
}
