// @author Sean McLemore

export const fileObjectSchema = {
  type: "object",
  required: [
    "_id",
    "file_id",
    "orgId",
    "updatedAt",
    "source",
    "type",
    "context",
    "filename",
    "bytes",
    "user",
    "__v",
    "createdAt",
    "object",
    "usage",
  ],
  properties: {
    _id: { type: "string" },
    file_id: { type: "string" },
    orgId: { type: "string" },
    updatedAt: { type: "string" },
    source: { type: "string" },
    type: { type: "string" },
    model: { type: "string" }, // optional in your sample
    context: { type: "string" },
    filename: { type: "string" },
    filepath: { type: "string" },
    bytes: { type: "number" },
    assistant_id: { type: "string" }, // optional in some cases
    user: { type: "string" },
    __v: { type: "number" },
    createdAt: { type: "string" },
    object: { type: "string", enum: ["file"] },
    usage: { type: "number" },
    width: { type: "number" }, // optional
    height: { type: "number" }, // optional
    temp_file_id: { type: "string" }, // optional
  },
  additionalProperties: true,
};

export const fileListSchema = {
  type: "array",
  items: fileObjectSchema,
};
