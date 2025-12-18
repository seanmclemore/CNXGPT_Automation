import { BaseApiClient } from "../base.client";
import { Endpoints } from "./endpoints";
import { userSchema } from "../../schemas/user.schema";
export class UserClient extends BaseApiClient {
  constructor(context) {
    super();
    this.context = context;
  }

  async getUserInfo() {
    console.log("endpoint:" + Endpoints.user.getUser);
    return this.makeRequest("get", Endpoints.user.getUser);
  }

  /**
   * Validates the user data against the defined schema
   * @param {Array|Object} data - The assistant data to validate
   * @throws {Error} If the data does not match the schema
   */
  validateUserSchema(data) {
    this.validateSchema(data, userSchema);
  }

  /**
   * Pins an assistant for the user.
   *
   * Sends a PATCH request to the `/api/user/pinAssistant` endpoint with the provided assistant ID
   * and sets the `pin` flag to `true`.
   *
   * @param {string} assistantId - The unique identifier of the assistant to pin.
   * @returns {Promise<Object>} The response object from the API request.
   * @author Sean McLemore
   */
  async pinAssistant(assistantId) {
    return this.makeRequest("patch", Endpoints.user.pinAssistant, {
      assistantId,
      pin: true,
    });
  }

  /**
   * Unpins an assistant for the user.
   *
   * Sends a PATCH request to the `/api/user/pinAssistant` endpoint with the provided assistant ID
   * and sets the `pin` flag to `false`.
   *
   * @param {string} assistantId - The unique identifier of the assistant to pin.
   * @returns {Promise<Object>} The response object from the API request.
   * @author Sean McLemore
   */
  async unpinAssistant(assistantId) {
    return this.makeRequest("patch", Endpoints.user.pinAssistant, {
      assistantId,
      pin: false,
    });
  }
}
