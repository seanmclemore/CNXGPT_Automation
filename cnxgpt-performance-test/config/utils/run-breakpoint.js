/**
 * Runs all breakpoint tests using per-endpoint config from breakpoint-config.js
 * Usage: node cnxgpt-performance-test/config/utils/run-breakpoint.js
 */
const { execFileSync } = require("child_process");
const path = require("path");
const breakpointConfig = require("../breakpoint-config.js");

const runK6Path = path.resolve(__dirname, "run-k6.js");

for (const [script, config] of Object.entries(breakpointConfig)) {
  console.log(
    `\n━━━ ${script} (${config.startRate}→${config.stage2}→${config.stage3}→${config.stage4} req/s, max ${config.maxVUs} VUs) ━━━\n`
  );
  try {
    const args = [
      runK6Path,
      script,
      "--env",
      "scenario=breakpointTest",
      "--env",
      `START_RATE=${config.startRate}`,
      "--env",
      `STAGE_2_RATE=${config.stage2}`,
      "--env",
      `STAGE_3_RATE=${config.stage3}`,
      "--env",
      `STAGE_4_RATE=${config.stage4}`,
      "--env",
      `PRE_ALLOCATED_VUS=${config.preAllocatedVUs}`,
      "--env",
      `MAX_VUS=${config.maxVUs}`,
    ];
    if (config.durations) {
      args.push("--env", `BP_STAGE_1_DURATION=${config.durations[0]}`);
      args.push("--env", `BP_STAGE_2_DURATION=${config.durations[1]}`);
      args.push("--env", `BP_STAGE_3_DURATION=${config.durations[2]}`);
      args.push("--env", `BP_STAGE_4_DURATION=${config.durations[3]}`);
      args.push("--env", `BP_STAGE_5_DURATION=${config.durations[4]}`);
    }
    execFileSync("node", args, { stdio: "inherit", cwd: process.cwd() });
  } catch {
    // continue to next test even if one fails
  }
}
