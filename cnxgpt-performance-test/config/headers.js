// Common headers
export const getCommonHeader = (authToken = null, origin = null) => {
  const headers = {
    accept: "*/*",
    "accept-language": "en-US,en;q=0.9",
    origin: origin || (__ENV.ENVIRONMENT || "https://qa-01-employee.ixplatform.ai").replace(/\/+$/, ""),
    "cache-control": "no-cache",
    pragma: "no-cache",
    priority: "u=1, i",
    "request-id": `|${__VU}${Date.now()}`,
    "sec-ch-ua": '"Not(A:Brand";v="99", "Google Chrome";v="133", "Chromium";v="133"',
    "sec-ch-ua-mobile": "?0",
    "sec-ch-ua-platform": '"macOS"',
    "sec-fetch-dest": "empty",
    "sec-fetch-mode": "cors",
    "sec-fetch-site": "same-origin",
    traceparent: `00-${__VU}${Date.now()}-${__VU}${Date.now()}-01`,
    "user-agent":
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/133.0.0.0 Safari/537.36",
  };

  if (authToken) {
    headers.authorization = authToken;
  }

  return headers;
};
