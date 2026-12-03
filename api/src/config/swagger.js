import path from "node:path";
import swaggerJsdoc from "swagger-jsdoc";
import { srcRoot } from "../utils/paths.js";
import { appUrl } from "./env.js";

const swaggerOptions = {
  failOnErrors: true,
  definition: {
    openapi: "3.0.3",
    info: {
      title: "ApiCenar API",
      version: "1.0.0",
      description:
        "REST API for the ApiCenar food ordering platform with JWT authentication, data validation, file uploads, and MongoDB persistence.",
    },
    servers: [
      {
        url: appUrl,
        description: "Primary API server",
      },
    ],
    security: [{ bearerAuth: [] }],
    tags: [
      { name: "Health", description: "Service health status" },
      { name: "Auth", description: "Authentication, registration, and account recovery" },
      { name: "Account", description: "Authenticated user profile" },
      { name: "Commerce Catalog", description: "Customer commerce catalog" },
      { name: "Orders", description: "Order management" },
      { name: "Addresses", description: "Customer delivery addresses" },
      { name: "Favorites", description: "Customer favorite commerces" },
      { name: "Categories", description: "Commerce product categories" },
      { name: "Products", description: "Commerce products" },
      { name: "Admin Dashboard", description: "Administrator metrics" },
      { name: "Admin Users", description: "Administrator user management" },
      { name: "Configurations", description: "System configurations" },
      { name: "Commerce Types", description: "Commerce type management" },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
          description: "JWT access token obtained from POST /api/auth/login",
        },
      },
      schemas: {
        ErrorResponse: {
          type: "object",
          example: { message: "Resource not found" },
          properties: {
            message: { type: "string", example: "Resource not found" },
          },
        },
        ValidationErrorItem: {
          type: "object",
          example: {
            field: "email",
            message: "Email is required",
          },
          properties: {
            field: { type: "string", example: "email" },
            message: { type: "string", example: "Email is required" },
          },
        },
        ValidationErrorResponse: {
          type: "object",
          example: {
            message: "Validation failed",
            errors: [{ field: "email", message: "Email is required" }],
          },
          properties: {
            message: { type: "string", example: "Validation failed" },
            errors: {
              type: "array",
              items: { $ref: "#/components/schemas/ValidationErrorItem" },
            },
          },
        },
        BadRequestResponse: {
          oneOf: [
            { $ref: "#/components/schemas/ErrorResponse" },
            { $ref: "#/components/schemas/ValidationErrorResponse" },
          ],
          example: {
            message: "Validation failed",
            errors: [{ field: "email", message: "Email is required" }],
          },
        },
        SuccessMessageResponse: {
          type: "object",
          properties: {
            message: { type: "string" },
          },
          example: { message: "Operation completed successfully" },
        },
        PaginationMeta: {
          type: "object",
          example: {
            page: 1,
            pageSize: 10,
            total: 42,
            totalPages: 5,
          },
          properties: {
            page: { type: "integer", example: 1 },
            pageSize: { type: "integer", example: 10 },
            total: { type: "integer", example: 42 },
            totalPages: { type: "integer", example: 5 },
          },
        },
      },
    },
  },
  apis: [path.join(srcRoot, "routes", "**", "*.js").replace(/\\/g, "/")],
};

const generatedSwaggerSpec = swaggerJsdoc(swaggerOptions);

const errorResponseExamples = {
  400: {
    schema: { $ref: "#/components/schemas/BadRequestResponse" },
    examples: {
      validation: {
        summary: "Field validation failed",
        value: {
          message: "Validation failed",
          errors: [{ field: "email", message: "Email is required" }],
        },
      },
      businessRule: {
        summary: "The request violates a business rule",
        value: { message: "Invalid request" },
      },
    },
  },
  401: {
    schema: { $ref: "#/components/schemas/ErrorResponse" },
    examples: {
      unauthorized: {
        summary: "Missing or invalid access token",
        value: { message: "Unauthorized" },
      },
    },
  },
  403: {
    schema: { $ref: "#/components/schemas/ErrorResponse" },
    examples: {
      forbidden: {
        summary: "Insufficient role permissions",
        value: { message: "Forbidden: insufficient role permissions" },
      },
    },
  },
  404: {
    schema: { $ref: "#/components/schemas/ErrorResponse" },
    examples: {
      notFound: {
        summary: "The requested resource does not exist",
        value: { message: "Resource not found" },
      },
    },
  },
  409: {
    schema: { $ref: "#/components/schemas/ErrorResponse" },
    examples: {
      conflict: {
        summary: "The request conflicts with the current resource state",
        value: { message: "Resource conflict" },
      },
    },
  },
};

for (const pathItem of Object.values(generatedSwaggerSpec.paths)) {
  for (const [method, operation] of Object.entries(pathItem)) {
    if (!["get", "post", "put", "patch", "delete"].includes(method)) continue;

    for (const [statusCode, response] of Object.entries(operation.responses || {})) {
      const standardExample = errorResponseExamples[statusCode];
      if (!standardExample) continue;

      response.content ??= {};
      response.content["application/json"] ??= {};
      const mediaType = response.content["application/json"];
      mediaType.schema = standardExample.schema;
      mediaType.examples ??= standardExample.examples;
    }
  }
}

export const swaggerSpec = generatedSwaggerSpec;
export default swaggerSpec;
