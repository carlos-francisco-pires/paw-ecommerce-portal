// Shared test setup: every test file calls usarBaseDeDadosDeTeste() once.
// It starts an in-memory MongoDB (mongodb-memory-server), connects Mongoose to it
// and clears every collection between tests. The real database in .env is never
// read: dotenv is not loaded here and MONGO_URI is ignored.
process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "test-secret";

const { before, after, afterEach } = require("node:test");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");

const User = require("../models/User");

let servidor;

function usarBaseDeDadosDeTeste() {
  before(async () => {
    servidor = await MongoMemoryServer.create();
    await mongoose.connect(servidor.getUri());
  });

  afterEach(async () => {
    const colecoes = await mongoose.connection.db.collections();
    await Promise.all(colecoes.map((colecao) => colecao.deleteMany({})));
  });

  after(async () => {
    await mongoose.disconnect();
    await servidor?.stop();
  });
}

// Password used by every user created with criarUtilizador
const PASSWORD_TESTE = "Passw0rd!";

// Creates a user directly in the database and returns it with a valid token,
// so tests that are not about login do not use the rate-limited auth routes.
async function criarUtilizador({ role = "cliente", aprovado, email } = {}) {
  const user = await User.create({
    nome: `Teste ${role}`,
    email: email || `${role}-${new mongoose.Types.ObjectId()}@teste.com`,
    password: await bcrypt.hash(PASSWORD_TESTE, 4),
    morada: "Rua de Teste, 1",
    telefone: "910000000",
    role,
    ...(aprovado === undefined ? {} : { aprovado }),
  });
  const token = jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: "1h",
  });
  return { user, token };
}

module.exports = { usarBaseDeDadosDeTeste, criarUtilizador, PASSWORD_TESTE };
