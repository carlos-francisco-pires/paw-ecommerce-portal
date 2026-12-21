// Express application without listen() or a database connection,
// so the tests can use it with supertest and an in-memory MongoDB.
const express = require("express");
const swaggerUi = require("swagger-ui-express");
const swaggerSpec = require("./swagger");
const cors = require("cors");
const helmet = require("helmet");
const errorHandler = require("./middleware/errorHandler");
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
// Request log; silent in the tests so their output only shows the results
if (process.env.NODE_ENV !== "test") {
  app.use(morgan("dev"));
}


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

// Must be the last middleware: every controller sends its errors here with next(err)
app.use(errorHandler);

module.exports = app;
