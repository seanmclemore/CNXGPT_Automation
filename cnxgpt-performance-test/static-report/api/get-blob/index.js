const https = require("https");
const { Buffer } = require("buffer");

const STORAGE_ACCOUNT = "sidekickqa01gptsa9290";
const CONTAINER = "performance-test-results";
const SAS_TOKEN = process.env.BLOB_SAS_TOKEN;
const BASE_URL = `https://${STORAGE_ACCOUNT}.blob.core.windows.net/${CONTAINER}`;

function fetchUrl(url, binary = false) {
  return new Promise((resolve, reject) => {
    https.get(url, (res) => {
      if (binary) {
        const chunks = [];
        res.on("data", (chunk) => chunks.push(chunk));
        res.on("end", () => resolve({ status: res.statusCode, body: Buffer.concat(chunks) }));
      } else {
        let data = "";
        res.on("data", (chunk) => (data += chunk));
        res.on("end", () => resolve({ status: res.statusCode, body: data }));
      }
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

  // Validate blob name — must match expected path patterns, prevents path traversal
  const validBlobPattern = /^[\w\-.]+(\/[\w\-.]+)*(\.json|\.pdf|\.jsonl)$/;
  if (blobName.includes("..") || !validBlobPattern.test(blobName)) {
    context.res = { status: 400, body: "Invalid blob name" };
    return;
  }

  const isPdf = blobName.toLowerCase().endsWith(".pdf");

  try {
    const url = `${BASE_URL}/${blobName.split("/").map(encodeURIComponent).join("/")}?${SAS_TOKEN}`;
    const response = await fetchUrl(url, isPdf);

    if (isPdf) {
      context.res = {
        status: response.status,
        headers: {
          "Content-Type": "application/pdf",
          "Content-Disposition": `inline; filename="${blobName.split("/").pop()}"`,
        },
        body: response.body,
        isRaw: true,
      };
    } else {
      context.res = {
        status: response.status,
        headers: { "Content-Type": "application/json" },
        body: response.body,
      };
    }
  } catch (err) {
    context.res = { status: 500, body: err.message };
  }
};
