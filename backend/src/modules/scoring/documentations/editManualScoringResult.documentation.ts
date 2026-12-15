import type { OpenAPIV3 } from "openapi-types";

export const editManualScoringResultDocumentation: OpenAPIV3.OperationObject = {
  summary: "Edit manual scoring result",
  tags: ["Scoring"],
  security: [{ bearerAuth: [] }],
  requestBody: {
    required: true,
    content: {
      "application/json": {
        schema: {
          type: "object",
          required: [
            "operationType",
            "data_submission_id",
            "scoring_method_id",
            "period_id",
            "result",
          ],
          properties: {
            operationType: { type: "string", enum: ["UPDATE"] },
            data_submission_id: { type: "string", format: "uuid" },
            scoring_method_id: { type: "string", format: "uuid" },
            period_id: { type: "string", format: "uuid" },
            result: {
              type: "string",
              minLength: 1,
              maxLength: 255,
              description: "The updated result of the manual scoring.",
            },
          },
        },
      },
    },
  },
  responses: {
    200: { description: "Manual scoring result updated." },
    400: { description: "The request body is invalid." },
    401: { description: "A valid signed JWT and active session are required." },
    403: { description: "The account may not edit this manual result." },
    404: {
      description: "Scoring result, submission, or scoring method not found.",
    },
    409: {
      description: "The result is automatic or conflicts with existing state.",
    },
    500: { description: "An unexpected server error occurred." },
  },
};
