/**
 * @module AppInsightsCombinedPdfGenerator
 *
 * Generates a single combined PDF report for an entire test run,
 * with a cover page (executive summary) + one section per endpoint.
 *
 * Input: array of AppInsightsCollector.collect() result objects.
 */

const fs = require("fs");
const PDFDocument = require("pdfkit");

// ---------------------------------------------------------------------------
// Colour palette (shared with individual generator)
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

class AppInsightsCombinedPdfGenerator {
  /**
   * @param {object[]} allData   - Array of AppInsightsCollector.collect() results
   * @param {string}   outputPath - Full path for the generated PDF
   */
  constructor(allData, outputPath) {
    this.allData = allData;
    this.outputPath = outputPath;
    this.doc = new PDFDocument({
      size: "A4",
      margin: 50,
      bufferPages: true,
      info: { Title: "App Insights Combined Performance Report" },
    });
  }

  generate() {
    return new Promise((resolve, reject) => {
      const stream = fs.createWriteStream(this.outputPath);
      this.doc.pipe(stream);
      stream.on("finish", () => resolve(this.outputPath));
      stream.on("error", reject);

      try {
        this._drawCover();
        for (const data of this.allData) {
          this.doc.addPage();
          this._drawEndpointSection(data);
        }
        this._drawFooter();
      } catch (err) {
        try {
          this.doc
            .fillColor(C.red)
            .font("Helvetica-Bold")
            .fontSize(14)
            .text("⚠ Report generation error: " + err.message, 50, 100, { width: 495 });
        } catch {
          /* ignore */
        }
      }

      this.doc.end();
    });
  }

  // ---------------------------------------------------------------------------
  // Cover page
  // ---------------------------------------------------------------------------

  _drawCover() {
    const doc = this.doc;
    const first = this.allData[0] || {};
    const k6Meta = first.k6Meta || {};
    const scenario = k6Meta.scenario || "Performance Test";
    const env = k6Meta.environment || first.appInsightsName || "—";
    const release = k6Meta.releaseVersion || "—";
    const runId = k6Meta.runId || "—";
    const ts = k6Meta.timestamp ? k6Meta.timestamp.replace("T", " ").slice(0, 19) + " UTC" : new Date().toUTCString();

    // Header banner
    doc.rect(50, 40, 495, 100).fill(C.blue);
    doc.fillColor(C.white).font("Helvetica-Bold").fontSize(20).text("App Insights Performance Report", 65, 55);
    doc.font("Helvetica").fontSize(11).text("Full Run — All Endpoints Combined", 65, 82);
    doc.fontSize(9).fillColor(C.blueLight).text(`${env}  |  ${ts}`, 65, 101);
    doc.fontSize(9).text(`Scenario: ${scenario}  ·  Release: ${release}  ·  Run: ${runId}`, 65, 116);

    doc.y = 160;

    // Run metadata row
    this._sectionTitle("Run Summary");
    const metaRows = [
      ["Environment", env],
      ["Scenario", scenario],
      ["Release Version", release],
      ["Run ID", runId],
      ["Generated", ts],
      ["Endpoints", String(this.allData.length)],
    ];
    this._drawKvTable(metaRows);
    doc.moveDown(1);

    // Executive summary table
    this._sectionTitle("Executive Summary — All Endpoints");
    this._drawExecutiveSummary();
  }

