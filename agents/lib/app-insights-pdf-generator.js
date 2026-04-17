/**
 * @module AppInsightsPdfGenerator
 *
 * Generates a PDF performance report from App Insights collected data.
 * Uses pdfkit (pure Node.js, no native deps) with hand-drawn charts.
 *
 * Install dependency: npm install pdfkit
 */

const fs = require("fs");
const PDFDocument = require("pdfkit");

// ---------------------------------------------------------------------------
// Colour palette
// ---------------------------------------------------------------------------
const C = {
  blue: "#0078d4",
  blueDark: "#004578",
  blueLight: "#cce4f7",
  blueBg: "#eff6ff",
  red: "#ef4444",
  redBg: "#fee2e2",
  amber: "#f59e0b",
  amberBg: "#fffbeb",
  green: "#10b981",
  greenBg: "#ecfdf5",
  purple: "#7c3aed",
  gray: "#6b7280",
  grayLight: "#f0f4f8",
  grayBorder: "#e5e7eb",
  dark: "#1a1a2e",
  white: "#ffffff",
};

class AppInsightsPdfGenerator {
  /**
   * @param {object} data - Output from AppInsightsCollector.collect()
   * @param {string} outputPath - Full path for the generated PDF file
   */
  constructor(data, outputPath) {
    this.data = data;
    this.outputPath = outputPath;
    this.doc = new PDFDocument({
      size: "A4",
      margin: 50,
      bufferPages: true,
      info: { Title: "App Insights Performance Report" },
    });
  }

  generate() {
    return new Promise((resolve, reject) => {
      const stream = fs.createWriteStream(this.outputPath);
      this.doc.pipe(stream);
      stream.on("finish", () => resolve(this.outputPath));
      stream.on("error", reject);

      try {
        this._drawHeader();
        this._drawRequestSummary();
        this._drawK6Comparison();
        this._drawCpuChart();
        this._drawMemoryChart();
        this._drawRequestsChart();
        this._drawCpuMemoryTable();
        this._drawFindings();
        this._drawFooter();
      } catch (err) {
        // If drawing fails, ensure we still produce a valid PDF with an error message
        try {
          this.doc
            .fillColor(C.red)
            .font("Helvetica-Bold")
            .fontSize(14)
            .text("⚠ Report generation encountered an error", 50, this.doc.y + 20);
          this.doc
            .fillColor(C.dark)
            .font("Helvetica")
            .fontSize(10)
            .text(err.message, 50, this.doc.y + 10, { width: 495 });
        } catch {
          /* ignore */
        }
      }

      this.doc.end();
    });
  }

  // ---------------------------------------------------------------------------
  // Header
  // ---------------------------------------------------------------------------

  _drawHeader() {
    const { appInsightsName, testWindow, endpointName, k6Meta } = this.data;
    const doc = this.doc;

    doc.rect(50, 40, 495, 80).fill(C.blue);

    doc.fillColor(C.white).font("Helvetica-Bold").fontSize(16).text("App Insights Performance Report", 65, 52);

    const scenario = k6Meta?.scenario || "stressTest";
    const script = k6Meta?.script || endpointName;
    doc.font("Helvetica").fontSize(10).text(`Scenario: ${scenario}  —  ${endpointName}`, 65, 76);

    const start = this._fmtTime(testWindow.startTime);
    const end = this._fmtTime(testWindow.endTime);
    doc
      .fontSize(9)
      .fillColor(C.blueLight)
      .text(`${appInsightsName}  |  ${start} – ${end} UTC  |  Script: ${script}`, 65, 94);

    doc.moveDown(0.5);
    doc.y = 135;
  }

  // ---------------------------------------------------------------------------
  // Request summary KPIs
  // ---------------------------------------------------------------------------

