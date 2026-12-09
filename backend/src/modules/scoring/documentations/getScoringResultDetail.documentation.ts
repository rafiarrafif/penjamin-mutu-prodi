import type { OpenAPIV3 } from "openapi-types";
export const getScoringResultDetailDocumentation: OpenAPIV3.OperationObject = {
  summary: "Get scoring result",
  tags: ["Scoring"],
  security: [{ bearerAuth: [] }],
  requestBody: {
    required: true,
    content: {
      "application/json": {
        schema: {
          type: "object",
          required: ["operationType", "submission_id", "scoring_method_id"],
          properties: {
            operationType: { type: "string", enum: ["READ"] },
            submission_id: { type: "string" },
            scoring_method_id: { type: "string" },
          },
        },
      },
    },
  },
  responses: {
    200: {
      description: "Result retrieved.",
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
                  "Visible ScoringResult database record combined with submission and method data.",
                items: {
                  type: "object",
                  required: [
                    "submission_id",
                    "scoring_method_id",
                    "result",
                    "status",
                    "created_at",
                    "updated_at",
                    "method",
                    "submission",
                  ],
                  properties: {
                    submission_id: { type: "string", format: "uuid" },
                    scoring_method_id: { type: "string", format: "uuid" },
                    result: { type: "string", nullable: true },
                    status: {
                      type: "string",
                      enum: ["loading", "failed", "complete"],
                    },
                    created_at: { type: "string", format: "date-time" },
                    updated_at: { type: "string", format: "date-time" },
                    method: {
                      type: "object",
                      required: ["id", "name", "success_rate"],
                      properties: {
                        id: { type: "string", format: "uuid" },
                        name: { type: "string", maxLength: 255 },
                        success_rate: { type: "string", nullable: true },
                      },
                    },
                    submission: {
                      type: "object",
                      required: [
                        "id",
                        "data_requirement_id",
                        "period_id",
                        "status",
                      ],
                      properties: {
                        id: { type: "string", format: "uuid" },
                        data_requirement_id: { type: "string", format: "uuid" },
                        period_id: { type: "string", format: "uuid" },
                        status: { type: "string" },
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
      content: {
        "application/json": {
          schema: {
            type: "object",
            required: ["success", "status", "message", "errors"],
            properties: {
              success: { type: "boolean", enum: [false] },
              status: { type: "integer", enum: [400] },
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
          },
        },
      },
    },
    401: {
      description: "A valid signed JWT and active session are required.",
      content: {
        "application/json": {
          schema: {
            type: "object",
            required: ["success", "status", "message", "errors"],
            properties: {
              success: { type: "boolean", enum: [false] },
              status: { type: "integer", enum: [401] },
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
          },
        },
      },
    },
    403: {
      description: "Secret submission not visible.",
      content: {
        "application/json": {
          schema: {
            type: "object",
            required: ["success", "status", "message", "errors"],
            properties: {
              success: { type: "boolean", enum: [false] },
              status: { type: "integer", enum: [403] },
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
          },
        },
      },
    },
    404: {
      description: "Result not found.",
      content: {
        "application/json": {
          schema: {
            type: "object",
            required: ["success", "status", "message", "errors"],
            properties: {
              success: { type: "boolean", enum: [false] },
              status: { type: "integer", enum: [404] },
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
          },
        },
      },
    },
    500: {
      description: "An unexpected server error occurred.",
      content: {
        "application/json": {
          schema: {
            type: "object",
            required: ["success", "status", "message", "errors"],
            properties: {
              success: { type: "boolean", enum: [false] },
              status: { type: "integer", enum: [500] },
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
          },
        },
      },
    },
  },
};