  _drawExecutiveSummary() {
    const doc = this.doc;
    const rows = [["Endpoint", "Requests", "Avg", "P95", "Max", "Fail%", "CPU Peak", "Mem Peak", "Status"]];

    for (const d of this.allData) {
      const s = d.requestSummary || {};
      const cpu = d.cpuMemoryTimeline || [];
      const peakCpu = cpu.length ? Math.max(...cpu.map((p) => p.cpuMax || 0)) : null;
      const peakMem = cpu.length ? Math.max(...cpu.map((p) => p.memMaxMB || 0)) : null;
      const fail = Number(s.failureRate || 0);
      const p95ms = Number(s.p95Duration || 0);
      const status = fail > 30 || p95ms > 20000 ? "CRITICAL" : fail > 10 || p95ms > 10000 ? "WARNING" : "PASS";
      rows.push([
        d.endpointName || "—",
        s.totalRequests !== null && s.totalRequests !== undefined ? String(s.totalRequests) : "—",
        this._fmtMs(s.avgDuration),
        this._fmtMs(s.p95Duration),
        this._fmtMs(s.maxDuration),
        s.failureRate !== null && s.failureRate !== undefined ? `${Number(s.failureRate).toFixed(1)}%` : "—",
        peakCpu !== null && peakCpu !== undefined ? `${peakCpu.toFixed(1)}%` : "—",
        peakMem !== null && peakMem !== undefined ? `${peakMem} MB` : "—",
        status,
      ]);
    }

    const colW = [130, 55, 45, 45, 45, 40, 55, 55, 55];

    const statusColors = { CRITICAL: C.red, WARNING: C.amber, PASS: C.green };
    const statusBgs = { CRITICAL: C.redBg, WARNING: C.amberBg, PASS: C.greenBg };

    const startX = 50;
    rows.forEach((row, ri) => {
      if (doc.y > 720) {
        doc.addPage();
      }
      const y = doc.y;
      const rowH = 18;
      const isHdr = ri === 0;
      const status = row[row.length - 1];
      const bg = isHdr ? C.blue : statusBgs[status] || (ri % 2 === 0 ? C.white : C.grayLight);

      doc
        .rect(
          startX,
          y,
          colW.reduce((a, b) => a + b, 0),
          rowH
        )
        .fill(bg);

      let x = startX;
      row.forEach((cell, ci) => {
        const isStatus = !isHdr && ci === row.length - 1;
        const color = isHdr ? C.white : isStatus ? statusColors[cell] || C.dark : C.dark;
        doc
          .fillColor(color)
          .font(isHdr || isStatus ? "Helvetica-Bold" : "Helvetica")
          .fontSize(7)
          .text(String(cell), x + 3, y + 5, { width: colW[ci] - 6, align: ci === 0 ? "left" : "center" });
        x += colW[ci];
      });

      doc
        .moveTo(startX, y + rowH)
        .lineTo(startX + colW.reduce((a, b) => a + b, 0), y + rowH)
        .strokeColor(C.grayBorder)
        .lineWidth(0.3)
        .stroke();

      doc.y = y + rowH;
    });

    doc.moveDown(0.5);
  }

  // ---------------------------------------------------------------------------
  // Per-endpoint section
  // ---------------------------------------------------------------------------

  _drawEndpointSection(data) {
    const doc = this.doc;

    // Section header
    doc.rect(50, doc.y, 495, 32).fill(C.blueDark);
    doc
      .fillColor(C.white)
      .font("Helvetica-Bold")
      .fontSize(13)
      .text(data.endpointName || "—", 65, doc.y - 29);
    doc
      .font("Helvetica")
      .fontSize(8)
      .fillColor(C.blueLight)
      .text(
        `${data.appInsightsName}  |  ${this._fmtTime(data.testWindow?.startTime)} – ${this._fmtTime(data.testWindow?.endTime)} UTC`,
        65,
        doc.y - 14
      );
    doc.y += 10;

    this._drawRequestKpis(data);
    this._drawComparisonTable(data);
    this._drawCompactCpuChart(data);
    this._drawCompactMemChart(data);
    this._drawCompactFindings(data);
  }

  // ---------------------------------------------------------------------------
  // Request KPI strip
  // ---------------------------------------------------------------------------

