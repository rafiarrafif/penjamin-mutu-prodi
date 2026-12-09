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

export const getDepartmentMembersDocumentation: OpenAPIV3.OperationObject = {
  summary: "List department members",
  tags: ["Departments"],
  security: [{ bearerAuth: [] }],
  requestBody: {
    required: true,
    content: {
      "application/json": {
        schema: {
          type: "object",
          required: ["operationType", "department_id"],
          properties: {
            operationType: { type: "string", enum: ["READ"] },
            department_id: { type: "string", format: "uuid" },
            include_ended: { type: "boolean", default: false },
          },
        },
      },
    },
  },
  responses: {
    200: {
      description: "Membership records retrieved.",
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
                  "Department membership rows combined with account and assigner account data.",
                items: {
                  type: "object",
                  required: [
                    "account_id",
                    "fullname",
                    "email",
                    "start_date",
                    "end_date",
                  ],
                  properties: {
                    account_id: { type: "string", format: "uuid" },
                    fullname: { type: "string", maxLength: 255 },
                    email: { type: "string", format: "email", maxLength: 255 },
                    start_date: { type: "string", format: "date" },
                    end_date: {
                      type: "string",
                      format: "date",
                      nullable: true,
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
    403: {
      description: "Lecturer is not an active member.",
      content: { "application/json": { schema: errorEnvelope } },
    },
    404: {
      description: "Department not found.",
      content: { "application/json": { schema: errorEnvelope } },
    },
    401: {
      description: "A valid signed JWT and active session are required.",
      content: { "application/json": { schema: errorEnvelope } },
    },
    500: {
      description: "An unexpected server error occurred.",
      content: { "application/json": { schema: errorEnvelope } },
    },
  },
};
