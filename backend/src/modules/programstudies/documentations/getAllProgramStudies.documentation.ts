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

export const getAllProgramStudiesDocumentation: OpenAPIV3.OperationObject = {
  summary: "List active program studies",
  tags: ["Program Studies"],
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
            name: { type: "string", maxLength: 255 },
            slug: { type: "string", maxLength: 255 },
            sortname: { type: "string", maxLength: 255 },
            page: { type: "integer", minimum: 1, default: 1 },
            limit: { type: "integer", minimum: 1, maximum: 500, default: 10 },
          },
        },
      },
    },
  },
  responses: {
    200: {
      description: "Active program studies retrieved.",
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
  },
};