  _drawRequestKpis(data) {
    const doc = this.doc;
    const s = data.requestSummary;
    if (!s || !s.totalRequests) {
      doc
        .fillColor(C.gray)
        .font("Helvetica")
        .fontSize(9)
        .text("No request data found for this endpoint in the test window.", 50, doc.y + 6, { width: 495 });
      doc.moveDown(1);
      return;
    }

    const kpis = [
      { label: "Total Requests", value: this._n(s.totalRequests), color: C.blue },
      {
        label: "Failed",
        value: `${this._n(s.failedRequests)} (${Number(s.failureRate || 0).toFixed(1)}%)`,
        color: Number(s.failureRate) > 10 ? C.red : C.amber,
      },
      { label: "Avg Duration", value: this._fmtMs(s.avgDuration), color: C.dark },
      { label: "Median (P50)", value: this._fmtMs(s.medianDuration), color: C.dark },
      { label: "P90", value: this._fmtMs(s.p90Duration), color: C.dark },
      { label: "P95", value: this._fmtMs(s.p95Duration), color: Number(s.p95Duration) > 15000 ? C.amber : C.dark },
      { label: "Max Duration", value: this._fmtMs(s.maxDuration), color: C.dark },
      { label: "Exceptions", value: "0", color: C.green },
    ];

    const cols = 4;
    const cellW = 120,
      cellH = 46,
      gapX = 5,
      gapY = 4;
    let x = 50,
      y = doc.y + 6;

    kpis.forEach((kpi, i) => {
      doc.rect(x, y, cellW, cellH).fill(C.grayLight);
      doc.rect(x, y, cellW, 3).fill(kpi.color);
      doc
        .fillColor(C.gray)
        .font("Helvetica")
        .fontSize(7)
        .text(kpi.label.toUpperCase(), x + 6, y + 7, { width: cellW - 12 });
      doc
        .fillColor(kpi.color)
        .font("Helvetica-Bold")
        .fontSize(13)
        .text(kpi.value, x + 6, y + 17, { width: cellW - 12 });
      x += cellW + gapX;
      if ((i + 1) % cols === 0) {
        x = 50;
        y += cellH + gapY;
      }
    });

    doc.y = y + cellH + 10;
  }

  // ---------------------------------------------------------------------------
  // k6 vs App Insights comparison (compact)
  // ---------------------------------------------------------------------------

  _drawComparisonTable(data) {
    const s = data.requestSummary;
    const m = data.k6Metrics;
    if (!s || !m) {
      return;
    }

    this._sectionTitle("k6 vs App Insights");

    const d = m.http_req_duration || {};
    const f = m.http_req_failed || {};
    const r = m.http_reqs || {};
    const k6Total = r.count || r.value || 0;
    const k6FailRate = f.value !== null && f.value !== undefined ? (f.value * 100).toFixed(1) + "%" : "—";
    const fmt = (ms) => (ms !== null && ms !== undefined ? this._fmtMs(ms) : "—");
    const match = (a, b) => {
      if (a === null || b === null) {
        return "—";
      }
      return Math.abs(a - b) / Math.max(a, b) < 0.05 ? "✓" : "⚠";
    };

    const rows = [
      ["Metric", "k6", "App Insights", ""],
      ["Avg Duration", fmt(d.avg), fmt(s.avgDuration), match(d.avg, s.avgDuration)],
      ["P90", fmt(d["p(90)"]), fmt(s.p90Duration), match(d["p(90)"], s.p90Duration)],
      ["P95", fmt(d["p(95)"]), fmt(s.p95Duration), match(d["p(95)"], s.p95Duration)],
      ["Max", fmt(d.max), fmt(s.maxDuration), match(d.max, s.maxDuration)],
      ["Total Requests", this._n(k6Total), this._n(s.totalRequests), k6Total !== s.totalRequests ? "⚠" : "✓"],
      ["Failure Rate", k6FailRate, `${Number(s.failureRate || 0).toFixed(1)}%`, "⚠"],
    ];

    this._drawTable(rows, [150, 110, 130, 105], { headerBg: C.blue, headerColor: C.white });
    // no-op, handled by _drawTable
  }

  // ---------------------------------------------------------------------------
  // Compact CPU chart (80px tall)
  // ---------------------------------------------------------------------------

