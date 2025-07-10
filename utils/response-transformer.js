export class ResponseTransformer {
  constructor() {
    this.transformers = [];
  }

  use(transformer) {
    if (typeof transformer !== "function") {
      throw new TypeError("Transformer must be a function");
    }
    this.transformers.push(transformer);
    return this;
  }

  async transform(response) {
    if (!response) {
      throw new Error("Response is required");
    }

    try {
      let transformedResponse = response;
      for (const transformer of this.transformers) {
        transformedResponse = await transformer(transformedResponse);
      }
      return transformedResponse;
    } catch (error) {
      throw new Error(`Transform failed: ${error.message}`);
    }
  }
}

export const jsonTransformer = async (response) => {
  if (!response) {
    throw new Error("Response is required");
  }

  try {
    const contentType = response.headers()?.["content-type"] || "";

    // Log if API_DEBUG is enabled
    if (process.env.API_DEBUG === "true") {
      const statusCode = response.status();
      const url = response.url();

      console.log(`Response received from: ${url}`);
      console.log(`Status Code: ${statusCode}`);
      console.log(`Content-Type: ${contentType}`);

      if (contentType.includes("application/json")) {
        try {
          const jsonData = await response.json();
          console.log("Response JSON Data:", JSON.stringify(jsonData, null, 2));
        } catch (error) {
          console.error("Failed to parse JSON response:", error);
        }
      } else {
        const textData = await response.text();
        console.log("Response Text Data:", textData);
      }
    }

    if (contentType.includes("application/json")) {
      const data = await response.json();
      response.jsonData = data;
    }
    return response;
  } catch (error) {
    throw new Error(`JSON transformation failed: ${error.message}`);
  }
};

export const eventStreamTransformer = async (response) => {
  const contentType = response.headers()?.["content-type"] || "";

  if (response.status() === 200 && contentType.includes("text/event-stream")) {
    const text = await response.text();
    const events = text
      .split("\n")
      .filter(Boolean)
      .map((event) => {
        const prefix = "data:";
        return event.startsWith(prefix) ? event.slice(prefix.length).trim() : null;
      })
      .filter(Boolean);

    response.eventData = events; // Attach parsed event data
  }

  return response;
};

/**
 * Transforms a Playwright APIResponse from a file upload request.
 *
 * This transformer safely parses the response body as JSON or text,
 * attaches the parsed data to the response object as `uploadData`,
 * and validates that the input is a valid Playwright APIResponse.
 *
 * @author Sean McLemore
 *
 * @param {import('@playwright/test').APIResponse} response - The Playwright APIResponse object.
 * @returns {Promise<import('@playwright/test').APIResponse>} The same response object with `uploadData` property attached.
 * @throws {Error} Throws if the input is not a valid APIResponse or if parsing the response body fails.
 */
export const fileUploadTransformer = async (response) => {
  if (!response) {
    throw new Error("Response is required");
  }

  const isApiResponse =
    typeof response.status === "function" &&
    typeof response.json === "function" &&
    typeof response.headers === "function";

  if (!isApiResponse) {
    console.error("DEBUG: Invalid response passed to transformer:", response);
    throw new Error("Invalid response object passed to fileUploadTransformer");
  }

  try {
    const status = response.status();
    console.log(`fileUploadTransformer: Response status: ${status}`);
    let data;

    try {
      data = await response.json();
    } catch {
      data = await response.text();
    }

    response.uploadData = data; // Attach for downstream use
    return response;
  } catch (error) {
    throw new Error(`File upload transformation failed: ${error.message}`);
  }
};
