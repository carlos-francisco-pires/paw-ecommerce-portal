require("dotenv").config();
const express = require("express");

const swaggerUi = require("swagger-ui-express");
const swaggerSpec = require("./swagger");
const mongoose = require("mongoose");
const cors = require("cors");
const helmet = require("helmet");
const multer = require("multer");
const { TAMANHO_MAXIMO_MB } = require("./middleware/upload");
const morgan = require("morgan");
const path = require("path");

//cria o express
const app = express();

//middlewares
// Security headers (X-Content-Type-Options, X-Frame-Options, HSTS, ...).
// crossOriginResourcePolicy allows the Angular app (another origin) to load
// product images from /uploads.
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
  })
);
// Only the Angular app may call the API from a browser.
// Defaults to the local dev server when FRONTEND_URL is not set.
app.use(cors({ origin: process.env.FRONTEND_URL || "http://localhost:4200" }));
app.use(express.json());
app.use(morgan("dev"));


app.use("/uploads", express.static(path.join(__dirname, "uploads")));

//liga as rotas
app.use("/api/auth", require("./routes/auth"));
app.use("/api/products", require("./routes/products"));
app.use("/api/categories", require("./routes/categories"));
app.use("/api/orders", require("./routes/orders"));
app.use("/api/users", require("./routes/users"));
app.use("/api/deliveries", require("./routes/deliveries"));
app.use("/api/store", require("./routes/store"));
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));
app.use("/api/dashboard", require("./routes/dashboard"));

app.get("/", (req, res) => {
  res.json({ message: "API PAW e-commerce a funcionar" });
});

app.use((err, req, res, next) => {
  // Malformed ObjectIds (e.g. /api/products/abc) are a client error, not a crash
  if (err.name === "CastError") {
    const campo = err.path && err.path !== "_id" ? ` (${err.path})` : "";
    return res.status(400).json({ message: `ID inválido${campo}` });
  }

  // Upload errors (file too large, too many files, ...) are client errors
  if (err instanceof multer.MulterError) {
    const mensagem =
      err.code === "LIMIT_FILE_SIZE"
        ? `O ficheiro é demasiado grande (máximo ${TAMANHO_MAXIMO_MB} MB)`
        : `Erro no upload: ${err.message}`;
    return res.status(400).json({ message: mensagem });
  }

  const status = err.status || 500;
  if (status >= 500) console.error(err.stack);
  res
    .status(status)
    .json({ message: err.message || "Erro interno do servidor" });
});

const PORT = process.env.PORT || 3000;

//ligar ao MongoDB
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log("Ligado ao MongoDB");
    app.listen(PORT, () =>
      console.log(`Servidor a correr em http://localhost:${PORT}`)
    );
  })
  .catch((err) => {
    console.error("Erro ao ligar ao MongoDB:", err.message);
    process.exit(1);
  });
