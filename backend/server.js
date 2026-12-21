require("dotenv").config();
const mongoose = require("mongoose");
const app = require("./app");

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
