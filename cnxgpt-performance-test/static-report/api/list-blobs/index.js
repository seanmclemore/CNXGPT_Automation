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

  // Optional prefix filter from query param (e.g., ?prefix=20260414)
  const prefix = (req && req.query && req.query.prefix) || "";
  const prefixParam = prefix ? `&prefix=${encodeURIComponent(prefix)}` : "";

  try {
    const blobs = [];
    let marker = "";
    do {
      const url = `${BASE_URL}?restype=container&comp=list&${SAS_TOKEN}${prefixParam}${marker ? "&marker=" + marker : ""}`;
      const response = await fetchUrl(url);
      if (response.status !== 200) {
        context.res = { status: response.status, body: response.body };
        return;
      }
      const nameMatches = response.body.match(/<Name>(.*?)<\/Name>/g) || [];
      nameMatches.forEach((m) => {
        const name = m.replace(/<\/?Name>/g, "");
        if (name.endsWith(".json") && name.includes("summary_")) {
          blobs.push(name);
        }
      });
      const markerMatch = response.body.match(/<NextMarker>(.*?)<\/NextMarker>/);
      marker = markerMatch && markerMatch[1] ? markerMatch[1] : "";
    } while (marker);

    context.res = {
      status: 200,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(blobs),
    };
  } catch (err) {
    context.res = { status: 500, body: err.message };
  }
};
