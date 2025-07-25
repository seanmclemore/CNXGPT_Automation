export const EndpointsSchema = {
  type: "object",
  required: ["assistants"],
  properties: {
    assistants: {
      type: "object",
      required: ["retrievalModels", "capabilities", "version", "order"],
      properties: {
        retrievalModels: {
          type: "array",
          items: { type: "string" },
        },
        capabilities: {
          type: "array",
          items: { type: "string" },
        },
        version: { type: "integer" },
        order: { type: "integer" },
      },
      additionalProperties: false,
    },
  },
  additionalProperties: false,
};