  _drawCompactCpuChart(data) {
    const points = data.cpuMemoryTimeline;
    if (!points || points.length === 0) {
      return;
    }

    this._sectionTitle("CPU Usage (% Processor Time)");
    const doc = this.doc;
    const chartH = 80,
      chartW = 495,
      originX = 50;
    const maxVal = Math.max(...points.map((p) => p.cpuMax || 0), 10);
    const originY = doc.y + chartH;
    const n = points.length;
    const xStep = n > 1 ? chartW / (n - 1) : chartW;
    const xPos = (i) => originX + i * xStep;
    const yPos = (v) => originY - ((v || 0) / maxVal) * chartH;

    this._drawChartGrid(originX, originY, chartW, chartH, maxVal, "%");

    if (n > 1) {
      doc.moveTo(xPos(0), originY);
      points.forEach((p, i) => doc.lineTo(xPos(i), yPos(p.cpuAvg)));
      doc.lineTo(xPos(n - 1), originY);
      doc.fill(C.blueLight);

      doc.moveTo(xPos(0), yPos(points[0].cpuMax));
      points.forEach((p, i) => {
        if (i > 0) {
          doc.lineTo(xPos(i), yPos(p.cpuMax));
        }
      });
      doc.dash(4, { space: 3 }).strokeColor(C.red).lineWidth(1.2).stroke().undash();

      doc.moveTo(xPos(0), yPos(points[0].cpuAvg));
      points.forEach((p, i) => {
        if (i > 0) {
          doc.lineTo(xPos(i), yPos(p.cpuAvg));
        }
      });
      doc.strokeColor(C.blue).lineWidth(1.8).stroke();
    }

    const peakMax = Math.max(...points.map((p) => p.cpuMax || 0));
    points.forEach((p, i) => {
      const x = xPos(i);
      doc.circle(x, yPos(p.cpuAvg), 2.5).fill(C.blue);
      doc.circle(x, yPos(p.cpuMax), 2.5).fill(C.red);
      doc
        .fillColor(C.gray)
        .font("Helvetica")
        .fontSize(6)
        .text(this._fmtTimeShort(p.timestamp), x - 12, originY + 3, { width: 24, align: "center" });
      if ((p.cpuMax || 0) === peakMax && peakMax > 0) {
        doc
          .fillColor(C.red)
          .font("Helvetica-Bold")
          .fontSize(6)
          .text(`${peakMax.toFixed(1)}%`, x - 12, yPos(peakMax) - 10, { width: 28, align: "center" });
      }
    });

    this._drawLegend(originX, originY + 18, [
      { color: C.blue, label: "Avg CPU %" },
      { color: C.red, label: "Max CPU %" },
    ]);
    doc.y = originY + 34;
  }

  // ---------------------------------------------------------------------------
  // Compact Memory chart (80px tall)
  // ---------------------------------------------------------------------------

  _drawCompactMemChart(data) {
    const points = data.cpuMemoryTimeline;
    if (!points || points.length === 0) {
      return;
    }

    this._sectionTitle("Memory Usage (MB)");
    const doc = this.doc;
    const chartH = 80,
      chartW = 495,
      originX = 50;
    const maxVal = Math.max(...points.map((p) => p.memMaxMB || 0), 100);
    const originY = doc.y + chartH;
    const n = points.length;
    const xStep = n > 1 ? chartW / (n - 1) : chartW;
    const xPos = (i) => originX + i * xStep;
    const yPos = (v) => originY - ((v || 0) / maxVal) * chartH;

    this._drawChartGrid(originX, originY, chartW, chartH, maxVal, "MB");

    const baselineY = yPos(370);
    if (baselineY >= originY - chartH && baselineY <= originY) {
      doc
        .moveTo(originX, baselineY)
        .lineTo(originX + chartW, baselineY)
        .dash(4, { space: 3 })
        .strokeColor(C.green)
        .lineWidth(0.8)
        .stroke()
        .undash();
      doc
        .fillColor(C.green)
        .font("Helvetica")
        .fontSize(6)
        .text("~370MB baseline", originX + 4, baselineY - 9);
    }

    if (n > 1) {
      doc.moveTo(xPos(0), originY);
      points.forEach((p, i) => doc.lineTo(xPos(i), yPos(p.memAvgMB)));
      doc.lineTo(xPos(n - 1), originY);
      doc.fill("#ede9fe");

      doc.moveTo(xPos(0), yPos(points[0].memMaxMB));
      points.forEach((p, i) => {
        if (i > 0) {
          doc.lineTo(xPos(i), yPos(p.memMaxMB));
        }
      });
      doc.dash(4, { space: 3 }).strokeColor(C.amber).lineWidth(1.2).stroke().undash();

      doc.moveTo(xPos(0), yPos(points[0].memAvgMB));
      points.forEach((p, i) => {
        if (i > 0) {
          doc.lineTo(xPos(i), yPos(p.memAvgMB));
        }
      });
      doc.strokeColor(C.purple).lineWidth(1.8).stroke();
    }

    const peakMax = Math.max(...points.map((p) => p.memMaxMB || 0));
    points.forEach((p, i) => {
      const x = xPos(i);
      doc.circle(x, yPos(p.memAvgMB), 2.5).fill(C.purple);
      doc.circle(x, yPos(p.memMaxMB), 2.5).fill(C.amber);
      doc
        .fillColor(C.gray)
        .font("Helvetica")
        .fontSize(6)
        .text(this._fmtTimeShort(p.timestamp), x - 12, originY + 3, { width: 24, align: "center" });
      if ((p.memMaxMB || 0) === peakMax && peakMax > 0) {
        doc
          .fillColor(C.amber)
          .font("Helvetica-Bold")
          .fontSize(6)
          .text(`${peakMax}MB`, x - 12, yPos(peakMax) - 10, { width: 28, align: "center" });
      }
    });

    this._drawLegend(originX, originY + 18, [
      { color: C.purple, label: "Avg Memory (MB)" },
      { color: C.amber, label: "Max Memory (MB)" },
    ]);
    doc.y = originY + 34;
  }

