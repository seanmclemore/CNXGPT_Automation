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

export const assistantToolsSchema = {
  type: "array",
  items: {
    type: "object",
    required: ["name", "pluginKey", "description", "icon", "authConfig"],
    properties: {
      name: { type: "string" },
      pluginKey: { type: "string" },
      description: { type: "string" },
      icon: { type: "string" },
      isAuthRequired: { type: "string" },
      authConfig: {
        type: "array",
        items: {
          type: "object",
          required: ["authField", "label", "description"],
          properties: {
            authField: { type: "string" },
            label: { type: "string" },
            description: { type: "string" },
          },
        },
      },
      authenticated: { type: "boolean" },
    },
  },
};

export const assistantSharingSchema = {
  type: "object",
  required: ["sharedWith", "teams"],
  properties: {
    sharedWith: { type: "string" },
    teams: {
      type: "array",
      items: { type: "object" },
      minItems: 0,
    },
  },
};
