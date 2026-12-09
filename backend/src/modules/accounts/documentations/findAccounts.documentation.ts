import type { OpenAPIV3 } from "openapi-types";

export const findAccountsDocumentation: OpenAPIV3.OperationObject = {
  summary: "Search accounts",
  description:
    "Search active accounts by email address, full name, or NIP with page-based pagination. An empty search string returns all active accounts.",
  tags: ["Accounts"],
  security: [{ bearerAuth: [] }],
  requestBody: {
    required: true,
    content: {
      "application/json": {
        schema: {
          type: "object",
          required: ["operationType", "search"],
          properties: {
            operationType: { type: "string", enum: ["READ"] },
            search: { type: "string", maxLength: 255 },
            page: { type: "string", maxLength: 255, default: "1" },
            limit: { type: "integer", minimum: 1, default: 50 },
          },
        },
      },
    },
  },
  responses: {
    200: { description: "Matching active accounts retrieved." },
    400: { description: "Search or pagination input is invalid." },
    401: { description: "Authentication is required." },
  },
};
