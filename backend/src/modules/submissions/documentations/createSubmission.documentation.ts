import type { OpenAPIV3 } from "openapi-types";

export const createSubmissionDocumentation: OpenAPIV3.OperationObject = {
  summary: "Upload a submission",
  tags: ["Submissions"],
  security: [{ bearerAuth: [] }],
  requestBody: {
    required: true,
    content: {
      "multipart/form-data": {
        schema: {
          type: "object",
          required: [
            "operationType",
            "data_requirement_id",
            "period_id",
            "file",
          ],
          properties: {
            operationType: { type: "string", enum: ["CREATE"] },
            data_requirement_id: { type: "string", format: "uuid" },
            period_id: { type: "string", format: "uuid" },
            file: { type: "string", format: "binary", maxLength: 10485760 },
            is_secret: { type: "boolean", default: false },
          },
        },
      },
    },
  },
  responses: {
    200: { description: "Submission and entry metadata created." },
    400: { description: "Invalid frequency, file extension, or file size." },
    403: { description: "PIC membership or submitter ownership is required." },
    404: { description: "The requirement or period does not exist." },
  },
};
