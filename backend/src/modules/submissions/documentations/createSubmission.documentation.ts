import type { OpenAPIV3 } from "openapi-types";

export const createSubmissionDocumentation: OpenAPIV3.OperationObject = {
  summary: "Upload a submission",
  tags: ["Submissions"],
  security: [{ bearerAuth: [] }],
  requestBody: {
    required: true,
    content: {
      "multipart/form-data": {
        schema: {
          type: "object",
          required: [
            "operationType",
            "data_requirement_id",
            "period_id",
            "program_study_id",
            "file",
          ],
          properties: {
            operationType: { type: "string", enum: ["CREATE"] },
            data_requirement_id: { type: "string", format: "uuid" },
            period_id: { type: "string", format: "uuid" },
            program_study_id: { type: "string", format: "uuid" },
            file: { type: "string", format: "binary", maxLength: 10485760 },
            is_secret: { type: "boolean", default: false },
            is_public: {
              type: "boolean",
              default: false,
              description:
                "When true, the submission details are accessible without authentication.",
            },
          },
        },
      },
    },
  },
  responses: {
    200: {
      description: "Submission and entry metadata created.",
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
                  "Combined DataSubmission and DataEntry database data created in the transaction.",
                items: {
                  type: "object",
                  required: [
                    "id",
                    "data_requirement_id",
                    "period_id",
                    "program_study_id",
                    "status",
                    "reviewer_message",
                    "reviewed_at",
                    "created_at",
                    "updated_at",
                    "entry",
                  ],
                  properties: {
                    id: { type: "string", format: "uuid" },
                    data_requirement_id: { type: "string", format: "uuid" },
                    period_id: { type: "string", format: "uuid" },
                    program_study_id: { type: "string", format: "uuid" },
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
                    proof_link: {
                      type: "string",
                      maxLength: 255,
                      nullable: true,
                    },
                    is_public: {
                      type: "boolean",
                      nullable: true,
                      description:
                        "True allows unauthenticated access to submission details.",
                    },
                    entry: {
                      type: "object",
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
                  },
                },
              },
            },
          },
        },
      },
    },
    400: {
      description: "Invalid frequency, file extension, or file size.",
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
            required: ["success", "status", "message"],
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
            },
          },
        },
      },
    },
    403: {
      description: "PIC membership or submitter ownership is required.",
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
      description: "The requirement or period does not exist.",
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
      description:
        "The submission conflicts with existing state or version rules.",
      content: {
        "application/json": {
          schema: {
            type: "object",
            required: ["success", "status", "message"],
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
            required: ["success", "status", "message"],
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
            },
          },
        },
      },
    },
  },
};
