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

export const getAllRequirementsDocumentation: OpenAPIV3.OperationObject = {
  summary: "Get all data requirements",
  tags: ["Documents"],
  security: [{ bearerAuth: [] }],
  requestBody: {
    required: false,
    content: {
      "application/json": {
        schema: {
          type: "object",
          required: ["operationType"],
          properties: {
            operationType: { type: "string", enum: ["READ"] },
            category_id: { type: "string", format: "uuid" },
            frequency_code: { type: "string" },
          },
        },
      },
    },
  },
  responses: {
    200: {
      description: "Requirements retrieved.",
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
                  "DataRequirement database records combined with category, frequency, and PIC department metadata.",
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
                    deletedAt: {
                      type: "string",
                      format: "date-time",
                      nullable: true,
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
                            required: ["id", "name"],
                            properties: {
                              id: { type: "string", format: "uuid" },
                              name: { type: "string", maxLength: 115 },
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
    500: {
      description: "An unexpected server error occurred.",
      content: { "application/json": { schema: errorEnvelope } },
    },
  },
};
