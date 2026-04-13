/**
 * AI-powered performance test analyzer.
 * Uses OpenAI (GPT-5.4) to analyze k6 test results and generate observations.
 */
const OpenAI = require("openai").default;
const fs = require("fs");
const path = require("path");
require("dotenv").config();

const REPORTS_DIR = path.resolve(__dirname, "..", "..", "cnxgpt-performance-test", "reports");

class PerformanceAnalyzer {
  constructor(apiKey) {
    if (!apiKey) {
      throw new Error("OPENAI_API_KEY is required.");
    }
    this.client = new OpenAI({ apiKey });
    this.model = "gpt-5.4";
  }

  async analyzeResult(data) {
    const meta = data._meta || {};
    const metrics = data.metrics || {};
    const prompt = this._buildPrompt(meta, metrics);

    try {
      const response = await this.client.chat.completions.create({
        model: this.model,
        max_completion_tokens: 1000,
        messages: [
          { role: "system", content: this._getSystemPrompt() },
          { role: "user", content: prompt },
        ],
      });
      const text = response.choices?.[0]?.message?.content || "";
      return this._parseResponse(text);
    } catch (err) {
      console.error(`  ⚠️  AI analysis failed: ${err.message}`);
      return this._fallback(err.message);
    }
  }

  _getSystemPrompt() {
    return `You are an expert performance engineer analyzing k6 load test results.
You analyze API endpoint performance metrics and provide concise, actionable observations.

Respond in EXACTLY this JSON format (no markdown, no backticks, just raw JSON):

{
  "severity": "healthy | warning | critical",
  "observation": "A 1-2 sentence summary of what happened during the test",
  "recommendation": "A specific, actionable next step"
}

Severity definitions:
- healthy: Error rate < 1%, avg response < 2s, p95 < 5s
- warning: Error rate 1-10%, or avg response 2-10s, or p95 5-15s
- critical: Error rate > 10%, or avg response > 10s, or p95 > 15s, or timeouts detected

Be specific about numbers. Mention the exact error rate, response times, and status codes.
If breakpoint data is present, identify at which stage the system started failing.
Keep observations concise — no more than 2 sentences.`;
  }

  _buildPrompt(meta, metrics) {
    const d = metrics.http_req_duration || {};
    const f = metrics.http_req_failed || {};
    const r = metrics.http_reqs || {};
    const v = metrics.vus || {};
    const it = metrics.iterations || {};

    const statusCodes = [
      "status_200",
      "status_400",
      "status_401",
      "status_403",
      "status_404",
      "status_500",
      "status_502",
      "status_503",
      "status_504",
      "timeout_errors",
    ]
      .filter((s) => metrics[s] && (metrics[s].count > 0 || metrics[s].value > 0))
      .map((s) => `${s}: ${metrics[s].count || metrics[s].value}`)
      .join(", ");

    let bpInfo = "";
    if (meta.stages) {
      bpInfo = `\nBreakpoint stages: ${meta.stages.map((s) => `${s.label}: ${s.targetRate} req/s for ${s.duration}`).join(" → ")}`;
    }

    const fmt = (val) => (val ? (val / 1000).toFixed(2) + "s" : "N/A");

    return `Analyze this k6 performance test result:

Endpoint: ${meta.script || "unknown"}
Scenario: ${meta.scenario || "unknown"}

Response Times: avg=${fmt(d.avg)}, min=${fmt(d.min)}, med=${fmt(d.med)}, max=${fmt(d.max)}, p90=${fmt(d["p(90)"])}, p95=${fmt(d["p(95)"])}
Requests: ${r.count || r.value || 0} total, ${r.rate ? r.rate.toFixed(2) : "N/A"} req/s
Failed: ${f.value !== undefined ? (f.value * 100).toFixed(2) + "%" : "N/A"}
VUs: max ${v.max || "N/A"}, Iterations: ${it.count || it.value || 0}
Status Codes: ${statusCodes || "none"}
${bpInfo}
Thresholds: duration avg<25s ${d.avg && d.avg < 25000 ? "PASSED" : "FAILED"}, failed rate<1% ${f.value !== undefined && f.value < 0.01 ? "PASSED" : "FAILED"}`;
  }

