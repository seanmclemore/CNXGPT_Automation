/**
 * Shared test utility helpers for assistant lifecycle management.
 *
 * Provides a consistent naming and cleanup pattern for tests that create
 * assistants as part of their setup, ensuring no orphaned assistants are
 * left behind after a test run.
 */

/**
 * Generates a short unique suffix for assistant names.
 * Format: YYYY-MM-DD-xxxx (date + 4-char random alphanumeric)
 *
 * @returns {string}
 */
export const shortId = () => `${new Date().toISOString().slice(0, 10)}-${Math.random().toString(36).slice(2, 6)}`;

/**
 * Deletes an assistant by name via the assistants API.
 * Safe to call even if the assistant does not exist — exits silently.
 *
 * @param {import("@playwright/test").Page} page
 * @param {string} name - The exact assistant name to delete
 */
export async function cleanupAssistant(page, name) {
  const baseUrl = process.env.CNXCHAT_URL || page.url().split("/").slice(0, 3).join("/");
  const listUrl = `${baseUrl}/api/assistants/v2?endpoint=assistants&order=desc&limit=100`;
  const listResponse = await page.request.get(listUrl);
  if (!listResponse.ok()) {
    return;
  }
  const data = await listResponse.json();
  const match = (data?.data || data || []).find((a) => a.name === name);
  if (!match) {
    return;
  }
  const deleteResponse = await page.request.delete(`${baseUrl}/api/assistants/v2/${match.id}?endpoint=assistants`);
  if (deleteResponse.ok()) {
    console.log(`Cleanup: deleted assistant "${name}"`);
  } else {
    console.log(`Cleanup: failed to delete assistant "${name}" (${deleteResponse.status()})`);
  }
}
