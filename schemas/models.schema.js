export const modelsSchema = {
  type: "object",
  required: ["assistants", "azureAssistants", "openAI", "gptPlugins"],
  properties: {
    assistants: {
      type: "array",
      items: { type: "string" },
    },
    azureAssistants: {
      type: "array",
      items: { type: "string" },
    },
    openAI: {
      type: "array",
      items: { type: "string" },
    },
    gptPlugins: {
      type: "array",
      items: { type: "string" },
    },
  },
};
