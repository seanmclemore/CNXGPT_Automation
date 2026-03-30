import { BaseApiClient } from "../base.client";
import { Endpoints } from "./endpoints";
export class AccessLevelClient extends BaseApiClient {
  constructor(context) {
    super();
    this.context = context;
  }
  // Get access level for the authenticated user
  async getUserAccessLevel() {
    return this.makeRequest("get", Endpoints.useraccess.list);
  }
}
