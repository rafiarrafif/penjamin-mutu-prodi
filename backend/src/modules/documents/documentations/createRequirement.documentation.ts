import type { OpenAPIV3 } from "openapi-types";
export const createRequirementDocumentation: OpenAPIV3.OperationObject = {
  summary: "Create data requirement",
  tags: ["Documents"],
  security: [{ bearerAuth: [] }],
  requestBody: {
    required: true,
    content: {
      "application/json": {
        schema: {
          type: "object",
          required: ["operationType", "category_id", "frequency_code", "name"],
          properties: {
            operationType: { type: "string", enum: ["CREATE"] },
            category_id: { type: "string", format: "uuid" },
            frequency_code: { type: "string", maxLength: 32 },
            name: { type: "string", maxLength: 500 },
          },
        },
      },
    },
  },
  responses: {
    201: {
      description: "Requirement created.",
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
                description: "Created DataRequirement database record.",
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
          schema: {
            type: "object",
            required: ["success", "status", "message", "errors"],
            properties: {
              success: { type: "boolean", enum: [false] },
              status: { type: "integer", enum: [400] },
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
          },
        },
      },
    },
    401: {
      description: "A valid signed JWT and active session are required.",
      content: {
        "application/json": {
          schema: {
            type: "object",
            required: ["success", "status", "message", "errors"],
            properties: {
              success: { type: "boolean", enum: [false] },
              status: { type: "integer", enum: [401] },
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
          },
        },
      },
    },
    403: {
      description: "Only an admin or director may create requirements.",
      content: {
        "application/json": {
          schema: {
            type: "object",
            required: ["success", "status", "message", "errors"],
            properties: {
              success: { type: "boolean", enum: [false] },
              status: { type: "integer", enum: [403] },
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
          },
        },
      },
    },
    404: {
      description: "Category or frequency not found.",
      content: {
        "application/json": {
          schema: {
            type: "object",
            required: ["success", "status", "message", "errors"],
            properties: {
              success: { type: "boolean", enum: [false] },
              status: { type: "integer", enum: [404] },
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
          },
        },
      },
    },
    409: {
      description: "The requirement conflicts with an existing record.",
      content: {
        "application/json": {
          schema: {
            type: "object",
            required: ["success", "status", "message", "errors"],
            properties: {
              success: { type: "boolean", enum: [false] },
              status: { type: "integer", enum: [409] },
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
          },
        },
      },
    },
    500: {
      description: "An unexpected server error occurred.",
      content: {
        "application/json": {
          schema: {
            type: "object",
            required: ["success", "status", "message", "errors"],
            properties: {
              success: { type: "boolean", enum: [false] },
              status: { type: "integer", enum: [500] },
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
          },
        },
      },
    },
  },
};
