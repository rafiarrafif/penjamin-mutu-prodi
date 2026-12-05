import type { OpenAPIV3 } from "openapi-types";
export const getScoringResultDetailDocumentation: OpenAPIV3.OperationObject = {
  summary: "Get scoring result",
  tags: ["Scoring"],
  security: [{ bearerAuth: [] }],
  requestBody: {
    required: true,
    content: {
      "application/json": {
        schema: {
          type: "object",
          required: ["operationType", "submission_id", "scoring_method_id"],
          properties: {
            operationType: { type: "string", enum: ["READ"] },
            submission_id: { type: "string" },
            scoring_method_id: { type: "string" },
          },
        },
      },
    },
  },
  responses: {
    200: { description: "Result retrieved." },
    403: { description: "Secret submission not visible." },
    404: { description: "Result not found." },
  },
};