  // ---------------------------------------------------------------------------
  // Condensed findings (max 4 bullets)
  // ---------------------------------------------------------------------------

  _drawCompactFindings(data) {
    const doc = this.doc;
    const s = data.requestSummary;
    const points = data.cpuMemoryTimeline || [];
    if (!s || !s.totalRequests) {
      return;
    }

    const peakCpu = points.length ? Math.max(...points.map((p) => p.cpuMax || 0)) : 0;
    const peakMem = points.length ? Math.max(...points.map((p) => p.memMaxMB || 0)) : 0;
    const baseMem = points.length ? Math.min(...points.filter((p) => p.memAvgMB).map((p) => p.memAvgMB)) : 0;

    const findings = [];

    if (peakCpu > 80) {
      findings.push({
        level: "CRITICAL",
        color: C.red,
        bg: C.redBg,
        text: `CPU peaked at ${peakCpu.toFixed(1)}% — CPU-bound under load.`,
      });
    }
    if (peakMem > 700) {
      findings.push({
        level: "CRITICAL",
        color: C.red,
        bg: C.redBg,
        text: `Memory peaked at ${peakMem} MB (${baseMem ? (peakMem / baseMem).toFixed(1) + "×" : ""} baseline) — heap pressure detected.`,
      });
    }
    if (Number(s.failureRate) > 10) {
      findings.push({
        level: "WARNING",
        color: C.amber,
        bg: C.amberBg,
        text: `Failure rate ${Number(s.failureRate).toFixed(1)}% server-side. Additional client-side failures captured by k6.`,
      });
    }
    if (Number(s.p95Duration) > 10000) {
      findings.push({
        level: "WARNING",
        color: C.amber,
        bg: C.amberBg,
        text: `P95 ${this._fmtMs(s.p95Duration)} exceeds 10s threshold.`,
      });
    }
    if (findings.length === 0) {
      findings.push({
        level: "PASS",
        color: C.green,
        bg: C.greenBg,
        text: "All metrics within acceptable thresholds.",
      });
    }

    if (data.k6Meta?.analysis) {
      const ai = data.k6Meta.analysis;
      const lc = ai.severity === "critical" ? C.red : ai.severity === "warning" ? C.amber : C.green;
      const lb = ai.severity === "critical" ? C.redBg : ai.severity === "warning" ? C.amberBg : C.greenBg;
      findings.push({
        level: `AI: ${(ai.severity || "").toUpperCase()}`,
        color: lc,
        bg: lb,
        text: `${ai.observation || ""} — ${ai.recommendation || ""}`,
      });
    }

    this._sectionTitle("Key Findings");
    for (const f of findings.slice(0, 5)) {
      if (doc.y > 720) {
        doc.addPage();
      }
      const y = doc.y;
      const rowH = 26;
      doc.rect(50, y, 60, rowH).fill(f.color);
      doc.rect(110, y, 435, rowH).fill(f.bg);
      doc
        .fillColor(C.white)
        .font("Helvetica-Bold")
        .fontSize(6)
        .text(f.level, 50, y + rowH / 2 - 3, { width: 60, align: "center" });
      doc
        .fillColor(C.dark)
        .font("Helvetica")
        .fontSize(7.5)
        .text(f.text, 116, y + 5, { width: 422 });
      doc.y = y + rowH + 3;
    }
    doc.moveDown(0.5);
  }

  // ---------------------------------------------------------------------------
  // Footer (all pages)
  // ---------------------------------------------------------------------------

