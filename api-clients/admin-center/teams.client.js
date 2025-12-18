import { BaseApiClient } from "../base.client";
import { EndpointsAdmin } from "./endpoints.admin";
import { teamsSchema } from "../../schemas/admin-center/teams.schema";

export class TeamsClient extends BaseApiClient {
  constructor(context) {
    super();
    this.context = context;
  }

  async getTeams(params) {
    return this.makeRequest("post", EndpointsAdmin.teams.list, params);
  }

  async getTeamsUsingGet(params) {
    return this.makeRequest("get", EndpointsAdmin.teams.list, params);
  }

  validateTeamsSchema(data) {
    this.validateSchema(data, teamsSchema);
  }
}
