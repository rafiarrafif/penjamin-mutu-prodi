import type { OpenAPIV3 } from "openapi-types";

const successEnvelope: OpenAPIV3.SchemaObject = {
  type: "object",
  required: ["success", "status", "message", "data"],
  properties: {
    success: { type: "boolean", enum: [true] },
    status: { type: "integer", enum: [200] },
    message: {
      type: "object",
      required: ["title", "description"],
      properties: {
        title: { type: "string" },
        description: { type: "string" },
      },
    },
    data: {
      type: "array",
      items: { type: "object", additionalProperties: true },
    },
  },
};

const errorEnvelope: OpenAPIV3.SchemaObject = {
  type: "object",
  required: ["success", "status", "message", "errors"],
  properties: {
    success: { type: "boolean", enum: [false] },
    status: { type: "integer" },
    message: {
      type: "object",
      required: ["title", "description"],
      properties: {
        title: { type: "string" },
        description: { type: "string" },
      },
    },
    errors: {
      type: "array",
      items: { type: "object", additionalProperties: true },
    },
  },
};

export const editSubmissionDocumentation: OpenAPIV3.OperationObject = {
  summary: "Edit a submission",
  tags: ["Submissions"],
  security: [{ bearerAuth: [] }],
  requestBody: {
    required: true,
    content: {
      "multipart/form-data": {
        schema: {
          type: "object",
          required: ["operationType", "submission_id"],
          properties: {
            operationType: { type: "string", enum: ["UPDATE"] },
            submission_id: { type: "string", format: "uuid" },
            file: {
              type: "string",
              format: "binary",
              description: "Optional replacement file.",
            },
            is_secret: {
              type: "boolean",
              description: "Optional entry secret flag.",
            },
            is_public: {
              type: "boolean",
              description:
                "Optional public visibility flag for the submission details.",
            },
            proof_link: {
              type: "string",
              maxLength: 255,
              nullable: true,
              description:
                "Optional URL or reference link to submission proof.",
            },
          },
        },
      },
    },
  },
  responses: {
    200: {
      description: "Submission updated.",
      content: { "application/json": { schema: successEnvelope } },
    },
    400: {
      description: "The request body or replacement file is invalid.",
      content: { "application/json": { schema: errorEnvelope } },
    },
    401: {
      description: "Authentication is required.",
      content: { "application/json": { schema: errorEnvelope } },
    },
    403: {
      description:
        "The lecturer is not linked to the submission requirement or verifiers cannot edit.",
      content: { "application/json": { schema: errorEnvelope } },
    },
    404: {
      description: "Submission not found.",
      content: { "application/json": { schema: errorEnvelope } },
    },
    409: {
      description: "Submission is not editable in its current review state.",
      content: { "application/json": { schema: errorEnvelope } },
    },
    500: {
      description: "An unexpected server error occurred.",
      content: { "application/json": { schema: errorEnvelope } },
    },
  },
};
