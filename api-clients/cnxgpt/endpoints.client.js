import { BaseApiClient } from "../base.client";
import { Endpoints } from "./endpoints";
import { EndpointsSchema } from "../../schemas/endpoints.schema";
export class EndpointsClient extends BaseApiClient {
  constructor(context) {
    super();
    this.context = context;
  }
  // Get all Endpoints
  async getEndpoints() {
    return this.makeRequest("get", Endpoints.endpoints.list);
  }
  /**
   * Validates the user data against the defined schema
   * @param {Array|Object} data - The assistant data to validate
   * @throws {Error} If the data does not match the schema
   */
  validateEndpointsSchema(data) {
    this.validateSchema(data, EndpointsSchema);
  }
}
