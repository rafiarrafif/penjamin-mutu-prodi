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
      items: {
        type: "object",
        required: ["file_name", "content_type", "file_data_base64"],
        properties: {
          file_name: { type: "string", maxLength: 255 },
          content_type: { type: "string", enum: ["text/csv; charset=utf-8"] },
          file_data_base64: { type: "string", format: "byte" },
        },
      },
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

export const downloadRequirementColumnsDocumentation: OpenAPIV3.OperationObject =
  {
    summary: "Download a requirement template",
    tags: ["Documents"],
    security: [{ bearerAuth: [] }],
    requestBody: {
      required: true,
      content: {
        "application/json": {
          schema: {
            type: "object",
            required: ["operationType", "data_requirement_id"],
            properties: {
              operationType: { type: "string", enum: ["READ"] },
              data_requirement_id: { type: "string", format: "uuid" },
            },
          },
        },
      },
    },
    responses: {
      200: {
        description:
          "The template is returned as base64-encoded CSV containing the ordered column names as its only row.",
        content: {
          "application/json": {
            schema: successEnvelope,
          },
        },
      },
      400: {
        description: "The request body is invalid.",
        content: {
          "application/json": {
            schema: errorEnvelope,
          },
        },
      },
      401: {
        description: "A valid signed JWT and active session are required.",
        content: {
          "application/json": {
            schema: errorEnvelope,
          },
        },
      },
      403: {
        description: "The authenticated account cannot access this template.",
        content: {
          "application/json": {
            schema: errorEnvelope,
          },
        },
      },
      404: {
        description: "The active data requirement was not found.",
        content: {
          "application/json": {
            schema: errorEnvelope,
          },
        },
      },
      500: {
        description: "An unexpected server error occurred.",
        content: {
          "application/json": {
            schema: errorEnvelope,
          },
        },
      },
    },
  };
