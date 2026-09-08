import swaggerJsdoc from "swagger-jsdoc";
import { config } from "./env";

const options: swaggerJsdoc.Options = {
  definition: {
    openapi: "3.0.3",

    info: {
      title: "D'Orgz API",
      version: "1.0.0",
      description: "D'Orgz Backend API",
    },

    servers: [
      {
        url: config.appBaseUrl,
        description: config.isProduction
          ? "Production"
          : "Local",
      },
    ],

    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
        },
      },
    },
  },

  apis: [
    "./src/routes/*.ts",
    "./src/modules/**/*.ts",
  ],
};

export const swaggerSpec = swaggerJsdoc(options);