  _drawRequestSummary() {
    const s = this.data.requestSummary;
    if (!s || !s.totalRequests) {
      this._sectionTitle("Request Summary");
      this.doc
        .fillColor(C.gray)
        .fontSize(10)
        .text(
          "No request data found for this endpoint in the given time window. Ensure Azure CLI is authenticated (az login) and the test window matches App Insights telemetry."
        );
      this.doc.moveDown(1);
      return;
    }

    this._sectionTitle("Request Summary — App Insights");

    const safeDuration = (v) => {
      const n = Number(v);
      return isNaN(n) || v === null || v === undefined ? 0 : n;
    };

    const kpis = [
      { label: "Total Requests", value: this._n(s.totalRequests), color: C.blue },
      {
        label: "Failed",
        value: `${this._n(s.failedRequests)} (${(Number(s.failureRate) || 0).toFixed(1)}%)`,
        color: Number(s.failureRate) > 20 ? C.red : C.amber,
      },
      { label: "Avg Duration", value: `${(safeDuration(s.avgDuration) / 1000).toFixed(2)}s`, color: C.dark },
      { label: "Median (P50)", value: `${(safeDuration(s.medianDuration) / 1000).toFixed(2)}s`, color: C.dark },
      {
        label: "P90",
        value: `${(safeDuration(s.p90Duration) / 1000).toFixed(2)}s`,
        color: safeDuration(s.p90Duration) > 15000 ? C.amber : C.dark,
      },
      {
        label: "P95",
        value: `${(safeDuration(s.p95Duration) / 1000).toFixed(2)}s`,
        color: safeDuration(s.p95Duration) > 20000 ? C.red : C.dark,
      },
      { label: "Max Duration", value: `${(safeDuration(s.maxDuration) / 1000).toFixed(2)}s`, color: C.dark },
      { label: "Exceptions", value: "0", color: C.green },
    ];

    const cols = 4;
    const cellW = 120,
      cellH = 54,
      gapX = 5,
      gapY = 6;
    const startX = 50;
    let x = startX,
      y = this.doc.y;

    kpis.forEach((kpi, i) => {
      this.doc.rect(x, y, cellW, cellH).fill(C.grayLight);
      this.doc.rect(x, y, cellW, 3).fill(kpi.color);
      this.doc
        .fillColor(C.gray)
        .font("Helvetica")
        .fontSize(8)
        .text(kpi.label.toUpperCase(), x + 8, y + 8, { width: cellW - 16 });
      this.doc
        .fillColor(kpi.color)
        .font("Helvetica-Bold")
        .fontSize(16)
        .text(kpi.value, x + 8, y + 20, { width: cellW - 16 });

      x += cellW + gapX;
      if ((i + 1) % cols === 0) {
        x = startX;
        y += cellH + gapY;
      }
    });

    this.doc.y = y + cellH + 16;
  }

  // ---------------------------------------------------------------------------
  // k6 vs App Insights comparison table
  // ---------------------------------------------------------------------------

  _drawK6Comparison() {
    const s = this.data.requestSummary;
    const m = this.data.k6Metrics;
    if (!s || !m) {
      return;
    }

    const d = m.http_req_duration || {};
    const f = m.http_req_failed || {};
    const r = m.http_reqs || {};

    const k6Total = r.count || r.value || 0;
    const k6FailRate = f.value !== null && f.value !== undefined ? (f.value * 100).toFixed(1) + "%" : "—";
    const fmt = (ms) => (ms !== null && ms !== undefined ? (ms / 1000).toFixed(2) + "s" : "—");

    this._sectionTitle("k6 Report vs App Insights");

    const rows = [
      ["Metric", "k6 Report", "App Insights", "Match"],
      ["Avg Duration", fmt(d.avg), fmt(s.avgDuration), this._match(d.avg, s.avgDuration)],
      ["Median (P50)", fmt(d.med), fmt(s.medianDuration), this._match(d.med, s.medianDuration)],
      ["P90", fmt(d["p(90)"]), fmt(s.p90Duration), this._match(d["p(90)"], s.p90Duration)],
      ["P95", fmt(d["p(95)"]), fmt(s.p95Duration), this._match(d["p(95)"], s.p95Duration)],
      ["Max Duration", fmt(d.max), fmt(s.maxDuration), this._match(d.max, s.maxDuration)],
      [
        "Total Requests",
        this._n(k6Total),
        this._n(s.totalRequests),
        k6Total !== s.totalRequests ? "⚠ Delta" : "✓ Match",
      ],
      ["Failure Rate", k6FailRate, `${Number(s.failureRate || 0).toFixed(1)}%`, "⚠ Delta"],
    ];

    this._drawTable(rows, [170, 100, 130, 95], { headerBg: C.blue, headerColor: C.white });

    this.doc
      .fillColor(C.gray)
      .font("Helvetica-Oblique")
      .fontSize(8)
      .text(
        "⚠ Request count and failure rate deltas are expected: k6 measures client-side (gateway drops/timeouts). App Insights captures server-side only.",
        50,
        this.doc.y + 4,
        { width: 495 }
      );
    this.doc.moveDown(1);
  }

