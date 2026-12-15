import type { OpenAPIV3 } from "openapi-types";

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

export const getAllPeriodsDocumentation: OpenAPIV3.OperationObject = {
  summary: "Get all periods",
  tags: ["Documents"],
  security: [{ bearerAuth: [] }],
  requestBody: {
    required: false,
    content: {
      "application/json": {
        schema: {
          type: "object",
          required: ["operationType"],
          properties: {
            operationType: { type: "string", enum: ["READ"] },
            frequency_code: { type: "string" },
            year: { type: "integer", minimum: 2000, maximum: 2100 },
          },
        },
      },
    },
  },
  responses: {
    200: {
      description: "Periods retrieved.",
      content: {
        "application/json": {
          schema: {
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
                description:
                  "CollectionPeriod database records, optionally filtered and combined with frequency data.",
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
                    "frequency",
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
                    frequency: {
                      type: "object",
                      required: ["code", "label"],
                      properties: {
                        code: { type: "string", maxLength: 32 },
                        label: { type: "string", maxLength: 225 },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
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
      description: "The authenticated account role is not permitted.",
      content: { "application/json": { schema: errorEnvelope } },
    },
    500: {
      description: "An unexpected server error occurred.",
      content: { "application/json": { schema: errorEnvelope } },
    },
  },
};
