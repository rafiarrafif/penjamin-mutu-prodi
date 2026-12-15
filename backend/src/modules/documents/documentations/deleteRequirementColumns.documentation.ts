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
        required: ["data_requirement_id", "deleted_count"],
        properties: {
          data_requirement_id: { type: "string", format: "uuid" },
          deleted_count: { type: "integer", minimum: 0 },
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

export const deleteRequirementColumnsDocumentation: OpenAPIV3.OperationObject =
  {
    summary: "Delete requirement template columns",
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
              operationType: { type: "string", enum: ["DELETE"] },
              data_requirement_id: { type: "string" },
            },
          },
        },
      },
    },
    responses: {
      200: {
        description: "Columns deleted.",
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
        description:
          "Only an admin or director may delete requirement templates.",
        content: { "application/json": { schema: errorEnvelope } },
      },
      404: {
        description: "Requirement or template not found.",
        content: { "application/json": { schema: errorEnvelope } },
      },
      409: {
        description: "Template is referenced by scoring methods.",
        content: { "application/json": { schema: errorEnvelope } },
      },
      500: {
        description: "An unexpected server error occurred.",
        content: { "application/json": { schema: errorEnvelope } },
      },
    },
  };
