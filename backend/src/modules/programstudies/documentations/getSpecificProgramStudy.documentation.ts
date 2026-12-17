import type { OpenAPIV3 } from "openapi-types";
const errorEnvelope: OpenAPIV3.SchemaObject = {
  type: "object",
  required: ["success", "status", "message", "errors"],
  properties: {
    success: { type: "boolean", enum: [false] },
    status: { type: "integer" },
    message: { type: "object", required: ["title", "description"] },
    errors: {
      type: "array",
      items: { type: "object", additionalProperties: true },
    },
  },
};
export const getSpecificProgramStudyDocumentation: OpenAPIV3.OperationObject = {
  summary: "Get program study detail",
  tags: ["Program Studies"],
  security: [{ bearerAuth: [] }],
  requestBody: {
    required: true,
    content: {
      "application/json": {
        schema: {
          type: "object",
          required: ["operationType", "program_study_id"],
          properties: {
            operationType: { type: "string", enum: ["READ"] },
            program_study_id: { type: "string", format: "uuid" },
          },
        },
      },
    },
  },
  responses: {
    200: {
      description: "Program study and active submissions retrieved.",
      content: {
        "application/json": {
          schema: {
            type: "object",
            required: ["success", "status", "message", "data"],
            properties: {
              success: { type: "boolean", enum: [true] },
              status: { type: "integer", enum: [200] },
              message: { type: "object", required: ["title", "description"] },
              data: {
                type: "array",
                items: { type: "object", additionalProperties: true },
              },
            },
          },
        },
      },
    },
    400: {
      description: "Invalid request.",
      content: { "application/json": { schema: errorEnvelope } },
    },
    401: {
      description: "Authentication required.",
      content: { "application/json": { schema: errorEnvelope } },
    },
    404: {
      description: "Program study not found.",
      content: { "application/json": { schema: errorEnvelope } },
    },
  },
};
