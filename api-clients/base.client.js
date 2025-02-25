import { request } from "@playwright/test";
import { RequestInterceptor, createLoggingInterceptor } from "../utils/request-interceptor";
import { ResponseTransformer, jsonTransformer } from "../utils/response-transformer";
import Ajv from "ajv";

export class BaseApiClient {
  constructor() {
    this.baseURL = process.env.API_BASE_URL || "https://business.qa.homunculicious.com";
    this.defaultHeaders = {
      accept: "application/json, text/plain, */*",
      "accept-language": "en-US,en;q=0.9",
      "cache-control": "no-cache",
      "content-type": "application/json",
      pragma: "no-cache",
      priority: "u=1, i",
      "sec-fetch-dest": "empty",
      "sec-fetch-mode": "cors",
      "sec-fetch-site": "same-origin",
    };

    this.requestInterceptor = new RequestInterceptor();
    this.responseTransformer = new ResponseTransformer();
    this.ajv = new Ajv({ allErrors: true });

    // Add default interceptors and transformers
    this.requestInterceptor.use(createLoggingInterceptor());
    this.responseTransformer.use(jsonTransformer);
  }

  async createContext(storageState) {
    const context = await request.newContext({
      baseURL: this.baseURL,
      extraHTTPHeaders: this.defaultHeaders,
      storageState,
      timeout: parseInt(process.env.API_TIMEOUT || "30000"),
    });

    // Define all HTTP methods to override
    const methods = ["get", "post", "put", "patch", "delete"];

    // Dynamically override each method
    methods.forEach((method) => {
      const originalMethod = context[method].bind(context);

      context[method] = async (url, options = {}) => {
        const config = await this.requestInterceptor.handleRequest({
          method: method.toUpperCase(),
          url,
          ...options,
        });

        return this.retryRequest(() => originalMethod(config.url, config));
      };
    });

    return context;
  }

  async retryRequest(requestFn, maxRetries = 3, delay = 1000) {
    let lastError;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        const response = await requestFn();

        // Check for server error status codes (5xx)
        if ([500, 502, 503, 504].includes(response.status())) {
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
}
