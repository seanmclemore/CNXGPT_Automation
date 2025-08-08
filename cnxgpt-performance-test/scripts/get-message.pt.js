import { makeGetRequest } from "../config/basetest.js";
import { getTestOptions } from "../config/load-test-scenarios.js";

export const options = getTestOptions();

export function setup() {
  // Runs once in init context, setup can perform HTTP requests
  const response = makeGetRequest("/api/convos");
  const responseBody = JSON.parse(response.body);
  const conversationId = responseBody.conversations[0].conversationId;
  return { conversationId };
}

export default function (data) {
  const id = data.conversationId;
  makeGetRequest(`/api/messages/${id}?pageNumber=1`);
}
