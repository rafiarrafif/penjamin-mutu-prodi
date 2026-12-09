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

export const getScoringResultListDocumentation: OpenAPIV3.OperationObject = {
  summary: "List scoring results",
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
            submission_id: { type: "string" },
            scoring_method_id: { type: "string" },
            data_requirement_id: { type: "string" },
            status: { type: "string", enum: ["loading", "finished", "failed"] },
          },
        },
      },
    },
  },
  responses: {
    200: {
      description: "Results retrieved.",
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
                    example: "Scoring results retrieved",
                  },
                  description: {
                    type: "string",
                    example: "The scoring results were retrieved successfully.",
                  },
                },
              },
              data: {
                type: "array",
                description:
                  "Visible scoring results combined from submission, method, and status data; secret entries are removed according to the account role.",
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
      content: { "application/json": { schema: errorEnvelope } },
    },
    401: {
      description: "A valid signed JWT and active session are required.",
      content: { "application/json": { schema: errorEnvelope } },
    },
    403: {
      description: "The account may not view the requested scoring results.",
      content: { "application/json": { schema: errorEnvelope } },
    },
    500: {
      description: "An unexpected server error occurred.",
      content: { "application/json": { schema: errorEnvelope } },
    },
  },
};
