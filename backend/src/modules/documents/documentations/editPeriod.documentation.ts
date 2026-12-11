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
        required: [
          "id",
          "frequencyCode",
          "label",
          "year",
          "month",
          "semester",
          "startDate",
          "endDate",
        ],
        properties: {
          id: { type: "string", format: "uuid" },
          frequencyCode: { type: "string", maxLength: 32 },
          label: { type: "string", maxLength: 64 },
          year: { type: "integer" },
          month: { type: "integer", nullable: true },
          semester: { type: "integer", nullable: true },
          startDate: { type: "string", format: "date-time" },
          endDate: { type: "string", format: "date-time" },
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

export const editPeriodDocumentation: OpenAPIV3.OperationObject = {
  summary: "Edit period",
  tags: ["Documents"],
  security: [{ bearerAuth: [] }],
  requestBody: {
    required: true,
    content: {
      "application/json": {
        schema: {
          type: "object",
          required: ["operationType", "period_id"],
          properties: {
            operationType: { type: "string", enum: ["UPDATE"] },
            period_id: { type: "string", format: "uuid" },
            label: { type: "string", maxLength: 64 },
            frequency_code: { type: "string", maxLength: 32 },
            year: { type: "integer", minimum: 2000, maximum: 2100 },
            month: { type: "integer", minimum: 1, maximum: 12, nullable: true },
            semester: { type: "integer", enum: [1, 2], nullable: true },
            start_date: { type: "string", format: "date" },
            end_date: { type: "string", format: "date" },
          },
        },
      },
    },
  },
  responses: {
    200: {
      description: "Period updated.",
      content: { "application/json": { schema: successEnvelope } },
    },
    400: {
      description: "The request body or update values are invalid.",
      content: { "application/json": { schema: errorEnvelope } },
    },
    401: {
      description: "A valid signed JWT and active session are required.",
      content: { "application/json": { schema: errorEnvelope } },
    },
    403: {
      description: "Only an admin or director may edit periods.",
      content: { "application/json": { schema: errorEnvelope } },
    },
    404: {
      description: "Period not found.",
      content: { "application/json": { schema: errorEnvelope } },
    },
    409: {
      description: "The period update conflicts with an existing record.",
      content: { "application/json": { schema: errorEnvelope } },
    },
    500: {
      description: "An unexpected server error occurred.",
      content: { "application/json": { schema: errorEnvelope } },
    },
  },
};
