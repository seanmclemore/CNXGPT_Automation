import { makeGetRequest } from "../config/basetest.js";
import { getTestOptions } from "../config/load-test-scenarios.js";

export const options = getTestOptions();

let conversationId;

export function setup() {
  // Runs once in init context, but setup() is special and allows http requests without group()
  const response = makeGetRequest("/api/convos");
  const responseBody = JSON.parse(response.body);
  conversationId = responseBody.conversations[0].conversationId;
  return { conversationId };
}

export default function (data) {
  // data contains what setup returned
  const id = data.conversationId;
  makeGetRequest(`/api/messages/${id}?pageNumber=1`);
}
