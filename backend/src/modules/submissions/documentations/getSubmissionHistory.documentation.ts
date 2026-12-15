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

export const getSubmissionHistoryDocumentation: OpenAPIV3.OperationObject = {
  summary: "Get submission version history",
  tags: ["Submissions"],
  security: [{ bearerAuth: [] }],
  requestBody: {
    required: true,
    content: {
      "application/json": {
        schema: {
          type: "object",
          required: ["operationType", "data_requirement_id", "period_id"],
          properties: {
            operationType: { type: "string", enum: ["READ"] },
            data_requirement_id: { type: "string", format: "uuid" },
            period_id: { type: "string", format: "uuid" },
          },
        },
      },
    },
  },
  responses: {
    200: {
      description: "Visible versions ordered newest first.",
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
                  "Visible submission database records combined with entry metadata and ordered newest first.",
                items: {
                  type: "object",
                  required: [
                    "id",
                    "data_requirement_id",
                    "period_id",
                    "status",
                    "reviewer_message",
                    "reviewed_at",
                    "created_at",
                    "updated_at",
                    "entry",
                  ],
                  properties: {
                    id: { type: "string", format: "uuid" },
                    data_requirement_id: { type: "string", format: "uuid" },
                    period_id: { type: "string", format: "uuid" },
                    status: {
                      type: "string",
                      enum: ["hold", "accept", "reject", "revision"],
                    },
                    reviewer_message: {
                      type: "string",
                      nullable: true,
                      maxLength: 255,
                    },
                    reviewed_at: {
                      type: "string",
                      format: "date-time",
                      nullable: true,
                    },
                    created_at: { type: "string", format: "date-time" },
                    updated_at: { type: "string", format: "date-time" },
                    entry: {
                      type: "object",
                      nullable: true,
                      required: [
                        "id",
                        "file_name",
                        "file_type",
                        "file_size_bytes",
                        "is_secret",
                      ],
                      properties: {
                        id: { type: "string", format: "uuid" },
                        file_name: { type: "string", maxLength: 255 },
                        file_type: { type: "string", maxLength: 12 },
                        file_size_bytes: { type: "integer", minimum: 0 },
                        is_secret: { type: "boolean" },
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
          schema: errorEnvelope,
        },
      },
    },
    401: {
      description: "Authentication is required.",
      content: {
        "application/json": {
          schema: errorEnvelope,
        },
      },
    },
    403: {
      description: "The account cannot view the requested submission history.",
      content: {
        "application/json": {
          schema: errorEnvelope,
        },
      },
    },
    404: {
      description: "The requirement or period was not found.",
      content: {
        "application/json": {
          schema: errorEnvelope,
        },
      },
    },
    409: {
      description: "The history cannot be retrieved in the current state.",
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