  _parseResponse(text) {
    try {
      const m = text.match(/\{[\s\S]*?}/);
      if (m) {
        return JSON.parse(m[0]);
      }
    } catch {
      // fall through
    }
    return { severity: "warning", observation: text.substring(0, 300), recommendation: "Manual review required." };
  }

  _fallback(reason) {
    return {
      severity: "unknown",
      observation: `AI analysis unavailable: ${reason}`,
      recommendation: "Review metrics manually.",
    };
  }

  /**
   * Generates a brief, plain-language description of what a K6 test does.
   * Reads the script source and asks the AI for a 1-sentence description.
   * @param {string} scriptName - e.g. "chat-with-assistant.pt.js"
   * @param {string} scriptSource - the full source code of the K6 test script
   * @returns {Promise<string>} a one-sentence description
   */
  async generateDescription(scriptName, scriptSource) {
    try {
      const response = await this.client.chat.completions.create({
        model: this.model,
        max_completion_tokens: 150,
        messages: [
          {
            role: "system",
            content: `You generate a single, concise, plain-language sentence describing what a K6 performance test does from the user's perspective. Examples:
- "User sends a chat message to an AI assistant and streams the response."
- "User fetches the list of available AI models."
- "User retrieves their conversation history."

Rules:
- Always start with "User" as the subject.
- One sentence only, no quotes, no period at the end.
- Focus on what the user action is, not implementation details.
- Respond with ONLY the description sentence, nothing else.`,
          },
          {
            role: "user",
            content: `Script name: ${scriptName}\n\nSource code:\n${scriptSource}`,
          },
        ],
      });
      const text = response.choices?.[0]?.message?.content?.trim() || "";
      // Strip surrounding quotes if AI added them
      return text.replace(/^["']|["']$/g, "").replace(/\.$/, "");
    } catch (err) {
      console.error(`  ⚠️  Description generation failed: ${err.message}`);
      return null;
    }
  }
}

async function analyzeAllResults(force = false) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    console.error("❌ OPENAI_API_KEY not found in .env — skipping AI analysis.");
    return;
  }

  const analyzer = new PerformanceAnalyzer(apiKey);
  const files = fs.readdirSync(REPORTS_DIR).filter((f) => f.endsWith(".json"));
  let analyzed = 0;
  let skipped = 0;

  for (const file of files) {
    const filePath = path.join(REPORTS_DIR, file);
    const data = JSON.parse(fs.readFileSync(filePath, "utf-8"));

    if (data._meta?.analysis && !force) {
      skipped++;
      continue;
    }

    const name = data._meta?.script || file.replace(".json", "");
    console.log(`  🔍 Analyzing: ${name}...`);
    const analysis = await analyzer.analyzeResult(data);

    if (!data._meta) {
      data._meta = {};
    }
    data._meta.analysis = analysis;

    // Generate description if missing
    if (!data._meta.description && data._meta.script) {
      const scriptPath = path.resolve(REPORTS_DIR, "..", "scripts", data._meta.script);
      if (fs.existsSync(scriptPath)) {
        const scriptSource = fs.readFileSync(scriptPath, "utf-8");
        const description = await analyzer.generateDescription(data._meta.script, scriptSource);
        if (description) {
          data._meta.description = description;
          console.log(`    📝 Description: ${description}`);
        }
      }
    }

    fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
    analyzed++;
  }

  console.log(`\n✅ AI analysis complete: ${analyzed} analyzed, ${skipped} skipped (already analyzed).`);
  if (skipped > 0) {
    console.log("   Use --force to re-analyze all files.");
  }
}

if (require.main === module) {
  const force = process.argv.includes("--force");
  console.log("🧠 Performance AI Analysis Agent starting...\n");
  analyzeAllResults(force)
    .then(() => console.log("\n🤖 Analysis complete."))
    .catch((err) => {
      console.error("💥 Agent crashed:", err.message);
      process.exit(1);
    });
}

module.exports = { PerformanceAnalyzer, analyzeAllResults };
