import type { OpenAPIV3 } from "openapi-types";
export const editScoringMethodDocumentation: OpenAPIV3.OperationObject = {
  summary: "Edit scoring method",
  tags: ["Scoring"],
  security: [{ bearerAuth: [] }],
  requestBody: {
    required: true,
    content: {
      "application/json": {
        schema: {
          type: "object",
          required: ["operationType", "scoring_method_id"],
          properties: {
            operationType: { type: "string", enum: ["UPDATE"] },
            scoring_method_id: { type: "string" },
            name: { type: "string", maxLength: 255 },
            formula: { type: "string", maxLength: 2000 },
            success_rate: { type: "number", nullable: true },
            description: { type: "string", nullable: true, maxLength: 255 },
          },
        },
      },
    },
  },
  responses: {
    200: { description: "Method updated." },
    400: { description: "Formula or validation error." },
    403: { description: "Forbidden lecturer." },
    404: { description: "Method not found." },
    409: { description: "Loading job or missing template." },
  },
};
