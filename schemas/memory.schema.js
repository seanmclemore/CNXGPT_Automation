export const memorySchema = {
  type: "object",
  required: ["memoryId", "fact", "category"],
  properties: {
    memoryId: { type: "string" },
    userId: { type: "string" },
    orgId: { type: "string" },
    fact: { type: "string" },
    category: {
      type: "string",
      enum: ["preference", "identity", "context", "project"],
    },
    createdAt: { type: "string" },
    updatedAt: { type: "string" },
  },
};
