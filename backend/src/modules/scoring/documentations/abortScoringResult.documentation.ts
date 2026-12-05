import type { OpenAPIV3 } from "openapi-types";
export const abortScoringResultDocumentation: OpenAPIV3.OperationObject = {
  summary: "Abort scoring job",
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
            operationType: { type: "string", enum: ["UPDATE"] },
            scoring_method_id: { type: "string" },
            submission_id: { type: "string" },
          },
        },
      },
    },
  },
  responses: {
    200: { description: "Job aborted." },
    404: { description: "Result not found." },
    409: { description: "Result is not loading." },
  },
};