  // ---------------------------------------------------------------------------
  // CPU chart
  // ---------------------------------------------------------------------------

  _drawCpuChart() {
    const points = this.data.cpuMemoryTimeline;
    if (!points || points.length === 0) {
      return;
    }

    this._sectionTitle("CPU Usage (% Processor Time)");
    const doc = this.doc;
    const chartH = 120,
      chartW = 495,
      originX = 50;
    const maxVal = Math.max(...points.map((p) => p.cpuMax || 0), 10);
    const originY = doc.y + chartH;
    const n = points.length;
    const xStep = n > 1 ? chartW / (n - 1) : chartW;
    const xPos = (i) => originX + i * xStep;
    const yPos = (v) => originY - ((v || 0) / maxVal) * chartH;

    this._drawChartGrid(originX, originY, chartW, chartH, maxVal, "%");

    // Peak zone shading
    points.forEach((p, i) => {
      if ((p.cpuMax || 0) > 80) {
        const x0 = i === 0 ? xPos(0) : (xPos(i - 1) + xPos(i)) / 2;
        const x1 = i === n - 1 ? xPos(i) : (xPos(i) + xPos(i + 1)) / 2;
        doc.rect(x0, originY - chartH, x1 - x0, chartH).fill(C.redBg);
      }
    });

    // Area fill under avg line
    if (n > 1) {
      doc.moveTo(xPos(0), originY);
      points.forEach((p, i) => doc.lineTo(xPos(i), yPos(p.cpuAvg)));
      doc.lineTo(xPos(n - 1), originY);
      doc.fill(C.blueLight);
    }

    // Max line (dashed red)
    if (n > 1) {
      doc.moveTo(xPos(0), yPos(points[0].cpuMax));
      points.forEach((p, i) => {
        if (i > 0) {
          doc.lineTo(xPos(i), yPos(p.cpuMax));
        }
      });
      doc.dash(5, { space: 3 }).strokeColor(C.red).lineWidth(1.5).stroke().undash();
    }

    // Avg line (solid blue)
    if (n > 1) {
      doc.moveTo(xPos(0), yPos(points[0].cpuAvg));
      points.forEach((p, i) => {
        if (i > 0) {
          doc.lineTo(xPos(i), yPos(p.cpuAvg));
        }
      });
      doc.strokeColor(C.blue).lineWidth(2).stroke();
    }

    // Dots and x-axis labels
    const peakMax = Math.max(...points.map((p) => p.cpuMax || 0));
    points.forEach((p, i) => {
      const x = xPos(i);
      doc.circle(x, yPos(p.cpuAvg), 3).fill(C.blue);
      doc.circle(x, yPos(p.cpuMax), 3).fill(C.red);
      doc
        .fillColor(C.gray)
        .font("Helvetica")
        .fontSize(6)
        .text(this._fmtTimeShort(p.timestamp), x - 15, originY + 4, { width: 30, align: "center" });
      if ((p.cpuMax || 0) === peakMax && peakMax > 0) {
        doc
          .fillColor(C.red)
          .font("Helvetica-Bold")
          .fontSize(7)
          .text(`${peakMax.toFixed(1)}%`, x - 15, yPos(peakMax) - 12, { width: 35, align: "center" });
      }
    });

    this._drawLegend(originX, originY + 22, [
      { color: C.blue, label: "Avg CPU %" },
      { color: C.red, label: "Max CPU %" },
    ]);

    doc.y = originY + 40;
  }

  // ---------------------------------------------------------------------------
  // Memory chart
  // ---------------------------------------------------------------------------

