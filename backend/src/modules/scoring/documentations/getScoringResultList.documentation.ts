import type { OpenAPIV3 } from "openapi-types";
export const getScoringResultListDocumentation: OpenAPIV3.OperationObject = {
  summary: "List scoring results",
  tags: ["Scoring"],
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
            submission_id: { type: "string" },
            scoring_method_id: { type: "string" },
            data_requirement_id: { type: "string" },
            status: { type: "string", enum: ["loading", "finished", "failed"] },
          },
        },
      },
    },
  },
  responses: { 200: { description: "Results retrieved." } },
};
