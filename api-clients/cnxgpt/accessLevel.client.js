import { BaseApiClient } from "../base.client";
import { Endpoints } from "./endpoints";
export class AccessLevelClient extends BaseApiClient {
  constructor(context) {
    super();
    this.context = context;
  }
  // Get all Access levels
  async getUserAccessLevel(id) {
    return this.makeRequest("get", Endpoints.useraccess.getById(id));
  }
}