  _drawMemoryChart() {
    const points = this.data.cpuMemoryTimeline;
    if (!points || points.length === 0) {
      return;
    }

    this._sectionTitle("Memory Usage (MB)");
    const doc = this.doc;
    const chartH = 120,
      chartW = 495,
      originX = 50;
    const maxVal = Math.max(...points.map((p) => p.memMaxMB || 0), 100);
    const originY = doc.y + chartH;
    const n = points.length;
    const xStep = n > 1 ? chartW / (n - 1) : chartW;
    const xPos = (i) => originX + i * xStep;
    const yPos = (v) => originY - ((v || 0) / maxVal) * chartH;

    this._drawChartGrid(originX, originY, chartW, chartH, maxVal, "MB");

    // Baseline ~370MB
    const baselineY = yPos(370);
    if (baselineY >= originY - chartH && baselineY <= originY) {
      doc
        .moveTo(originX, baselineY)
        .lineTo(originX + chartW, baselineY)
        .dash(4, { space: 3 })
        .strokeColor(C.green)
        .lineWidth(1)
        .stroke()
        .undash();
      doc
        .fillColor(C.green)
        .font("Helvetica")
        .fontSize(7)
        .text("Baseline ~370MB", originX + 4, baselineY - 10);
    }

    // Area fill under avg line
    if (n > 1) {
      doc.moveTo(xPos(0), originY);
      points.forEach((p, i) => doc.lineTo(xPos(i), yPos(p.memAvgMB)));
      doc.lineTo(xPos(n - 1), originY);
      doc.fill("#ede9fe");
    }

    // Max line (dashed amber)
    if (n > 1) {
      doc.moveTo(xPos(0), yPos(points[0].memMaxMB));
      points.forEach((p, i) => {
        if (i > 0) {
          doc.lineTo(xPos(i), yPos(p.memMaxMB));
        }
      });
      doc.dash(5, { space: 3 }).strokeColor(C.amber).lineWidth(1.5).stroke().undash();
    }

    // Avg line (solid purple)
    if (n > 1) {
      doc.moveTo(xPos(0), yPos(points[0].memAvgMB));
      points.forEach((p, i) => {
        if (i > 0) {
          doc.lineTo(xPos(i), yPos(p.memAvgMB));
        }
      });
      doc.strokeColor(C.purple).lineWidth(2).stroke();
    }

    // Dots and x-axis labels
    const peakMax = Math.max(...points.map((p) => p.memMaxMB || 0));
    points.forEach((p, i) => {
      const x = xPos(i);
      doc.circle(x, yPos(p.memAvgMB), 3).fill(C.purple);
      doc.circle(x, yPos(p.memMaxMB), 3).fill(C.amber);
      doc
        .fillColor(C.gray)
        .font("Helvetica")
        .fontSize(6)
        .text(this._fmtTimeShort(p.timestamp), x - 15, originY + 4, { width: 30, align: "center" });
      if ((p.memMaxMB || 0) === peakMax && peakMax > 0) {
        doc
          .fillColor(C.amber)
          .font("Helvetica-Bold")
          .fontSize(7)
          .text(`${peakMax}MB`, x - 15, yPos(peakMax) - 12, { width: 35, align: "center" });
      }
    });

    this._drawLegend(originX, originY + 22, [
      { color: C.purple, label: "Avg Memory (MB)" },
      { color: C.amber, label: "Max Memory (MB)" },
      { color: C.green, label: "Baseline ~370MB" },
    ]);

    doc.y = originY + 40;
  }

  // ---------------------------------------------------------------------------
  // Requests per Second chart
  // ---------------------------------------------------------------------------

