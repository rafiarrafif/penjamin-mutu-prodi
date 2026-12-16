import type { OpenAPIV3 } from "openapi-types";

export const restoreAccountDocumentation: OpenAPIV3.OperationObject = {
  summary: "Restore a soft-deleted account",
  description:
    "Sets the account deleted_at value to null and returns the restored account.",
  tags: ["Accounts"],
  security: [{ bearerAuth: [] }],
  parameters: [
    {
      name: "id",
      in: "query",
      required: true,
      schema: { type: "string", format: "uuid" },
      description: "ID of the soft-deleted account to restore.",
    },
  ],
  requestBody: {
    required: true,
    content: {
      "application/json": {
        schema: {
          type: "object",
          required: ["operationType"],
          properties: {
            operationType: { type: "string", enum: ["UPDATE"] },
          },
        },
      },
    },
  },
  responses: {
    200: { description: "The account was restored successfully." },
    400: { description: "The query parameter or request body is invalid." },
    401: { description: "A valid signed JWT and active session are required." },
    403: { description: "Only a director may restore accounts." },
    404: { description: "No soft-deleted account matches the supplied ID." },
    500: { description: "An unexpected server error occurred." },
  },
};
