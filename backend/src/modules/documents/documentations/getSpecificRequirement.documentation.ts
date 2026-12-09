import type { OpenAPIV3 } from "openapi-types";

const successEnvelope: OpenAPIV3.SchemaObject = {
  type: "object",
  required: ["success", "status", "message", "data"],
  properties: {
    success: { type: "boolean", enum: [true] },
    status: { type: "integer" },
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
      items: {
        type: "object",
        required: [
          "id",
          "dataCategoryId",
          "frequencyCode",
          "name",
          "createdAt",
          "updatedAt",
          "deletedAt",
          "category",
          "frequency",
          "departmentPics",
        ],
        properties: {
          id: { type: "string", format: "uuid" },
          dataCategoryId: { type: "string", format: "uuid" },
          frequencyCode: { type: "string", maxLength: 32 },
          name: { type: "string", maxLength: 500 },
          createdAt: { type: "string", format: "date-time" },
          updatedAt: { type: "string", format: "date-time" },
          deletedAt: { type: "string", format: "date-time", nullable: true },
          category: {
            type: "object",
            required: ["id", "slug", "name"],
            properties: {
              id: { type: "string", format: "uuid" },
              slug: { type: "string", maxLength: 255 },
              name: { type: "string", maxLength: 255 },
            },
          },
          frequency: {
            type: "object",
            required: ["code", "label"],
            properties: {
              code: { type: "string", maxLength: 32 },
              label: { type: "string", maxLength: 225 },
            },
          },
          departmentPics: {
            type: "array",
            items: {
              type: "object",
              required: [
                "id",
                "departmentId",
                "dataRequirementId",
                "accountIdAssigner",
                "startDate",
                "endDate",
                "createdAt",
                "updatedAt",
                "department",
              ],
              properties: {
                id: { type: "string", format: "uuid" },
                departmentId: { type: "string", format: "uuid" },
                dataRequirementId: { type: "string", format: "uuid" },
                accountIdAssigner: { type: "string", format: "uuid" },
                startDate: { type: "string", format: "date-time" },
                endDate: {
                  type: "string",
                  format: "date-time",
                  nullable: true,
                },
                createdAt: { type: "string", format: "date-time" },
                updatedAt: { type: "string", format: "date-time" },
                department: {
                  type: "object",
                  required: ["id", "name", "description", "members"],
                  properties: {
                    id: { type: "string", format: "uuid" },
                    name: { type: "string", maxLength: 115 },
                    description: {
                      type: "string",
                      nullable: true,
                      maxLength: 255,
                    },
                    members: {
                      type: "array",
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
        },
      },
    },
  },
};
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

export const getSpecificRequirementDocumentation: OpenAPIV3.OperationObject = {
  summary: "Get data requirement",
  tags: ["Documents"],
  security: [{ bearerAuth: [] }],
  requestBody: {
    required: true,
    content: {
      "application/json": {
        schema: {
          type: "object",
          required: ["operationType", "requirement_id"],
          properties: {
            operationType: { type: "string", enum: ["READ"] },
            requirement_id: { type: "string", format: "uuid" },
          },
        },
      },
    },
  },
  responses: {
    200: {
      description: "Requirement retrieved.",
      content: { "application/json": { schema: successEnvelope } },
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
      description: "The authenticated account role is not permitted.",
      content: { "application/json": { schema: errorEnvelope } },
    },
    404: {
      description: "Requirement not found.",
      content: { "application/json": { schema: errorEnvelope } },
    },
    500: {
      description: "An unexpected server error occurred.",
      content: { "application/json": { schema: errorEnvelope } },
    },
  },
};
