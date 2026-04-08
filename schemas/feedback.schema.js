export const feedbackSchema = {
  type: "object",
  required: ["feedbackId", "messageId", "rating", "createdAt"],
  properties: {
    feedbackId: { type: "string" },
    messageId: { type: "string" },
    rating: { type: "string", enum: ["good", "bad"] },
    feedbackText: { type: "string" },
    categories: { type: "array", items: { type: "string" } },
    createdAt: { type: "string", format: "date-time" },
  },
};
