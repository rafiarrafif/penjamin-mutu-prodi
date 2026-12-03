import type { OpenAPIV3 } from "openapi-types";

export const reviewSubmissionDocumentation: OpenAPIV3.OperationObject = {
  summary: "Review a submission",
  tags: ["Submissions"],
  security: [{ bearerAuth: [] }],
  requestBody: {
    required: true,
    content: {
      "application/json": {
        schema: {
          type: "object",
          required: ["operationType", "submission_id", "status"],
          properties: {
            operationType: { type: "string", enum: ["UPDATE"] },
            submission_id: { type: "string", format: "uuid" },
            status: { type: "string", enum: ["accept", "reject", "revision"] },
            reviewer_message: { type: "string", maxLength: 255 },
          },
        },
      },
    },
  },
  responses: {
    200: { description: "Submission review updated." },
    401: { description: "Authentication is required." },
    403: { description: "Only an admin or director may review." },
    404: { description: "Submission not found." },
    409: {
      description: "Submission is not reviewable or is not the latest version.",
    },
  },
};
