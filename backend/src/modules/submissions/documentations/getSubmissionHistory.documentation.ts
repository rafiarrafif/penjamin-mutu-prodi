import type { OpenAPIV3 } from "openapi-types";

export const getSubmissionHistoryDocumentation: OpenAPIV3.OperationObject = {
  summary: "Get submission version history",
  tags: ["Submissions"],
  security: [{ bearerAuth: [] }],
  requestBody: {
    required: true,
    content: {
      "application/json": {
        schema: {
          type: "object",
          required: ["operationType", "data_requirement_id", "period_id"],
          properties: {
            operationType: { type: "string", enum: ["READ"] },
            data_requirement_id: { type: "string", format: "uuid" },
            period_id: { type: "string", format: "uuid" },
          },
        },
      },
    },
  },
  responses: {
    200: { description: "Visible versions ordered newest first." },
    401: { description: "Authentication is required." },
  },
};
