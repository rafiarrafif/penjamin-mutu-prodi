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
            properties: { message: { type: "string" } },
            additionalProperties: true,
          },
        ],
      },
    },
  },
};

export const getDeletedAccountsDocumentation: OpenAPIV3.OperationObject = {
  summary: "List soft-deleted accounts",
  description:
    "Returns soft-deleted accounts. Email, name, and NIP filters are optional and combined when supplied. If none are provided, all deleted accounts are listed. Results are ordered by deletion time, newest first, and use page-based pagination.",
  tags: ["Accounts"],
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
            email: { type: "string", maxLength: 255 },
            name: { type: "string", maxLength: 255 },
            nip: { type: "string", maxLength: 18 },
            page: { type: "integer", minimum: 1, default: 1 },
            limit: { type: "integer", minimum: 1, maximum: 500, default: 10 },
          },
        },
      },
    },
  },
  responses: {
    200: {
      description: "Soft-deleted accounts retrieved successfully.",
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
                  "An empty array is returned when no accounts match the filters or page.",
                items: {
                  type: "object",
                  required: [
                    "id",
                    "sub",
                    "nip",
                    "fullname",
                    "email",
                    "profile_picture",
                    "role",
                    "sex",
                    "phone_no",
                    "address",
                    "is_verified",
                    "created_at",
                    "updated_at",
                    "deleted_at",
                  ],
                  properties: {
                    id: { type: "string", format: "uuid" },
                    sub: { type: "string", maxLength: 255, nullable: true },
                    nip: { type: "string", maxLength: 18, nullable: true },
                    fullname: { type: "string", maxLength: 255 },
                    email: {
                      type: "string",
                      format: "email",
                      maxLength: 255,
                    },
                    profile_picture: {
                      type: "string",
                      maxLength: 255,
                      nullable: true,
                    },
                    role: { type: "string", maxLength: 12 },
                    sex: { type: "string", maxLength: 6 },
                    phone_no: {
                      type: "string",
                      maxLength: 15,
                      nullable: true,
                    },
                    address: {
                      type: "string",
                      maxLength: 255,
                      nullable: true,
                    },
                    is_verified: { type: "boolean" },
                    created_at: { type: "string", format: "date-time" },
                    updated_at: { type: "string", format: "date-time" },
                    deleted_at: { type: "string", format: "date-time" },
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
      description: "The authenticated account is not an admin or director.",
      content: { "application/json": { schema: errorEnvelope } },
    },
    500: {
      description: "An unexpected error occurred while retrieving accounts.",
      content: { "application/json": { schema: errorEnvelope } },
    },
  },
};
