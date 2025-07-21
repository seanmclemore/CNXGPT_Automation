import { makeGetRequest } from "../config/basetest.js";
import { getTestOptions } from "../config/load-test-scenarios.js";

export const options = getTestOptions();

export default function () {
  makeGetRequest("/api/assistants/v2?order=desc&limit=100&endpoint=assistants");
}
