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
        required: ["column_no", "column_name", "column_type", "description"],
        properties: {
          column_no: { type: "integer", minimum: 1 },
          column_name: { type: "string", maxLength: 155 },
          column_type: {
            type: "string",
            enum: ["boolean", "string", "number"],
          },
          description: { type: "string", nullable: true, maxLength: 255 },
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

export const editRequirementColumnsDocumentation: OpenAPIV3.OperationObject = {
  summary: "Replace requirement template columns",
  tags: ["Documents"],
  security: [{ bearerAuth: [] }],
  requestBody: {
    required: true,
    content: {
      "multipart/form-data": {
        schema: {
          type: "object",
          required: ["operationType", "data_requirement_id", "file"],
          properties: {
            operationType: { type: "string", enum: ["UPDATE"] },
            data_requirement_id: { type: "string" },
            file: { type: "string", format: "binary" },
          },
        },
      },
    },
  },
  responses: {
    200: {
      description: "Columns replaced.",
      content: {
        "application/json": {
          schema: successEnvelope,
        },
      },
    },
    400: {
      description: "Invalid CSV or file.",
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
      description:
        "Only an admin or director may replace requirement templates.",
      content: {
        "application/json": {
          schema: errorEnvelope,
        },
      },
    },
    404: {
      description: "Requirement not found.",
      content: {
        "application/json": {
          schema: errorEnvelope,
        },
      },
    },
    409: {
      description: "Cannot replace the template.",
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