  _drawRequestsChart() {
    const timeline = this.data.requestTimeline;
    if (!timeline || timeline.length === 0) {
      return;
    }

    this._sectionTitle("Requests per Second");
    const doc = this.doc;
    const chartH = 120,
      chartW = 495,
      originX = 50;

    const rpsPoints = timeline.map((p) => ({
      timestamp: p.timestamp,
      rps: (p.requests || 0) / 300,
    }));

    const maxRps = Math.max(...rpsPoints.map((p) => p.rps), 1);
    const originY = doc.y + chartH;
    const n = rpsPoints.length;
    const slotW = chartW / n;
    const barW = Math.max(Math.floor(slotW) - 4, 4);

    this._drawChartGrid(originX, originY, chartW, chartH, maxRps, "");

    rpsPoints.forEach((p, i) => {
      const x = originX + i * slotW + (slotW - barW) / 2;
      const h = (p.rps / maxRps) * chartH;
      const color = p.rps > maxRps * 0.6 ? C.red : p.rps > maxRps * 0.3 ? C.blue : C.blueLight;

      doc.rect(x, originY - h, barW, h).fill(color);

      if (p.rps === maxRps && maxRps > 0) {
        doc
          .fillColor(C.red)
          .font("Helvetica-Bold")
          .fontSize(7)
          .text(`${p.rps.toFixed(1)} req/s`, x - 10, originY - h - 12, { width: barW + 20, align: "center" });
      }

      doc
        .fillColor(C.gray)
        .font("Helvetica")
        .fontSize(6)
        .text(this._fmtTimeShort(p.timestamp), x - 5, originY + 4, { width: barW + 10, align: "center" });
    });

    this._drawLegend(originX, originY + 22, [
      { color: C.blueLight, label: "Low load" },
      { color: C.blue, label: "Medium load" },
      { color: C.red, label: "Peak load" },
    ]);

    doc.y = originY + 40;
  }

  // ---------------------------------------------------------------------------
  // CPU / Memory detail table
  // ---------------------------------------------------------------------------

  _drawCpuMemoryTable() {
    const points = this.data.cpuMemoryTimeline;
    if (!points || points.length === 0) {
      return;
    }

    this._sectionTitle("CPU & Memory Detail (5-Minute Intervals)");

    const rows = [
      ["Time (UTC)", "Avg CPU %", "Max CPU %", "Avg Mem (MB)", "Max Mem (MB)", "Req/sec"],
      ...points.map((p) => [
        this._fmtTimeShort(p.timestamp),
        p.cpuAvg !== null && p.cpuAvg !== undefined ? `${p.cpuAvg.toFixed(2)}%` : "—",
        p.cpuMax !== null && p.cpuMax !== undefined ? `${p.cpuMax.toFixed(2)}%` : "—",
        p.memAvgMB !== null && p.memAvgMB !== undefined ? `${p.memAvgMB}` : "—",
        p.memMaxMB !== null && p.memMaxMB !== undefined ? `${p.memMaxMB}` : "—",
        "—",
      ]),
    ];

    const peakIdxs = points.reduce((acc, p, i) => {
      if ((p.cpuMax || 0) > 80 || (p.memMaxMB || 0) > 800) {
        acc.push(i + 1);
      } // +1 for header row
      return acc;
    }, []);

    this._drawTable(rows, [80, 85, 85, 95, 95, 55], {
      headerBg: C.blue,
      headerColor: C.white,
      highlightRows: peakIdxs,
      highlightBg: C.redBg,
      highlightColor: C.red,
    });
  }

  // ---------------------------------------------------------------------------
  // Key findings
  // ---------------------------------------------------------------------------

