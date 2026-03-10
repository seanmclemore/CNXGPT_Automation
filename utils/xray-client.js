/**
 * Xray Cloud API Client
 *
 * Handles authentication and result import to Xray Cloud REST API v2.
 * Used by the custom Playwright reporter to push test results to Jira/Xray.
 *
 * @module xray-client
 * @author Sean McLemore
 */

import { Buffer } from "buffer";

const XRAY_BASE_URL = process.env.XRAY_CLOUD_BASE_URL || "https://xray.cloud.getxray.app";

let cachedToken = null;

/**
 * Authenticate with Xray Cloud and return a bearer token.
 * Caches the token for the duration of the process.
 *
 * @returns {Promise<string>} Bearer token
 */
async function authenticate() {
  if (cachedToken) {
    return cachedToken;
  }

  const clientId = process.env.XRAY_CLIENT_ID;
  const clientSecret = process.env.XRAY_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    throw new Error("XRAY_CLIENT_ID and XRAY_CLIENT_SECRET must be set in .env");
  }

  console.log("[Xray] Authenticating with Xray Cloud...");

  const response = await fetch(`${XRAY_BASE_URL}/api/v2/authenticate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ client_id: clientId, client_secret: clientSecret }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`[Xray] Authentication failed (${response.status}): ${errorText}`);
  }

  // Xray returns the token as a plain JSON string (with quotes)
  const token = (await response.text()).replace(/"/g, "");
  cachedToken = token;
  console.log("[Xray] Authentication successful.");
  return token;
}

/**
 * Import test execution results to Xray Cloud using the multipart endpoint.
 *
 * @param {object} info - Test execution metadata (summary, project, etc.)
 * @param {object} results - Xray JSON results object with testExecutionKey and tests array
 * @returns {Promise<object>} Xray import response
 */
async function importExecutionResults(info, results) {
  const token = await authenticate();

  const FormData = (await import("form-data")).default;
  const https = await import("https");
  const form = new FormData();

  // Part 1: Info (Test Execution / Jira issue fields)
  form.append("info", Buffer.from(JSON.stringify(info)), {
    filename: "info.json",
    contentType: "application/json",
  });

  // Part 2: Results (Xray JSON format with tests array + evidences inline as base64)
  form.append("results", Buffer.from(JSON.stringify(results)), {
    filename: "results.json",
    contentType: "application/json",
  });

  console.log(`[Xray] Importing ${results.tests?.length || 0} test result(s) to Xray...`);

  const url = new URL(`${XRAY_BASE_URL}/api/v2/import/execution/multipart`);

  return new Promise((resolve, reject) => {
    const options = {
      method: "POST",
      hostname: url.hostname,
      path: url.pathname,
      headers: {
        Authorization: `Bearer ${token}`,
        ...form.getHeaders(),
      },
    };

    const req = https.request(options, (res) => {
      let data = "";
      res.on("data", (chunk) => {
        data += chunk;
      });
      res.on("end", () => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          const result = JSON.parse(data);
          console.log(
            `[Xray] ✅ Import successful. Test Execution: ${result.key || result.id || JSON.stringify(result)}`
          );
          resolve(result);
        } else {
          reject(new Error(`[Xray] Import failed (${res.statusCode}): ${data}`));
        }
      });
    });

    req.on("error", (error) => {
      reject(new Error(`[Xray] Request error: ${error.message}`));
    });

    form.pipe(req);
  });
}

export { authenticate, importExecutionResults };
