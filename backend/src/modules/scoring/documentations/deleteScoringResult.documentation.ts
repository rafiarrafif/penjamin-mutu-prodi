import type { OpenAPIV3 } from "openapi-types";

export const deleteScoringResultDocumentation: OpenAPIV3.OperationObject = {
  summary: "Delete manual or automatic scoring result",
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
          ],
          properties: {
            operationType: { type: "string", enum: ["DELETE"] },
            data_submission_id: { type: "string", format: "uuid" },
            scoring_method_id: { type: "string", format: "uuid" },
            period_id: { type: "string", format: "uuid" },
          },
        },
      },
    },
  },
  responses: {
    200: { description: "Scoring result deleted." },
    400: { description: "The request body is invalid." },
    401: { description: "A valid signed JWT and active session are required." },
    403: { description: "The account may not delete this scoring result." },
    404: {
      description: "Scoring result, submission, or scoring method not found.",
    },
    409: {
      description:
        "The requested result conflicts with submission or method state.",
    },
    500: { description: "An unexpected server error occurred." },
  },
};
