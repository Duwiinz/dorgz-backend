import swaggerJsdoc from "swagger-jsdoc";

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
        url:
          process.env.APP_BASE_URL ??
          "http://localhost:3000",
        description: process.env.APP_BASE_URL
          ? "Render"
          : "Local",
      },
    ],
  },

  apis: [
    "./src/routes/*.ts",
    "./src/modules/**/*.ts",
  ],
};

export const swaggerSpec = swaggerJsdoc(options);