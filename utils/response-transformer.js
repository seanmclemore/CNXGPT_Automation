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
    if (contentType.includes("application/json")) {
      const data = await response.json();
      response.jsonData = data;
    }
    return response;
  } catch (error) {
    throw new Error(`JSON transformation failed: ${error.message}`);
  }
};
