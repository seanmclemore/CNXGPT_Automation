import { request } from "@playwright/test";
import { RequestInterceptor, createLoggingInterceptor } from "../utils/request-interceptor";
import { ResponseTransformer, jsonTransformer, eventStreamTransformer } from "../utils/response-transformer";
import Ajv from "ajv";

export class BaseApiClient {
  constructor() {
    this.baseURL = process.env.API_BASE_URL || "https://business.qa.homunculicious.com";

    this.requestInterceptor = new RequestInterceptor();
    this.responseTransformer = new ResponseTransformer();
    this.ajv = new Ajv({ allErrors: true });

    this.requestInterceptor.use(createLoggingInterceptor());
    this.responseTransformer.use(jsonTransformer);
    this.responseTransformer.use(eventStreamTransformer);
  }

  /**
   * Makes a standard HTTP request and processes JSON or text/html responses.
   *
   * @author Ricci Getuaban
   * @refactored Sean McLemore
   * @param {string} method - HTTP method (e.g., "GET", "POST").
   * @param {string} url - The API endpoint URL.
   * @param {object|null} [data=null] - Optional request payload.
   * @param {object} [options={}] - Additional request options (e.g., headers).
   * @returns {Promise<{status: number, data: any}>} - The response status and parsed data.
   */
  async makeRequest(method, url, data = null, options = {}) {
    try {
      const config = this.buildRequestConfig(method, url, data, options);
      const response = await this.context[method.toLowerCase()](url, config);

      const transformed = await this.responseTransformer.transform(response);

      const parsedData = transformed.jsonData ?? transformed.eventData ?? (await transformed.text?.()) ?? null;

      return {
        status: transformed.status(),
        data: parsedData,
      };
    } catch (error) {
      console.error(`Error making ${method} request to ${url}:`, error);
      throw error;
    }
  }

  // Create API context with storage state
  async createContext(storageState) {
    const context = await request.newContext({
      baseURL: this.baseURL,
      storageState, // Using the authenticated session's storage state
      timeout: parseInt(process.env.API_TIMEOUT || "30000"),
    });

    // Define all HTTP methods to override
    const methods = ["get", "post", "put", "patch", "delete"];

    // Dynamically override each method
    methods.forEach((method) => {
      const originalMethod = context[method].bind(context);

      context[method] = async (url, options = {}) => {
        // Add method and url to options if not present
        options.method = method.toUpperCase();
        options.url = url;

        // Intercept the request to handle it (can modify config here)
        const config = await this.requestInterceptor.handleRequest(options);

        // Pass the request to retryRequest with config (including payload)
        return this.retryRequest(() => originalMethod(config.url, config), options);
      };
    });

    return context;
  }

  async retryRequest(requestFn, options, maxRetries = 3, delay = 1000) {
    let lastError;

    // Attach payload to options, so we can access it
    const payload = options.body || {}; // Assuming body contains the payload

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        const response = await requestFn(options);

        // Check for server error status codes (5xx)
        if ([500, 502, 503, 504].includes(response.status())) {
          const responseBody = await response.json();
          console.error(`Attempt ${attempt}: Server error (${response.status()}) encountered.`);
          console.error("Response Body:", JSON.stringify(responseBody, null, 2));
          console.error("Request Payload:", JSON.stringify(payload, null, 2));
          throw new Error(`Server error: ${response.status()}`);
        }

        return await this.responseTransformer.transform(response);
      } catch (error) {
        lastError = error;
        console.warn(`Request failed (attempt ${attempt}/${maxRetries}):`, error.message);

        if (attempt < maxRetries) {
          await new Promise((resolve) => setTimeout(resolve, delay * attempt));
        }
      }
    }
    throw lastError;
  }

  validateSchema(data, schema) {
    const validate = this.ajv.compile(schema);
    const valid = validate(data);

    if (!valid) {
      throw new Error(`Schema validation failed: ${this.ajv.errorsText(validate.errors)}`);
    }
    return true;
  }

  /**
   * Builds a standardized HTTP request configuration.
   *
   * @author Sean McLemore
   * @param {string} method - HTTP method (e.g., "GET", "POST").
   * @param {string} url - The URL to which the request will be sent.
   * @param {object|null} [data=null] - Optional request body data.
   * @param {object} [options={}] - Additional request options (e.g., headers).
   * @returns {object} The complete request configuration object.
   */
  buildRequestConfig(method, url, data = null, options = {}) {
    return {
      ...options,
      method: method.toUpperCase(),
      url,
      data: data ? data : undefined,
    };
  }
}
