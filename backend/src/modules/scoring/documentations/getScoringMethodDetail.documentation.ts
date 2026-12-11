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

export const getScoringMethodDetailDocumentation: OpenAPIV3.OperationObject = {
  summary: "Get scoring method",
  tags: ["Scoring"],
  security: [{ bearerAuth: [] }],
  requestBody: {
    required: true,
    content: {
      "application/json": {
        schema: {
          type: "object",
          required: ["operationType", "scoring_method_id"],
          properties: {
            operationType: { type: "string", enum: ["READ"] },
            scoring_method_id: { type: "string" },
          },
        },
      },
    },
  },
  responses: {
    200: {
      description: "Method retrieved.",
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
                  "ScoringMethod database record combined with objective requirement metadata.",
                items: {
                  type: "object",
                  required: ["method", "objective", "variables", "columns"],
                  properties: {
                    method: {
                      type: "object",
                      required: [
                        "id",
                        "name",
                        "formula",
                        "success_rate",
                        "description",
                        "created_at",
                        "updated_at",
                      ],
                      properties: {
                        id: { type: "string", format: "uuid" },
                        name: { type: "string", maxLength: 255 },
                        formula: { type: "string", maxLength: 2000 },
                        success_rate: { type: "string", nullable: true },
                        description: {
                          type: "string",
                          nullable: true,
                          maxLength: 255,
                        },
                        created_at: { type: "string", format: "date-time" },
                        updated_at: { type: "string", format: "date-time" },
                      },
                    },
                    objective: {
                      type: "object",
                      required: ["id", "name"],
                      properties: {
                        id: { type: "string", format: "uuid" },
                        name: { type: "string", maxLength: 500 },
                      },
                    },
                    variables: { type: "array", items: { type: "string" } },
                    columns: {
                      type: "array",
                      items: {
                        type: "object",
                        required: [
                          "column_no",
                          "column_name",
                          "column_type",
                          "description",
                        ],
                        properties: {
                          column_no: { type: "integer", minimum: 1 },
                          column_name: { type: "string", maxLength: 155 },
                          column_type: {
                            type: "string",
                            enum: ["boolean", "string", "number"],
                          },
                          description: {
                            type: "string",
                            nullable: true,
                            maxLength: 255,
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
      description: "The account may not view this scoring method.",
      content: { "application/json": { schema: errorEnvelope } },
    },
    404: {
      description: "Method not found.",
      content: { "application/json": { schema: errorEnvelope } },
    },
    500: {
      description: "An unexpected server error occurred.",
      content: { "application/json": { schema: errorEnvelope } },
    },
  },
};
