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
