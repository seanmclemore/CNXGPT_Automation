import { BaseApiClient } from "../base.client";
import { Endpoints } from "./endpoints";
import { ConfigSchema } from "../../schemas/config.schema";

/**
 * Client for the /api/config startup-config endpoint.
 *
 * Used by IXHS-9023 to verify the API surface that feeds the Help modal's
 * version / build date / commit SHA rows (IXHS-9021).
 */
export class ConfigClient extends BaseApiClient {
  constructor(context) {
    super();
    this.context = context;
  }

  /**
   * GET /api/config — returns the client startup config, including build metadata.
   * @returns {Promise<{status: number, data: any}>}
   */
  async getConfig() {
    return this.makeRequest("get", Endpoints.config.get);
  }

  /**
   * Validates the response matches the ConfigSchema (has version, gitSha, buildDate).
   * @param {object} data
   */
  validateConfigSchema(data) {
    this.validateSchema(data, ConfigSchema);
  }
}
