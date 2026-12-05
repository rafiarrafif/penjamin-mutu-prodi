import type { OpenAPIV3 } from "openapi-types";
export const getScoringMethodDetailDocumentation: OpenAPIV3.OperationObject = {
  summary: "Get scoring method",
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
            operationType: { type: "string", enum: ["READ"] },
            scoring_method_id: { type: "string" },
          },
        },
      },
    },
  },
  responses: {
    200: { description: "Method retrieved." },
    404: { description: "Method not found." },
  },
};
