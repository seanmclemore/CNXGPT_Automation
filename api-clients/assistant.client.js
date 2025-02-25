import { BaseApiClient } from "./base.client";
import { Endpoints } from "./endpoints";
import { assistantSchema } from "../schemas/assistant.schema";

export class AssistantsClient extends BaseApiClient {
  constructor(context) {
    super();
    this.context = context;
  }

  async makeRequest(method, url, data = null, options = {}) {
    try {
      const config = {
        ...options,
        method: method.toUpperCase(),
        url,
      };

      if (data) {
        config.data = JSON.stringify(data);
      }

      const response = await this.context[method.toLowerCase()](url, config);

      return {
        status: response.status(),
        data: await response.json(),
      };
    } catch (error) {
      console.error(`Error making ${method} request to ${url}:`, error);
      throw error;
    }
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
        owners: [null],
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

  async getAssistant(id) {
    return this.makeRequest("get", Endpoints.assistants.getById(id));
  }

  async listAssistants(params = { order: "desc", limit: 100 }) {
    const queryParams = new URLSearchParams({
      ...params,
      endpoint: "assistants",
    }).toString();

    const response = await this.makeRequest("get", `${Endpoints.assistants.list}?${queryParams}`);

    // Optional: Validate response against schema
    this.validateAssistantsSchema(response.data.data);

    return response;
  }

  async updateAssistant(id, data) {
    return this.makeRequest("patch", Endpoints.assistants.update(id), data);
  }

  async deleteAssistant(id) {
    return this.makeRequest("delete", Endpoints.assistants.delete(id));
  }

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
}
