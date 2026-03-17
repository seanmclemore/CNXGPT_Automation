/**
 * Per-endpoint configuration for stress tests.
 * Define the number of VUs for each test script.
 * Used by: npm run k6:stress
 */
module.exports = {
  "list-assistants.pt.js": { vus: 5 },
  "user.pt.js": { vus: 10 },
  "balance.pt.js": { vus: 3 },
  "conversations.pt.js": { vus: 7 },
  "endpoints.pt.js": { vus: 2 },
  "models.pt.js": { vus: 4 },
  "tools.pt.js": { vus: 2 },
  "access-level.pt.js": { vus: 5 },
  "get-message.pt.js": { vus: 6 },
};
