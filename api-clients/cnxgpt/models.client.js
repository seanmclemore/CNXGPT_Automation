import { BaseApiClient } from "../base.client";
import { Endpoints } from "./endpoints";
import { modelsSchema } from "../../schemas/models.schema";
export class ModelsClient extends BaseApiClient {
  constructor(context) {
    super();
    this.context = context;
  }
  // Get all Models
  async getModels() {
    return this.makeRequest("get", Endpoints.models.list);
  }
  /**
   * Validates the user data against the defined schema
   * @param {Array|Object} data - The assistant data to validate
   * @throws {Error} If the data does not match the schema
   */
  validateModelsSchema(data) {
    this.validateSchema(data, modelsSchema);
  }
}
