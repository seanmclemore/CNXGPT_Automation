import { BaseApiClient } from "../base.client";
import { Endpoints } from "./endpoints";
import { assistantSchema, assistantToolsSchema, assistantSharingSchema } from "../../schemas/assistant.schema";
export class AssistantsClient extends BaseApiClient {
  constructor(context) {
    super();
    this.context = context;
  }
  async createAssistant({
    name,
    description,
    instructions,
    model,
    tools = ["searchonline", { type: "code_interpreter" }, { type: "file_search" }],
    metadata = {
      category: "CX",
      management: {
        sharedWith: "Private",
        owners: [],
        teams: [],
      },
    },
  }) {
    const payload = {
      name,
      description,
      instructions,
      model,
      tools,
      endpoint: "assistants",
      metadata,
    };

    return this.makeRequest("post", Endpoints.assistants.create, payload);
  }

  async chatWithAssistant({
    text,
    sender = "User",
    parentMessageId = "00000000-0000-0000-0000-000000000000",
    model = "gpt-4o",
    assistant_id,
  }) {
    const payload = {
      text,
      sender,
      isCreatedByUser: true,
      parentMessageId,
      messageId: crypto.randomUUID(), // Generates a unique message ID
      error: false,
      model,
      assistant_id,
      endpoint: "assistants",
      isContinued: false,
    };

    return this.makeRequest("post", Endpoints.assistants.chat, payload);
  }

  // Get a specific assistant by ID
  async getAssistant(id) {
    const queryParams = new URLSearchParams({
      endpoint: "assistants",
    }).toString();
    return this.makeRequest("get", `${Endpoints.assistants.getById(id)}?${queryParams}`);
  }

  // List assistants with query parameters (order, limit, etc.)
  async listAssistants(params = { order: "desc", limit: 100 }) {
    const queryParams = new URLSearchParams({
      ...params,
      endpoint: "assistants",
    }).toString();

    const response = await this.makeRequest("get", `${Endpoints.assistants.list}?${queryParams}`);

    // Optional: Validate response against schema
    //this.validateAssistantsSchema(response.data.data);

    return response;
  }

  // Update an existing assistant by ID
  async updateAssistant(id, data) {
    return this.makeRequest("patch", Endpoints.assistants.update(id), data);
  }

  // Delete an assistant by ID
  async deleteAssistant(id) {
    const queryParams = new URLSearchParams({
      endpoint: "assistants",
    }).toString();
    return this.makeRequest("delete", `${Endpoints.assistants.delete(id)}?${queryParams}`);
  }

  /**
   * Deletes an assistant by name. Lists all assistants, finds the match, and
   * deletes it. No-ops silently when the assistant is not found.
   *
   * Works with both the api.fixture `apiContext` and a raw `page.request`
   * context, so UI tests can reuse this without switching fixtures.
   *
   * @param {string} name - The assistant name to search for and delete.
   * @returns {Promise<boolean>} true if deleted, false if not found.
   */
  async deleteAssistantByName(name) {
    const response = await this.listAssistants();
    const assistants = response?.data?.data || response?.data || [];
    const match = assistants.find((a) => a.name === name);
    if (!match) {
      console.log(`deleteAssistantByName: assistant "${name}" not found — skipping`);
      return false;
    }
    await this.deleteAssistant(match.id);
    console.log(`deleteAssistantByName: deleted assistant "${name}" (${match.id})`);
    return true;
  }

  // Upload an avatar for an assistant
  async uploadAvatar(assistantId, file, metadata) {
    const formData = new FormData();
    formData.append("file", file);
    if (metadata) {
      formData.append("metadata", JSON.stringify(metadata));
    }

    return this.makeRequest("post", Endpoints.assistants.uploadAvatar(assistantId), formData);
  }

  /**
   * Validates the assistant data against the defined schema
   * @param {Array|Object} data - The assistant data to validate
   * @throws {Error} If the data does not match the schema
   */
  validateAssistantsSchema(data) {
    this.validateSchema(data, assistantSchema);
  }

  validateAssistantsToolsSchema(data) {
    console.log("Validating assistant tools schema");
    this.validateSchema(data, assistantToolsSchema);
    console.log("Finished validating assistant tools schema");
  }

  validateAssistantFetchSchema(data) {
    console.log("Validating assistant fetch schema");
    this.validateSchema(data, assistantSharingSchema);
    console.log("Finished validating assistant  schema");
  }
  /**
   * Fetches available actions for the assistant
   *
   * @author Sean McLemore
   * @param {Object} [params={}] - The query parameters to include in the request.
   * @returns {Promise<Object>} The response data from the API.
   */
  async getAssistantActions(params = {}) {
    const endpoint = Endpoints.assistants.action; // Store the endpoint
    console.log(`Calling endpoint: ${endpoint}`); // Print the endpoint

    const queryParams = new URLSearchParams(params).toString();
    console.log(`Resolved Endpoint: ${Endpoints.assistants.action}`);
    return this.makeRequest("get", `${Endpoints.assistants.action}?${queryParams}`);
  }

  /**
   * Fetches available tools for Assistants API.
   *
   * @author Sean McLemore
   * @param {Object} [params={}] - The query parameters to include in the request.
   * @returns {Promise<Object>} The response data from the API.
   */
  async getAssistantTools(params = {}) {
    const endpoint = Endpoints.assistants.tools; // Store the endpoint
    console.log(`Calling endpoint: ${endpoint}`); // Print the endpoint

    const queryParams = new URLSearchParams(params).toString();
    console.log(`Resolved Endpoint: ${Endpoints.assistants.tools}`);
    return this.makeRequest("get", `${Endpoints.assistants.tools}?${queryParams}`);
  }

  async getNonRejectedTeamsForAssistant(id) {
    return this.makeRequest("get", Endpoints.assistants.getNonRejectedTeamsForAssistantById(id));
  }
}
