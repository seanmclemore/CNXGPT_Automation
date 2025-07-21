export function logResponse(statusCode, url, response, debugMode) {
  if (!debugMode) {
    return;
  } // Only log if debug mode is disabled

  const statusMessages = {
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
  const logFunction = statusCode === 200 ? console.log : console.error;

  logFunction(`
    [${statusMessage}]
    - VU: ${__VU}
    - Iteration: ${__ITER}
    - Time: ${new Date().toISOString()}
    - Response Time: ${response.timings.duration}ms
    - URL: ${url}
    - Response Body: ${response.body.slice(0, 500)}...
    ----------------------------------------
  `);
}
