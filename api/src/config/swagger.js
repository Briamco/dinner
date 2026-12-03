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
        "API RESTful para la plataforma de pedidos de comida ApiCenar con autenticación JWT, validación de datos, carga de archivos y persistencia en MongoDB.",
    },
    servers: [
      {
        url: appUrl,
        description: "Servidor principal",
      },
    ],
    security: [{ bearerAuth: [] }],
    tags: [
      { name: "Health", description: "Estado del servicio" },
      { name: "Auth", description: "Autenticación, registro y recuperación" },
      { name: "Account", description: "Perfil del usuario autenticado" },
      { name: "Commerce Catalog", description: "Catálogo público para clientes" },
      { name: "Orders", description: "Gestión de pedidos" },
      { name: "Addresses", description: "Direcciones de entrega del cliente" },
      { name: "Favorites", description: "Comercios favoritos del cliente" },
      { name: "Categories", description: "Categorías de productos del comercio" },
      { name: "Products", description: "Productos del comercio" },
      { name: "Admin Dashboard", description: "Indicadores del administrador" },
      { name: "Admin Users", description: "Gestión de usuarios por administrador" },
      { name: "Configurations", description: "Configuraciones del sistema" },
      { name: "Commerce Types", description: "Tipos de comercio" },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
          description: "Token JWT obtenido en POST /api/auth/login",
        },
      },
      schemas: {
        ErrorResponse: {
          type: "object",
          properties: {
            message: { type: "string", example: "Resource not found" },
          },
        },
        ValidationErrorItem: {
          type: "object",
          properties: {
            field: { type: "string", example: "email" },
            message: { type: "string", example: "Email is required" },
          },
        },
        ValidationErrorResponse: {
          type: "object",
          properties: {
            message: { type: "string", example: "Validation failed" },
            errors: {
              type: "array",
              items: { $ref: "#/components/schemas/ValidationErrorItem" },
            },
          },
        },
        PaginationMeta: {
          type: "object",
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

export const swaggerSpec = await Promise.resolve(swaggerJsdoc(swaggerOptions));
export default swaggerSpec;
