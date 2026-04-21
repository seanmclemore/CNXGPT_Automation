import { BaseApiClient } from "../base.client";
import { Endpoints } from "./endpoints";
import { memorySchema } from "../../schemas/memory.schema";

export class MemoryClient extends BaseApiClient {
  constructor(context) {
    super();
    this.context = context;
  }

  /**
   * Lists all memory facts for the authenticated user.
   * @param {object} [options] - Optional request options (e.g. { timeout: 8000 })
   * @returns {Promise<{status: number, data: any}>}
   */
  async listMemories(options = {}) {
    return this.makeRequest("get", Endpoints.memory.list, null, options);
  }

  /**
   * Creates a new memory fact.
   * @param {{ fact: string, category: string }} payload - The memory fact data
   * @returns {Promise<{status: number, data: any}>}
   */
  async createMemory({ fact, category }) {
    return this.makeRequest("post", Endpoints.memory.create, { fact, category });
  }

  /**
   * Updates an existing memory fact by memoryId.
   * @param {string} memoryId - The ID of the memory to update
   * @param {object} data - Fields to update (fact, category)
   * @returns {Promise<{status: number, data: any}>}
   */
  async updateMemory(memoryId, data) {
    return this.makeRequest("patch", Endpoints.memory.update(memoryId), data);
  }

  /**
   * Deletes a memory fact by memoryId.
   * @param {string} memoryId - The ID of the memory to delete
   * @returns {Promise<{status: number, data: any}>}
   */
  async deleteMemory(memoryId) {
    return this.makeRequest("delete", Endpoints.memory.delete(memoryId));
  }

  /**
   * Validates a memory object against the memory JSON schema.
   * @param {object} data - The memory data to validate
   */
  validateMemorySchema(data) {
    this.validateSchema(data, memorySchema);
  }
}
