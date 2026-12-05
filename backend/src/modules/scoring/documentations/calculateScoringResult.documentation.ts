import type { OpenAPIV3 } from "openapi-types";
export const calculateScoringResultDocumentation: OpenAPIV3.OperationObject = {
  summary: "Calculate scoring result",
  tags: ["Scoring"],
  security: [{ bearerAuth: [] }],
  requestBody: {
    required: true,
    content: {
      "application/json": {
        schema: {
          type: "object",
          required: ["operationType", "scoring_method_id", "submission_id"],
          properties: {
            operationType: { type: "string", enum: ["CREATE"] },
            scoring_method_id: { type: "string" },
            submission_id: { type: "string" },
          },
        },
      },
    },
  },
  responses: {
    202: { description: "Scoring job started." },
    404: { description: "Method or submission not found." },
    409: { description: "Invalid state or running job." },
  },
};
