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

export const assignDepartmentMemberDocumentation: OpenAPIV3.OperationObject = {
  summary: "Assign department member",
  tags: ["Departments"],
  security: [{ bearerAuth: [] }],
  requestBody: {
    required: true,
    content: {
      "application/json": {
        schema: {
          type: "object",
          required: ["operationType", "department_id", "account_id"],
          properties: {
            operationType: { type: "string", enum: ["CREATE"] },
            department_id: { type: "string", format: "uuid" },
            account_id: { type: "string", format: "uuid" },
            start_date: { type: "string", format: "date" },
          },
        },
      },
    },
  },
  responses: {
    201: {
      description: "Membership created.",
      content: {
        "application/json": {
          schema: {
            type: "object",
            required: ["success", "status", "message", "data"],
            properties: {
              success: { type: "boolean", enum: [true] },
              status: { type: "integer", enum: [201] },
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
                description: "Created DepartmentMember database record.",
                items: {
                  type: "object",
                  required: [
                    "id",
                    "accountId",
                    "departmentId",
                    "accountIdAssigner",
                    "startDate",
                    "endDate",
                    "createdAt",
                  ],
                  properties: {
                    id: { type: "string", format: "uuid" },
                    accountId: { type: "string", format: "uuid" },
                    departmentId: { type: "string", format: "uuid" },
                    accountIdAssigner: { type: "string", format: "uuid" },
                    startDate: { type: "string", format: "date-time" },
                    endDate: {
                      type: "string",
                      format: "date-time",
                      nullable: true,
                    },
                    createdAt: { type: "string", format: "date-time" },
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
      description: "Only an admin or director may assign department members.",
      content: { "application/json": { schema: errorEnvelope } },
    },
    404: {
      description: "Department or lecturer not found.",
      content: { "application/json": { schema: errorEnvelope } },
    },
    409: {
      description: "Active membership already exists.",
      content: { "application/json": { schema: errorEnvelope } },
    },
    500: {
      description: "An unexpected server error occurred.",
      content: { "application/json": { schema: errorEnvelope } },
    },
  },
};
