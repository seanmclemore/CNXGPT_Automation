import { makeGetRequest } from "../config/basetest.js";
import { getTestOptions } from "../config/load-test-scenarios.js";
import { setup as commonSetup } from "../config/setup.js";

export { commonSetup as setup };

export const options = getTestOptions();

export default function () {
  makeGetRequest("/api/assistants/v2?order=desc&limit=100&endpoint=assistants");
}
