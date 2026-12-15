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

export const editDepartmentDocumentation: OpenAPIV3.OperationObject = {
  summary: "Edit department",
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
            operationType: { type: "string", enum: ["UPDATE"] },
            department_id: { type: "string", format: "uuid" },
            name: { type: "string", maxLength: 115 },
            description: { type: "string", nullable: true, maxLength: 255 },
          },
        },
      },
    },
  },
  responses: {
    200: {
      description: "Department updated.",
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
                description: "Updated Department database record.",
                items: {
                  type: "object",
                  required: [
                    "id",
                    "name",
                    "description",
                    "accountIdCreator",
                    "createdAt",
                    "updatedAt",
                    "deletedAt",
                  ],
                  properties: {
                    id: { type: "string", format: "uuid" },
                    name: { type: "string", maxLength: 115 },
                    description: {
                      type: "string",
                      nullable: true,
                      maxLength: 255,
                    },
                    accountIdCreator: { type: "string", format: "uuid" },
                    createdAt: { type: "string", format: "date-time" },
                    updatedAt: { type: "string", format: "date-time" },
                    deletedAt: {
                      type: "string",
                      format: "date-time",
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
      description: "The request body or department update values are invalid.",
      content: { "application/json": { schema: errorEnvelope } },
    },
    403: {
      description: "Admin or director required.",
      content: { "application/json": { schema: errorEnvelope } },
    },
    401: {
      description: "A valid signed JWT and active session are required.",
      content: { "application/json": { schema: errorEnvelope } },
    },
    404: {
      description: "Department not found.",
      content: { "application/json": { schema: errorEnvelope } },
    },
    500: {
      description: "An unexpected server error occurred.",
      content: { "application/json": { schema: errorEnvelope } },
    },
  },
};
