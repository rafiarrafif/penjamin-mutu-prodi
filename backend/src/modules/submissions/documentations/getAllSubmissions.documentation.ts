import type { OpenAPIV3 } from "openapi-types";

export const getAllSubmissionsDocumentation: OpenAPIV3.OperationObject = {
  summary: "List latest submissions",
  tags: ["Submissions"],
  security: [{ bearerAuth: [] }],
  requestBody: {
    required: true,
    content: {
      "application/json": {
        schema: {
          type: "object",
          required: ["operationType"],
          properties: {
            operationType: { type: "string", enum: ["READ"] },
            data_requirement_id: { type: "string", format: "uuid" },
            period_id: { type: "string", format: "uuid" },
            status: {
              type: "string",
              enum: ["hold", "accept", "reject", "revision"],
            },
          },
        },
      },
    },
  },
  responses: {
    200: { description: "Latest matching visible submissions." },
    401: { description: "Authentication is required." },
  },
};
