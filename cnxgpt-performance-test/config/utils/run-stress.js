/**
 * Runs all stress tests using per-endpoint VU config from stress-config.js
 * Usage: node cnxgpt-performance-test/config/utils/run-stress.js
 */
const { execFileSync } = require("child_process");
const path = require("path");
const stressConfig = require("../stress-config.js");

const runK6Path = path.resolve(__dirname, "run-k6.js");

for (const [script, config] of Object.entries(stressConfig)) {
  console.log(`\n━━━ ${script} (${config.vus} VUs) ━━━\n`);
  try {
    execFileSync("node", [runK6Path, script, "--env", "scenario=stressTest", "--env", `VUS=${config.vus}`], {
      stdio: "inherit",
      cwd: process.cwd(),
    });
  } catch {
    // continue to next test even if one fails
  }
}
