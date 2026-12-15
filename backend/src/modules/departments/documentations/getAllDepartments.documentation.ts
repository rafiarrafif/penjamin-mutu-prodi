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

export const getAllDepartmentsDocumentation: OpenAPIV3.OperationObject = {
  summary: "List departments",
  tags: ["Departments"],
  security: [{ bearerAuth: [] }],
  requestBody: {
    required: true,
    content: {
      "application/json": {
        schema: {
          type: "object",
          required: ["operationType"],
          properties: { operationType: { type: "string", enum: ["READ"] } },
        },
      },
    },
  },
  responses: {
    200: {
      description: "Departments retrieved.",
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
                  "Department records combined with active member_count and pic_count backend aggregates.",
                items: {
                  type: "object",
                  required: [
                    "id",
                    "name",
                    "description",
                    "active_member_count",
                    "active_pic_assignment_count",
                  ],
                  properties: {
                    id: { type: "string", format: "uuid" },
                    name: { type: "string", maxLength: 115 },
                    description: {
                      type: "string",
                      nullable: true,
                      maxLength: 255,
                    },
                    active_member_count: { type: "integer", minimum: 0 },
                    active_pic_assignment_count: {
                      type: "integer",
                      minimum: 0,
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
      description: "Authentication required.",
      content: { "application/json": { schema: errorEnvelope } },
    },
    500: {
      description: "An unexpected server error occurred.",
      content: { "application/json": { schema: errorEnvelope } },
    },
  },
};