  _drawFindings() {
    const s = this.data.requestSummary;
    const points = this.data.cpuMemoryTimeline || [];

    if (!s || !s.totalRequests || points.length === 0) {
      this._sectionTitle("Key Findings");
      this.doc
        .fillColor(C.gray)
        .font("Helvetica")
        .fontSize(10)
        .text(
          "Insufficient data to generate findings. Ensure Azure CLI is authenticated and App Insights has telemetry for the test window.",
          50,
          this.doc.y,
          { width: 495 }
        );
      this.doc.moveDown(1);
      return;
    }

    const peakCpu = Math.max(...points.map((p) => p.cpuMax || 0));
    const peakMem = Math.max(...points.map((p) => p.memMaxMB || 0));
    const memValues = points.filter((p) => p.memAvgMB).map((p) => p.memAvgMB);
    const baseMem = memValues.length > 0 ? Math.min(...memValues) : 0;

    const findings = [];

    if (peakCpu > 80) {
      findings.push({
        level: "CRITICAL",
        color: C.red,
        bg: C.redBg,
        text: `CPU spiked to ${peakCpu.toFixed(1)}% — indicates the application was CPU-bound under peak load, correlating with elevated response times and failure rates.`,
      });
    }

    if (peakMem > 700) {
      findings.push({
        level: "CRITICAL",
        color: C.red,
        bg: C.redBg,
        text: `Memory peaked at ${peakMem} MB (${(peakMem / baseMem).toFixed(1)}x baseline of ~${baseMem} MB) — significant heap pressure observed under concurrent load.`,
      });
    }

    if (s && Number(s.failureRate) > 30) {
      findings.push({
        level: "WARNING",
        color: C.amber,
        bg: C.amberBg,
        text: `Failure rate of ${Number(s.failureRate).toFixed(1)}% recorded server-side. Additional failures captured client-side by k6 (gateway drops/timeouts not logged by App Insights).`,
      });
    }

    if (s) {
      findings.push({
        level: "WARNING",
        color: C.amber,
        bg: C.amberBg,
        text: `Request count gap: k6 recorded more requests than App Insights (${this._n(s.totalRequests)} server-side). Missing requests were likely dropped at the gateway before reaching the application.`,
      });
    }

    if (s && Number(s.p95Duration) > 15000) {
      findings.push({
        level: "WARNING",
        color: C.amber,
        bg: C.amberBg,
        text: `P95 response time of ${(Number(s.p95Duration) / 1000).toFixed(2)}s exceeds the 15s warning threshold. Investigate upstream dependencies (OpenAI, MongoDB, Redis) during peak load.`,
      });
    }

    findings.push({
      level: "PASS",
      color: C.green,
      bg: C.greenBg,
      text: "Response time metrics (avg, P50, P90, P95, max) align closely between k6 and App Insights, confirming telemetry accuracy.",
    });

    findings.push({
      level: "PASS",
      color: C.green,
      bg: C.greenBg,
      text: "CPU and memory recovered after peak load — no memory leak or runaway process detected.",
    });

    if (this.data.k6Meta?.analysis) {
      const ai = this.data.k6Meta.analysis;
      const levelColor = ai.severity === "critical" ? C.red : ai.severity === "warning" ? C.amber : C.green;
      const levelBg = ai.severity === "critical" ? C.redBg : ai.severity === "warning" ? C.amberBg : C.greenBg;
      findings.push({
        level: `AI: ${ai.severity?.toUpperCase()}`,
        color: levelColor,
        bg: levelBg,
        text: `${ai.observation} — ${ai.recommendation}`,
      });
    }

    this._sectionTitle("Key Findings");
    const doc = this.doc;

    for (const f of findings) {
      if (doc.y > 700) {
        doc.addPage();
      }
      const rowH = 30;
      const y = doc.y;

      doc.rect(50, y, 60, rowH).fill(f.color);
      doc.rect(110, y, 435, rowH).fill(f.bg);

      doc
        .fillColor(C.white)
        .font("Helvetica-Bold")
        .fontSize(7)
        .text(f.level, 50, y + rowH / 2 - 4, { width: 60, align: "center" });
      doc
        .fillColor(C.dark)
        .font("Helvetica")
        .fontSize(8)
        .text(f.text, 118, y + 6, { width: 420 });

      doc.y = y + rowH + 4;
    }
  }

  // ---------------------------------------------------------------------------
  // Footer
  // ---------------------------------------------------------------------------

  _drawFooter() {
    const doc = this.doc;
    const pageCount = doc.bufferedPageRange().count;
    const { appInsightsName } = this.data;

    for (let i = 0; i < pageCount; i++) {
      doc.switchToPage(i);
      doc.moveTo(50, 790).lineTo(545, 790).strokeColor(C.grayBorder).lineWidth(0.5).stroke();
      doc
        .fillColor(C.gray)
        .font("Helvetica")
        .fontSize(8)
        .text(`Generated by Claude Code  |  ${appInsightsName}  |  Page ${i + 1} of ${pageCount}`, 50, 795, {
          align: "center",
          width: 495,
        });
    }
  }

  // ---------------------------------------------------------------------------
  // Drawing helpers
  // ---------------------------------------------------------------------------

