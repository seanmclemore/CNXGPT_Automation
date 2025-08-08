export function setup() {
  // Generate RUN_ID dynamically
  const runId = new Date().toISOString().slice(0, 10).replace(/-/g, "") + "." + new Date().getHours();
  console.log(`RUN_ID ${runId}`);
  return { runId };
}
