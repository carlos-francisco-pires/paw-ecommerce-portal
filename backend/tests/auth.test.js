// Authentication and courier approval rules (US02).
// The auth routes are rate limited (10 requests per IP every 15 minutes on
// each route), so this file keeps below 10 register and 10 login calls.
const { describe, test } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const jwt = require("jsonwebtoken");

const { usarBaseDeDadosDeTeste, criarUtilizador, PASSWORD_TESTE } = require("./setup");
const app = require("../app");
const User = require("../models/User");

usarBaseDeDadosDeTeste();

const novoCliente = {
  nome: "Cliente Teste",
  email: "cliente@teste.com",
  password: "Passw0rd!",
  morada: "Rua do Cliente, 10",
  telefone: "910000001",
};

const novoEstafeta = { ...novoCliente, email: "estafeta@teste.com", role: "estafeta" };

describe("Register", () => {
  test("a new customer gets a token and the password is stored hashed", async () => {
    const res = await request(app).post("/api/auth/register").send(novoCliente);

    assert.equal(res.status, 201);
    assert.ok(res.body.token, "a customer must receive a token after registering");
    assert.equal(res.body.user.role, "cliente");

    const guardado = await User.findOne({ email: novoCliente.email });
    assert.notEqual(guardado.password, novoCliente.password, "passwords must never be stored in plain text");
  });

  test("nobody can register as admin or store staff: the role falls back to cliente", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({ ...novoCliente, role: "admin" });

    assert.equal(res.status, 201);
    assert.equal(res.body.user.role, "cliente", "the register route must not create admins");
  });

  test("a password shorter than 8 characters is rejected", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({ ...novoCliente, password: "curta" });

    assert.equal(res.status, 400);
  });

  test("an email that is already registered is rejected with 409", async () => {
    await criarUtilizador({ email: novoCliente.email });

    const res = await request(app).post("/api/auth/register").send(novoCliente);

    assert.equal(res.status, 409);
  });
});

describe("Login", () => {
  test("valid credentials return a token with the user's id and role", async () => {
    const { user } = await criarUtilizador({ email: "login@teste.com" });

    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: "login@teste.com", password: PASSWORD_TESTE });

    assert.equal(res.status, 200);
    assert.ok(res.body.token, "a valid login must return a token");
    const payload = jwt.verify(res.body.token, process.env.JWT_SECRET);
    assert.equal(payload.id, user._id.toString());
    assert.equal(payload.role, "cliente");
  });

  test("a wrong password is rejected with 401 and no token", async () => {
    await criarUtilizador({ email: "login@teste.com" });

    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: "login@teste.com", password: "PasswordErrada1" });

    assert.equal(res.status, 401);
    assert.equal(res.body.token, undefined);
  });

  test("an unknown email gets the same 401 as a wrong password", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: "ninguem@teste.com", password: PASSWORD_TESTE });

    assert.equal(res.status, 401);
  });
});

describe("US02 - Courier approval", () => {
  test("a new courier gets no token and waits for approval", async () => {
    const res = await request(app).post("/api/auth/register").send(novoEstafeta);

    assert.equal(res.status, 201);
    assert.equal(res.body.token, undefined, "an unapproved courier must not receive a token");
    assert.equal(res.body.aguardaAprovacao, true);
    assert.equal(res.body.user.aprovado, false);
  });

  test("an unapproved courier cannot log in", async () => {
    await criarUtilizador({ role: "estafeta", email: "estafeta@teste.com" });

    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: "estafeta@teste.com", password: PASSWORD_TESTE });

    assert.equal(res.status, 403, "unapproved couriers must be rejected at login");
    assert.equal(res.body.token, undefined);
  });

  test("an unapproved courier with a token cannot use the courier routes", async () => {
    // e.g. a token issued before the approval was revoked
    const { token } = await criarUtilizador({ role: "estafeta", aprovado: false });

    const disponiveis = await request(app)
      .get("/api/deliveries/disponiveis")
      .set("Authorization", `Bearer ${token}`);
    const atual = await request(app)
      .get("/api/deliveries/minha-atual")
      .set("Authorization", `Bearer ${token}`);

    assert.equal(disponiveis.status, 403, "the approval must be checked on every courier request");
    assert.equal(atual.status, 403, "the approval must be checked on every courier request");
  });

  test("after the admin approves the courier, login and the courier routes work", async () => {
    const { token: tokenAdmin } = await criarUtilizador({ role: "admin" });
    const { user: estafeta } = await criarUtilizador({
      role: "estafeta",
      email: "estafeta@teste.com",
    });

    const aprovacao = await request(app)
      .patch(`/api/users/${estafeta._id}/aprovar`)
      .set("Authorization", `Bearer ${tokenAdmin}`);
    assert.equal(aprovacao.status, 200);

    const login = await request(app)
      .post("/api/auth/login")
      .send({ email: "estafeta@teste.com", password: PASSWORD_TESTE });
    assert.equal(login.status, 200, "an approved courier must be able to log in");

    const disponiveis = await request(app)
      .get("/api/deliveries/disponiveis")
      .set("Authorization", `Bearer ${login.body.token}`);
    assert.equal(disponiveis.status, 200);
  });

  test("only the admin can approve couriers", async () => {
    const { token: tokenLoja } = await criarUtilizador({ role: "loja" });
    const { user: estafeta } = await criarUtilizador({ role: "estafeta" });

    const res = await request(app)
      .patch(`/api/users/${estafeta._id}/aprovar`)
      .set("Authorization", `Bearer ${tokenLoja}`);

    assert.equal(res.status, 403);
    const guardado = await User.findById(estafeta._id);
    assert.equal(guardado.aprovado, false, "a store user must not approve couriers");
  });
});

describe("Role checks", () => {
  test("requests without a token or with an invalid token get 401", async () => {
    const semToken = await request(app).get("/api/orders/minhas");
    const tokenInvalido = await request(app)
      .get("/api/orders/minhas")
      .set("Authorization", "Bearer token-inventado");

    assert.equal(semToken.status, 401);
    assert.equal(tokenInvalido.status, 401);
  });

  test("a customer cannot use admin, store or courier routes", async () => {
    const { token } = await criarUtilizador({ role: "cliente" });
    const comToken = (pedido) => pedido.set("Authorization", `Bearer ${token}`);

    const utilizadores = await comToken(request(app).get("/api/users"));
    const encomendas = await comToken(request(app).get("/api/orders"));
    const entregas = await comToken(request(app).get("/api/deliveries/disponiveis"));

    assert.equal(utilizadores.status, 403, "only the admin lists users");
    assert.equal(encomendas.status, 403, "only store staff and the admin list all orders");
    assert.equal(entregas.status, 403, "only couriers see the available deliveries");
  });
});
