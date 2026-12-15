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
      items: {
        oneOf: [
          {
            type: "object",
            required: ["field", "message"],
            properties: {
              field: { type: "string" },
              message: { type: "string" },
            },
          },
          {
            type: "object",
            properties: {
              message: { type: "string" },
            },
            additionalProperties: true,
          },
        ],
      },
    },
  },
};

export const getAllActionLogsDocumentation: OpenAPIV3.OperationObject = {
  summary: "List action logs",
  description:
    "Returns action logs filtered by table, related record, and/or account, ordered newest first with page-based pagination. With no filters, logs from all accounts and tables are returned.",
  tags: ["Logs"],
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
            table_name: { type: "string", maxLength: 155 },
            table_id_related: { type: "string", maxLength: 155 },
            account_id: { type: "string", format: "uuid" },
            page: { type: "integer", minimum: 1, default: 1 },
            limit: { type: "integer", minimum: 1, maximum: 500, default: 10 },
          },
        },
      },
    },
  },
  responses: {
    200: {
      description: "Action logs retrieved successfully.",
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
                  "An empty array is returned when no action logs match the filters or page.",
                items: {
                  type: "object",
                  required: [
                    "id",
                    "account_id_related",
                    "session_id_related",
                    "table_id_related",
                    "table_name",
                    "action",
                    "description",
                    "created_at",
                    "account",
                  ],
                  properties: {
                    id: { type: "string", format: "uuid" },
                    account_id_related: { type: "string", format: "uuid" },
                    session_id_related: {
                      type: "string",
                      format: "uuid",
                      nullable: true,
                    },
                    table_id_related: { type: "string", maxLength: 155 },
                    table_name: { type: "string", maxLength: 155 },
                    action: { type: "string", maxLength: 8 },
                    description: { type: "string", maxLength: 500 },
                    created_at: { type: "string", format: "date-time" },
                    account: {
                      type: "object",
                      required: ["id", "fullname", "email", "role"],
                      properties: {
                        id: { type: "string", format: "uuid" },
                        fullname: { type: "string", maxLength: 255 },
                        email: {
                          type: "string",
                          format: "email",
                          maxLength: 255,
                        },
                        role: { type: "string", maxLength: 12 },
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
      description: "The request or pagination values are invalid.",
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
      description: "An unexpected error occurred while retrieving logs.",
      content: { "application/json": { schema: errorEnvelope } },
    },
  },
};
