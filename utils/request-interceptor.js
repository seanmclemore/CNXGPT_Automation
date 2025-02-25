/**
 * @typedef {Object} RequestConfig
 * @property {string} url - The request URL
 * @property {string} [method] - The HTTP method
 * @property {Object} [headers] - Request headers
 * @property {any} [data] - Request payload
 */

export class RequestInterceptor {
  constructor() {
    this.interceptors = new Map();
  }

  /**
   * Add a new interceptor
   * @param {function(RequestConfig): Promise<RequestConfig>} interceptor
   * @param {string} [id] - Optional identifier for the interceptor
   * @returns {RequestInterceptor}
   */
  use(interceptor, id = Symbol()) {
    this.interceptors.set(id, interceptor);
    return this;
  }

  /**
   * Remove an interceptor by ID
   * @param {string} id - Interceptor identifier
   * @returns {boolean} - True if interceptor was removed
   */
  remove(id) {
    return this.interceptors.delete(id);
  }

  /**
   * Process the request through all interceptors
   * @param {RequestConfig} config
   * @returns {Promise<RequestConfig>}
   */
  async handleRequest(config) {
    const requiredFields = ["url", "method"];

    // Initial validation
    if (!config) {
      throw new Error("[RequestInterceptor] Config object is required");
    }

    const missingField = requiredFields.find((field) => !config[field]);
    if (missingField) {
      throw new Error(`[RequestInterceptor] ${missingField} is required in config`);
    }

    let currentConfig = { ...config };
    try {
      for (const interceptor of this.interceptors.values()) {
        currentConfig = await interceptor(currentConfig);

        // Validate intercepted config
        const missingAfterIntercept = requiredFields.find((field) => !currentConfig?.[field]);
        if (missingAfterIntercept) {
          throw new Error(`[RequestInterceptor] Interceptor removed required ${missingAfterIntercept} from config`);
        }
      }
      return currentConfig;
    } catch (error) {
      console.error("[RequestInterceptor] Error in interceptor chain:", error);
      throw error;
    }
  }
}

/**
 * Creates a logging interceptor with customizable options
 * @param {Object} options
 * @param {boolean} [options.logHeaders=true] - Whether to log headers
 * @param {boolean} [options.logData=true] - Whether to log request data
 * @param {boolean} [options.logTiming=true] - Whether to log request timing
 * @returns {function(RequestConfig): Promise<RequestConfig>}
 */
export const createLoggingInterceptor = ({ logHeaders = true, logData = true, logTiming = true } = {}) => {
  return async (config) => {
    const startTime = logTiming ? performance.now() : 0;

    console.log(`[Request] ${config.method?.toUpperCase() ?? "GET"} ${config.url}`);

    if (logHeaders && config.headers) {
      console.log("[Headers]", config.headers);
    }

    if (logData && config.data) {
      console.log("[Data]", config.data);
    }

    if (logTiming) {
      const duration = performance.now() - startTime;
      console.log(`[Timing] Interceptor processing: ${duration.toFixed(2)}ms`);
    }

    return config;
  };
};
