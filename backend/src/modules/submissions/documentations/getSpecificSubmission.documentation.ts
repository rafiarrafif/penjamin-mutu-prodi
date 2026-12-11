import type { OpenAPIV3 } from "openapi-types";

export const getSpecificSubmissionDocumentation: OpenAPIV3.OperationObject = {
  summary: "Get submission details",
  tags: ["Submissions"],
  security: [{ bearerAuth: [] }, {}],
  requestBody: {
    required: true,
    content: {
      "application/json": {
        schema: {
          type: "object",
          required: ["operationType", "submission_id"],
          properties: {
            operationType: { type: "string", enum: ["READ"] },
            submission_id: { type: "string", format: "uuid" },
          },
        },
      },
    },
  },
  responses: {
    200: {
      description: "Submission and entry metadata retrieved.",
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
                  "Combined DataSubmission database record and DataEntry metadata.",
                items: {
                  type: "object",
                  required: [
                    "id",
                    "data_requirement_id",
                    "period_id",
                    "status",
                    "reviewer_message",
                    "reviewed_at",
                    "created_at",
                    "updated_at",
                    "is_public",
                    "proof_link",
                    "entry",
                  ],
                  properties: {
                    id: { type: "string", format: "uuid" },
                    data_requirement_id: { type: "string", format: "uuid" },
                    period_id: { type: "string", format: "uuid" },
                    status: {
                      type: "string",
                      enum: ["hold", "accept", "reject", "revision"],
                    },
                    reviewer_message: {
                      type: "string",
                      nullable: true,
                      maxLength: 255,
                    },
                    reviewed_at: {
                      type: "string",
                      format: "date-time",
                      nullable: true,
                    },
                    created_at: { type: "string", format: "date-time" },
                    updated_at: { type: "string", format: "date-time" },
                    is_public: {
                      type: "boolean",
                      nullable: true,
                      description:
                        "True makes this submission accessible without authentication.",
                    },
                    entry: {
                      type: "object",
                      nullable: true,
                      required: [
                        "id",
                        "file_name",
                        "file_type",
                        "file_size_bytes",
                        "is_secret",
                      ],
                      properties: {
                        id: { type: "string", format: "uuid" },
                        file_name: { type: "string", maxLength: 255 },
                        file_type: { type: "string", maxLength: 12 },
                        file_size_bytes: { type: "integer", minimum: 0 },
                        is_secret: { type: "boolean" },
                      },
                    },
                    proof_link: {
                      type: "string",
                      maxLength: 255,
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
      description: "The secret submission is not visible to this account.",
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
      description: "Submission not found.",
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
      description: "The submission cannot be accessed in its current state.",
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
