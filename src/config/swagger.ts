import path from "path";
import swaggerJsdoc from "swagger-jsdoc";
import { config } from "./env";

const ext = __filename.endsWith(".ts") ? "ts" : "js";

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
    path.join(__dirname, `../routes/*.${ext}`).replace(/\\/g, "/"),
    path.join(__dirname, `../modules/**/*.${ext}`).replace(/\\/g, "/"),
  ],
};

export const swaggerSpec = swaggerJsdoc(options);