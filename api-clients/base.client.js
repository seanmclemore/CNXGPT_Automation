import { request } from "@playwright/test";
import { RequestInterceptor, createLoggingInterceptor } from "../utils/request-interceptor";
import addFormats from "ajv-formats";
import {
  ResponseTransformer,
  jsonTransformer,
  eventStreamTransformer,
  fileUploadTransformer,
} from "../utils/response-transformer";
import Ajv from "ajv";

export class BaseApiClient {
  constructor() {
    this.baseURL = process.env.API_BASE_URL || "https://qa-01-employee.ixplatform.ai";

    this.requestInterceptor = new RequestInterceptor();
    this.responseTransformer = new ResponseTransformer();
    this.ajv = new Ajv({ allErrors: true });
    addFormats(this.ajv);

    this.ajv.addFormat("date-time", {
      validate: (date) => !date || !isNaN(Date.parse(date)),
    });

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

      // Auto-detect if transformation is needed
      const isTransformable = response && typeof response.headers === "function";

      if (isTransformable) {
        const transformed = await this.responseTransformer.transform(response);
        const parsedData = transformed.jsonData ?? transformed.eventData ?? (await transformed.text?.()) ?? null;

        // Print debug logs if API_DEBUG=true
        if (process.env.API_DEBUG === "true") {
          console.log(`[API DEBUG] ${method.toUpperCase()} ${url} response:\n`, JSON.stringify(parsedData, null, 2));
        }

        return {
          status: transformed.status(),
          data: parsedData,
        };
      } else {
        const status = typeof response.status === "function" ? response.status() : response.status;
        const json = typeof response.json === "function" ? await response.json() : response.data;

        if (process.env.API_DEBUG === "true") {
          console.log(`[API DEBUG] ${method.toUpperCase()} ${url} response:\n`, JSON.stringify(json, null, 2));
        }

        return { status, data: json };
      }
    } catch (error) {
      console.error(`Error making ${method.toUpperCase()} request to ${url}:`, error);
      throw error;
    }
  }

  /**
   * Makes a multipart HTTP request using Playwright's native multipart support.
   *
   * This method is designed specifically for file uploads or requests that require
   * multipart/form-data encoding. It bypasses any retry or interceptor logic and
   * applies a custom transformer to handle the file upload response.
   *
   * @author Sean McLemore
   *
   * @param {string} method - The HTTP method to use (e.g., "POST").
   * @param {string} url - The API endpoint URL.
   * @param {object|null} data - The multipart form data object, structured according to Playwright's expectations.
   * @param {object} [options={}] - Additional request options (e.g., headers).
   *
   * @returns {Promise<{status: number, data: any}>} - The HTTP response status and the transformed response data.
   *
   * @throws {Error} Throws if the response is not a valid Playwright APIResponse or if the request fails.
   */
  async makeMultipartRequest(method, url, data = null, options = {}) {
    try {
      const rawResponse = await this.context.fetch(url, {
        method: method.toUpperCase(),
        multipart: data,
        ...options,
      });

      // Make sure it’s a real APIResponse object
      if (typeof rawResponse?.status !== "function" || typeof rawResponse?.json !== "function") {
        console.error("❌ Not a valid APIResponse:", rawResponse);
        throw new Error("Expected Playwright APIResponse, but got something else");
      }

      const transformed = await fileUploadTransformer(rawResponse);

      return {
        status: transformed.status(),
        data: transformed.uploadData,
      };
    } catch (error) {
      console.error(`❌ Error in makeMultipartRequest to ${url}:`, error);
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

  /**
   * Creates an APIRequestContext using a Bearer token.
   * Intended for Admin Center and other token-authenticated APIs.
   */
  async createTokenContext({ token, baseURL, extraHeaders = {} }) {
    if (!token) {
      throw new Error("❌ API token is required to create a token-based API context");
    }

    if (!baseURL) {
      throw new Error("❌ baseURL is required for token-based API context");
    }

    const context = await request.newContext({
      baseURL,
      extraHTTPHeaders: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        ...extraHeaders,
      },
      timeout: parseInt(process.env.API_TIMEOUT || "30000"),
    });

    const methods = ["get", "post", "put", "patch", "delete"];

    methods.forEach((method) => {
      const originalMethod = context[method].bind(context);

      context[method] = async (url, options = {}) => {
        options.method = method.toUpperCase();
        options.url = url;

        const config = await this.requestInterceptor.handleRequest(options);

        return this.retryRequest(() => originalMethod(config.url, config), options);
      };
    });

    return context;
  }

  async retryRequest(requestFn, options, maxRetries = 3, delay = 1000) {
    let lastError;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        const response = await requestFn(options);
        let responseData;

        try {
          responseData = await response.json();
        } catch (jsonError) {
          // JSON parse failed — fallback to raw text
          responseData = await response.text();
          console.warn(`Warning: Failed to parse JSON response on attempt ${attempt}. Response text:\n`, responseData);
          console.warn("Additional error:", jsonError);
        }

        console.log(`Attempt ${attempt} response status:`, response.status());

        if ([500, 502, 503, 504].includes(response.status())) {
          if (responseData && typeof responseData === "object" && responseData.message) {
            console.error(`Server error message on attempt ${attempt}:`, responseData.message);
            throw new Error(`Server error ${response.status()}: ${responseData.message}`);
          } else {
            console.error(`Server response data on attempt ${attempt}:`, responseData);
            throw new Error(`Server error ${response.status()}`);
          }
        }

        // If success, return response data and status
        return {
          status: response.status(),
          data: responseData,
        };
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
