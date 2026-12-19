const swaggerJSDoc = require("swagger-jsdoc");

const options = {
  definition: {
    openapi: "3.0.0",
    info: {
      title: "API PAW",
      version: "1.0.0",
      description:
        "loja de informática. Todos os erros têm o formato do esquema Erro: " +
        "400 para dados inválidos (validação, IDs mal formados, JSON inválido), " +
        "409 para valores duplicados ou conflitos e 500 com uma mensagem genérica " +
        "(os detalhes ficam só no log do servidor).",
    },
    servers: [{ url: "http://localhost:3000" }],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
        },
      },
      schemas: {
        // Shape of every error response (see middleware/errorHandler.js)
        Erro: {
          type: "object",
          properties: {
            message: {
              type: "string",
              example: "Dados inválidos: O campo nome é obrigatório",
            },
            erros: {
              type: "array",
              description: "Só nos erros de validação: um elemento por campo",
              items: {
                type: "object",
                properties: {
                  campo: { type: "string", example: "nome" },
                  mensagem: {
                    type: "string",
                    example: "O campo nome é obrigatório",
                  },
                },
              },
            },
          },
        },
      },
    },
  },
  apis: ["./routes/*.js"],
};

const swaggerSpec = swaggerJSDoc(options);

module.exports = swaggerSpec;
