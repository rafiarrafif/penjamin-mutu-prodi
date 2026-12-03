import type { OpenAPIV3 } from "openapi-types";

export const setEntrySecretDocumentation: OpenAPIV3.OperationObject = {
  summary: "Set entry secret visibility",
  tags: ["Entries"],
  security: [{ bearerAuth: [] }],
  requestBody: {
    required: true,
    content: {
      "application/json": {
        schema: {
          type: "object",
          required: ["operationType", "entry_id", "is_secret"],
          properties: {
            operationType: { type: "string", enum: ["UPDATE"] },
            entry_id: { type: "string", format: "uuid" },
            is_secret: { type: "boolean" },
          },
        },
      },
    },
  },
  responses: {
    200: { description: "Entry secret visibility updated." },
    401: { description: "Authentication is required." },
    403: { description: "Only an admin or director may change visibility." },
    404: { description: "Entry or submission not found." },
    409: { description: "The entry already has that visibility value." },
  },
};
