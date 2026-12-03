import type { OpenAPIV3 } from "openapi-types";

export const downloadEntryDocumentation: OpenAPIV3.OperationObject = {
  summary: "Download an entry file",
  tags: ["Entries"],
  security: [{ bearerAuth: [] }],
  requestBody: {
    required: true,
    content: {
      "application/json": {
        schema: {
          type: "object",
          required: ["operationType", "entry_id"],
          properties: {
            operationType: { type: "string", enum: ["READ"] },
            entry_id: { type: "string", format: "uuid" },
          },
        },
      },
    },
  },
  responses: {
    200: { description: "The file is returned as base64 data with metadata." },
    401: { description: "Authentication is required." },
    403: { description: "The secret entry is not visible to this account." },
    404: {
      description: "The entry, submission, or stored file was not found.",
    },
  },
};
