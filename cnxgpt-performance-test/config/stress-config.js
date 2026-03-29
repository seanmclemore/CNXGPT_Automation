/**
 * Per-endpoint configuration for stress tests.
 * Define the number of VUs for each test script.
 * Used by: npm run k6:stress
 */
module.exports = {
  "list-assistants.pt.js": { vus: 100 },
  "user.pt.js": { vus: 100 },
  "balance.pt.js": { vus: 100 },
  "conversations.pt.js": { vus: 25 },
  "endpoints.pt.js": { vus: 100 },
  "models.pt.js": { vus: 100 },
  "tools.pt.js": { vus: 100 },
  "access-level.pt.js": { vus: 100 },
  "get-message.pt.js": { vus: 25 },
  "chat-with-assistants.pt.js": { vus: 25 },
};
