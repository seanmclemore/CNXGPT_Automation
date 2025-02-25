export const assistantSchema = {
  type: "array",
  items: {
    type: "object",
    required: ["id", "name", "model", "metadata"],
    properties: {
      id: { type: "string" },
      name: { type: "string" },
      model: { type: "string" },
      metadata: {
        type: "object",
        required: ["category"],
        properties: {
          category: { type: "string" },
        },
      },
    },
  },
};