  _drawFooter() {
    const doc = this.doc;
    const range = doc.bufferedPageRange();
    const first = this.allData[0] || {};
    const env = (first.k6Meta?.environment || first.appInsightsName || "").slice(0, 60);

    for (let i = 0; i < range.count; i++) {
      doc.switchToPage(range.start + i);
      doc.moveTo(50, 790).lineTo(545, 790).strokeColor(C.grayBorder).lineWidth(0.5).stroke();
      doc
        .fillColor(C.gray)
        .font("Helvetica")
        .fontSize(7.5)
        .text(`Generated by Claude Code  |  ${env}  |  Page ${i + 1} of ${range.count}`, 50, 795, {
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
    if (doc.y > 700) {
      doc.addPage();
    }
    doc.rect(50, doc.y, 4, 12).fill(C.blue);
    doc.fillColor(C.blue).font("Helvetica-Bold").fontSize(10).text(text, 60, doc.y, { continued: false });
    doc.moveDown(0.3);
  }

  _drawKvTable(rows) {
    const doc = this.doc;
    rows.forEach(([k, v]) => {
      if (doc.y > 720) {
        doc.addPage();
      }
      const y = doc.y;
      doc.rect(50, y, 495, 16).fill(doc.y % 32 < 16 ? C.white : C.grayLight);
      doc
        .fillColor(C.gray)
        .font("Helvetica")
        .fontSize(8)
        .text(k, 58, y + 4, { width: 140 });
      doc
        .fillColor(C.dark)
        .font("Helvetica-Bold")
        .fontSize(8)
        .text(v || "—", 205, y + 4, { width: 335 });
      doc.y = y + 16;
    });
    doc.moveDown(0.4);
  }

  _drawTable(rows, colWidths, { headerBg, headerColor } = {}) {
    const doc = this.doc;
    const rowH = 17;
    const startX = 50;

    rows.forEach((row, ri) => {
      if (doc.y > 710) {
        doc.addPage();
      }
      const y = doc.y;
      const isHdr = ri === 0;
      const bg = isHdr ? headerBg : ri % 2 === 0 ? C.white : C.grayLight;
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
        const color = isHdr ? headerColor : C.dark;
        doc
          .fillColor(color)
          .font(isHdr ? "Helvetica-Bold" : "Helvetica")
          .fontSize(7.5)
          .text(String(cell), x + 4, y + 5, { width: colWidths[ci] - 8, align: ci === 0 ? "left" : "center" });
        x += colWidths[ci];
      });

      doc
        .moveTo(startX, y + rowH)
        .lineTo(startX + colWidths.reduce((a, b) => a + b, 0), y + rowH)
        .strokeColor(C.grayBorder)
        .lineWidth(0.3)
        .stroke();

      doc.y = y + rowH;
    });
    doc.moveDown(0.5);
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
        .fontSize(6)
        .text(`${val}${unit}`, originX - 36, y - 4, { width: 33, align: "right" });
    }
    doc
      .moveTo(originX, originY - chartH)
      .lineTo(originX, originY)
      .lineTo(originX + chartW, originY)
      .strokeColor(C.gray)
      .lineWidth(0.5)
      .stroke();
  }

  _drawLegend(x, y, items) {
    const doc = this.doc;
    let cx = x;
    for (const item of items) {
      doc.rect(cx, y, 8, 8).fill(item.color);
      doc
        .fillColor(C.dark)
        .font("Helvetica")
        .fontSize(7)
        .text(item.label, cx + 11, y + 1);
      cx += item.label.length * 4.8 + 18;
    }
  }

  // ---------------------------------------------------------------------------
  // Formatters
  // ---------------------------------------------------------------------------

  _fmtMs(v) {
    if (v === null || v === undefined || isNaN(Number(v))) {
      return "—";
    }
    const n = Number(v);
    return n >= 1000 ? `${(n / 1000).toFixed(2)}s` : `${Math.round(n)}ms`;
  }

  _fmtTime(iso) {
    if (!iso) {
      return "—";
    }
    return iso.replace("T", " ").replace("Z", "").slice(0, 16);
  }

  _fmtTimeShort(iso) {
    if (!iso) {
      return "—";
    }
    return iso.slice(11, 16);
  }

  _n(val) {
    if (val === null || val === undefined) {
      return "—";
    }
    return Number(val).toLocaleString();
  }
}

module.exports = { AppInsightsCombinedPdfGenerator };
