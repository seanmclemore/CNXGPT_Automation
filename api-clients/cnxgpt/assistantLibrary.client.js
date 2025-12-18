import { BaseApiClient } from "../base.client";
import { Endpoints } from "./endpoints";
export class AssistantLibraryClient extends BaseApiClient {
  constructor(context) {
    super();
    this.context = context;
  }

  /**
   * Retrieves the assistant library information for the current user.
   *
   * Sends a GET request to the `/api/user` endpoint to fetch user-related data,
   * which may include pinned assistants or other assistant library metadata.
   *
   * @returns {Promise<Object>} The response object containing the user's assistant library info.
   * @author Sean McLemore
   */
  async getAssistantLibraryInfo() {
    return this.makeRequest("get", Endpoints.user.getUser);
  }
}
