const { test, expect } = require("@playwright/test");
const { callSPGetAssistantRoster } = require("../../../../StoredProcedures/SpCalls");

test("Fetch assistants from DB", async () => {
  const assistants = await callSPGetAssistantRoster("095cf8eb-b79d-4542-9ae1-dbd9cce8ed28");
  expect(assistants.length).toBeGreaterThan(0);
  console.log("Roster Result:", assistants);
});
