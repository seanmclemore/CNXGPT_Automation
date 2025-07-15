import { BaseApiClient } from "./base.client";
import { Endpoints } from "./endpoints";
export class EndpointsClient extends BaseApiClient {
  constructor(context) {
    super();
    this.context = context;
  }
  async getEndpoints() {
    return this.makeRequest("get", Endpoints.endpoints.list);
  }
}
