import type { OpenAPIV3 } from "openapi-types";

export const setEntrySecretDocumentation: OpenAPIV3.OperationObject = {
  summary: "Set entry secret visibility",
  tags: ["Entries"],
  security: [{ bearerAuth: [] }],
  requestBody: {
    required: true,
    content: {
      "application/json": {
        schema: {
          type: "object",
          required: ["operationType", "entry_id", "is_secret"],
          properties: {
            operationType: { type: "string", enum: ["UPDATE"] },
            entry_id: { type: "string", format: "uuid" },
            is_secret: { type: "boolean" },
          },
        },
      },
    },
  },
  responses: {
    200: {
      description: "Entry secret visibility updated.",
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
                  "Backend result combining the entry id and updated is_secret database value.",
                items: {
                  type: "object",
                  required: ["entry_id", "is_secret"],
                  properties: {
                    entry_id: { type: "string", format: "uuid" },
                    is_secret: { type: "boolean" },
                  },
                },
              },
            },
          },
        },
      },
    },
    400: {
      description: "The request body or visibility value is invalid.",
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
      description: "Authentication is required.",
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
      description: "Only an admin or director may change visibility.",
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
      description: "Entry or submission not found.",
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
      description: "The entry already has that visibility value.",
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
