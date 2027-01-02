// Store dashboard (US31): low-stock warning of the store orders panel.
const { describe, test, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");

const { usarBaseDeDadosDeTeste, criarUtilizador } = require("./setup");
const app = require("../app");
const Category = require("../models/Category");
const Product = require("../models/Product");

usarBaseDeDadosDeTeste();

let loja, cliente;

beforeEach(async () => {
  loja = await criarUtilizador({ role: "loja" });
  cliente = await criarUtilizador({ role: "cliente" });

  const categoria = await Category.create({ nome: "Periféricos" });
  const produto = (ean, nome, stock) =>
    Product.create({ ean, nome, descricao: nome, categoria: categoria._id, preco: 10, stock });

  await produto("5600000000011", "Teclado 75%", 3);
  await produto("5600000000012", "Monitor 24\"", 0);
  await produto("5600000000013", "Rato", 5);
  await produto("5600000000014", "SSD", 6);
});

function verDashboardLoja(utilizador) {
  return request(app)
    .get("/api/dashboard/loja")
    .set("Authorization", `Bearer ${utilizador.token}`);
}

describe("US31 - Low-stock warning", () => {
  test("lists the products with 5 or fewer units, lowest stock first", async () => {
    const resposta = await verDashboardLoja(loja);

    assert.equal(resposta.status, 200);
    assert.deepEqual(
      resposta.body.stockBaixo.map((p) => [p.nome, p.stock]),
      [
        ['Monitor 24"', 0],
        ["Teclado 75%", 3],
        ["Rato", 5],
      ]
    );
    // The id is sent so the panel can link to the product's edit form
    assert.ok(resposta.body.stockBaixo.every((p) => typeof p._id === "string"));
  });

  test("is only for Store Staff and the Administrator", async () => {
    const resposta = await verDashboardLoja(cliente);
    assert.equal(resposta.status, 403);
  });
});
