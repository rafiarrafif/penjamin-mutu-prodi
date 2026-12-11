import type { OpenAPIV3 } from "openapi-types";

const successEnvelope: OpenAPIV3.SchemaObject = {
  type: "object",
  required: ["success", "status", "message", "data"],
  properties: {
    success: { type: "boolean", enum: [true] },
    status: { type: "integer" },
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
    200: {
      description: "Job aborted.",
      content: { "application/json": { schema: successEnvelope } },
    },
    400: {
      description: "The request body is invalid.",
      content: { "application/json": { schema: errorEnvelope } },
    },
    401: {
      description: "A valid signed JWT and active session are required.",
      content: { "application/json": { schema: errorEnvelope } },
    },
    403: {
      description: "The account may not abort this scoring job.",
      content: { "application/json": { schema: errorEnvelope } },
    },
    404: {
      description: "Result not found.",
      content: { "application/json": { schema: errorEnvelope } },
    },
    409: {
      description: "Result is not loading.",
      content: { "application/json": { schema: errorEnvelope } },
    },
    500: {
      description: "An unexpected server error occurred.",
      content: { "application/json": { schema: errorEnvelope } },
    },
  },
};
