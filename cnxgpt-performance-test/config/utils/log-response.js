export function logResponse(statusCode, url, response, debugMode) {
  // Always log errors, only suppress success (200) logs behind debug mode
  if (statusCode === 200 && !debugMode) {
    return;
  }

  const statusMessages = {
    0: "TIMEOUT - No response from server",
    200: "SUCCESS - 200 OK",
    400: "CLIENT ERROR 400",
    401: "UNAUTHORIZED ERROR 401",
    403: "FORBIDDEN ERROR 403",
    404: "NOT FOUND ERROR 404",
    500: "SERVER ERROR 500",
    502: "BAD GATEWAY ERROR 502",
    503: "SERVICE UNAVAILABLE ERROR 503",
    504: "GATEWAY TIMEOUT ERROR 504",
  };

  const statusMessage = statusMessages[statusCode] || `OTHER ERROR - ${statusCode}`;
  const logFunction = statusCode === 200 ? console.log : console.warn;
  const body = response && response.body ? response.body.slice(0, 500) : "(no response body)";
  const duration = response && response.timings ? `${response.timings.duration}ms` : "N/A";
  const errorMsg = response && response.error ? response.error : "";

  logFunction(`[${statusMessage}] ${url} | ${duration}${errorMsg ? " | " + errorMsg : ""} | Body: ${body}`);
}
