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

export const getScoringMethodListDocumentation: OpenAPIV3.OperationObject = {
  summary: "List scoring methods",
  tags: ["Scoring"],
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
            data_requirements_objective: { type: "string" },
          },
        },
      },
    },
  },
  responses: {
    200: {
      description: "Methods retrieved.",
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
                  title: {
                    type: "string",
                    example: "Scoring methods retrieved",
                  },
                  description: {
                    type: "string",
                    example: "The scoring methods were retrieved successfully.",
                  },
                },
              },
              data: {
                type: "array",
                description:
                  "Scoring methods mapped from Prisma records and combined with the objective requirement name.",
                items: {
                  type: "object",
                  required: [
                    "id",
                    "data_requirements_objective",
                    "name",
                    "formula",
                    "success_rate",
                    "description",
                    "created_at",
                    "objective_requirement_name",
                  ],
                  properties: {
                    id: { type: "string", format: "uuid" },
                    data_requirements_objective: {
                      type: "string",
                      format: "uuid",
                    },
                    name: { type: "string", maxLength: 255 },
                    formula: { type: "string", maxLength: 2000 },
                    success_rate: { type: "string", nullable: true },
                    description: {
                      type: "string",
                      nullable: true,
                      maxLength: 255,
                    },
                    created_at: { type: "string", format: "date-time" },
                    objective_requirement_name: {
                      type: "string",
                      maxLength: 500,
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
      description: "The account may not list scoring methods.",
      content: { "application/json": { schema: errorEnvelope } },
    },
    500: {
      description: "An unexpected server error occurred.",
      content: { "application/json": { schema: errorEnvelope } },
    },
  },
};
