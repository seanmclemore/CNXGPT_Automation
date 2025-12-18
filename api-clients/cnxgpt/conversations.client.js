import { BaseApiClient } from "../base.client";
import { Endpoints } from "./endpoints";
import { conversationByIdSchema, conversationSchema } from "../../schemas/conversations.schema";
export class ConversationsClient extends BaseApiClient {
  constructor(context) {
    super();
    this.context = context;
  }

  async generateConversationTitle(conversationId) {
    const payload = { conversationId };
    return this.makeRequest("post", Endpoints.conversations.genTitle, payload);
  }

  // Get all conversations
  async getConversations() {
    return this.makeRequest("get", Endpoints.conversations.list);
  }

  // Get conversation by id
  async getConversationById(id) {
    return this.makeRequest("get", Endpoints.conversations.getById(id));
  }

  // Get any conversation by id
  async deleteConversationById(conversationId) {
    const payload = {
      arg: {
        conversationId: conversationId,
        source: "button",
      },
    };
    return this.makeRequest("post", Endpoints.conversations.delete, payload);
  }
  /**
   * Validates the conversations data against the defined schema
   * @param {Array|Object} data - The assistant data to validate
   * @throws {Error} If the data does not match the schema
   */
  validateConversationsSchema(data) {
    console.log("Validating conversations schema");
    this.validateSchema(data, conversationSchema);
    console.log("Finished validating conversations schema");
  }

  validateConversationByIdSchema(data) {
    console.log("Validating conversation by id schema");
    this.validateSchema(data, conversationByIdSchema);
    console.log("Finished validating conversation by id schema");
  }
}