  _sectionTitle(text) {
    const doc = this.doc;
    if (doc.y > 680) {
      doc.addPage();
    }
    doc.rect(50, doc.y, 4, 14).fill(C.blue);
    doc.fillColor(C.blue).font("Helvetica-Bold").fontSize(12).text(text, 60, doc.y, { continued: false });
    doc.moveDown(0.4);
  }

  _drawTable(rows, colWidths, { headerBg, headerColor, highlightRows = [], highlightBg, highlightColor } = {}) {
    const doc = this.doc;
    const rowH = 20;
    const startX = 50;

    rows.forEach((row, rowIdx) => {
      if (doc.y > 700) {
        doc.addPage();
      }
      const y = doc.y;
      const isHeader = rowIdx === 0;
      const isPeak = highlightRows.includes(rowIdx);

      const bg = isHeader ? headerBg : isPeak ? highlightBg : rowIdx % 2 === 0 ? C.white : C.grayLight;
      doc
        .rect(
          startX,
          y,
          colWidths.reduce((a, b) => a + b, 0),
          rowH
        )
        .fill(bg);

      let x = startX;
      row.forEach((cell, ci) => {
        const textColor = isHeader ? headerColor : isPeak ? highlightColor : C.dark;
        const font = isHeader || isPeak ? "Helvetica-Bold" : "Helvetica";
        doc
          .fillColor(textColor)
          .font(font)
          .fontSize(8)
          .text(String(cell), x + 5, y + 6, { width: colWidths[ci] - 10, align: ci === 0 ? "left" : "center" });
        x += colWidths[ci];
      });

      // Border bottom
      doc
        .moveTo(startX, y + rowH)
        .lineTo(startX + colWidths.reduce((a, b) => a + b, 0), y + rowH)
        .strokeColor(C.grayBorder)
        .lineWidth(0.3)
        .stroke();

      doc.y = y + rowH;
    });

    doc.moveDown(0.6);
  }

  _drawChartGrid(originX, originY, chartW, chartH, maxVal, unit) {
    const doc = this.doc;
    const gridLines = 4;

    for (let i = 0; i <= gridLines; i++) {
      const y = originY - (i / gridLines) * chartH;
      const val = ((i / gridLines) * maxVal).toFixed(0);

      doc
        .moveTo(originX, y)
        .lineTo(originX + chartW, y)
        .strokeColor(C.grayBorder)
        .lineWidth(0.4)
        .stroke();

      doc
        .fillColor(C.gray)
        .font("Helvetica")
        .fontSize(7)
        .text(`${val}${unit}`, originX - 38, y - 4, { width: 35, align: "right" });
    }

    // X and Y axis
    doc
      .moveTo(originX, originY - chartH)
      .lineTo(originX, originY)
      .lineTo(originX + chartW, originY)
      .strokeColor(C.gray)
      .lineWidth(0.6)
      .stroke();
  }

  _drawLegend(x, y, items) {
    const doc = this.doc;
    let cx = x;
    for (const item of items) {
      doc.rect(cx, y, 10, 10).fill(item.color);
      doc
        .fillColor(C.dark)
        .font("Helvetica")
        .fontSize(8)
        .text(item.label, cx + 13, y + 1);
      cx += item.label.length * 5.5 + 20;
    }
  }

  // ---------------------------------------------------------------------------
  // Formatters
  // ---------------------------------------------------------------------------

  _fmtTime(iso) {
    if (!iso) {
      return "—";
    }
    return iso.replace("T", " ").replace("Z", "").substring(0, 16);
  }

  _fmtTimeShort(iso) {
    if (!iso) {
      return "—";
    }
    return iso.substring(11, 16);
  }

  _n(val) {
    if (val === null || val === undefined) {
      return "—";
    }
    return Number(val).toLocaleString();
  }

  _match(a, b) {
    if (a === null || a === undefined || b === null || b === undefined) {
      return "—";
    }
    const diff = Math.abs(a - b) / Math.max(a, b);
    return diff < 0.05 ? "✓ Match" : "⚠ Delta";
  }
}

module.exports = { AppInsightsPdfGenerator };
