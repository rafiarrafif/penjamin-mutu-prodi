import type { OpenAPIV3 } from "openapi-types";

export const getSpecificSubmissionDocumentation: OpenAPIV3.OperationObject = {
  summary: "Get submission details",
  tags: ["Submissions"],
  security: [{ bearerAuth: [] }],
  requestBody: {
    required: true,
    content: {
      "application/json": {
        schema: {
          type: "object",
          required: ["operationType", "submission_id"],
          properties: {
            operationType: { type: "string", enum: ["READ"] },
            submission_id: { type: "string", format: "uuid" },
          },
        },
      },
    },
  },
  responses: {
    200: { description: "Submission and entry metadata retrieved." },
    401: { description: "Authentication is required." },
    403: {
      description: "The secret submission is not visible to this account.",
    },
    404: { description: "Submission not found." },
  },
};
