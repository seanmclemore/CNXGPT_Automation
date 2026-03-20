const https = require("https");

const STORAGE_ACCOUNT = "sidekickqa01gptsa9290";
const CONTAINER = "performance-test-results";
const SAS_TOKEN = process.env.BLOB_SAS_TOKEN;
const BASE_URL = `https://${STORAGE_ACCOUNT}.blob.core.windows.net/${CONTAINER}`;

function fetchUrl(url) {
  return new Promise((resolve, reject) => {
    https.get(url, (res) => {
      let data = "";
      res.on("data", (chunk) => (data += chunk));
      res.on("end", () => resolve({ status: res.statusCode, body: data }));
      res.on("error", reject);
    });
  });
}

module.exports = async function (context, req) {
  if (!SAS_TOKEN) {
    context.res = { status: 500, body: "BLOB_SAS_TOKEN not configured" };
    return;
  }

  const blobName = req.query.name;
  if (!blobName) {
    context.res = { status: 400, body: "Missing 'name' query parameter" };
    return;
  }

  // Prevent path traversal
  if (blobName.includes("..")) {
    context.res = { status: 400, body: "Invalid blob name" };
    return;
  }

  try {
    const url = `${BASE_URL}/${encodeURIComponent(blobName)}?${SAS_TOKEN}`;
    const response = await fetchUrl(url);

    context.res = {
      status: response.status,
      headers: { "Content-Type": "application/json" },
      body: response.body,
    };
  } catch (err) {
    context.res = { status: 500, body: err.message };
  }
};
