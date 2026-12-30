// Product specifications (US27): the optional "Ficha técnica" list of
// { nome, valor } rows, sent as JSON or as a JSON string in multipart forms.
const { describe, test, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");

const { usarBaseDeDadosDeTeste, criarUtilizador } = require("./setup");
const app = require("../app");
const Category = require("../models/Category");
const Product = require("../models/Product");

usarBaseDeDadosDeTeste();

let loja, categoria;

beforeEach(async () => {
  loja = await criarUtilizador({ role: "loja" });
  categoria = await Category.create({ nome: "Periféricos" });
});

const FICHA = [
  { nome: "Ligação", valor: "Bluetooth 5.0" },
  { nome: "Peso", valor: "63 g" },
];

// Creates a product through the API with a multipart form, like the store screen
function criarComFormulario(campos) {
  const pedido = request(app)
    .post("/api/products")
    .set("Authorization", `Bearer ${loja.token}`)
    .field("ean", "5600000000999")
    .field("nome", "Rato Teste")
    .field("descricao", "Rato sem fios")
    .field("categoria", String(categoria._id))
    .field("preco", "20")
    .field("stock", "3");
  for (const [nome, valor] of Object.entries(campos)) {
    pedido.field(nome, valor);
  }
  return pedido;
}

function criarDiretamente(extra = {}) {
  return Product.create({
    ean: "5600000000888",
    nome: "Teclado Teste",
    descricao: "Teclado",
    categoria: categoria._id,
    preco: 50,
    stock: 2,
    ...extra,
  });
}

describe("Product specifications", () => {
  test("are optional and default to an empty list", async () => {
    const res = await criarComFormulario({});

    assert.equal(res.status, 201);
    assert.deepEqual(res.body.especificacoes, []);
  });

  test("are saved from a multipart form and returned by GET /api/products/:id", async () => {
    const res = await criarComFormulario({ especificacoes: JSON.stringify(FICHA) });
    assert.equal(res.status, 201);

    const detalhe = await request(app).get(`/api/products/${res.body._id}`);
    assert.equal(detalhe.status, 200);
    assert.deepEqual(detalhe.body.especificacoes, FICHA);
  });

  test("trim the name and the value", async () => {
    const res = await criarComFormulario({
      especificacoes: JSON.stringify([{ nome: "  Peso ", valor: " 63 g  " }]),
    });

    assert.equal(res.status, 201);
    assert.deepEqual(res.body.especificacoes, [{ nome: "Peso", valor: "63 g" }]);
  });

  test("reject text that is not a JSON list with 400", async () => {
    for (const especificacoes of ["não é json", '{"nome":"Peso","valor":"63 g"}']) {
      const res = await criarComFormulario({ especificacoes });

      assert.equal(res.status, 400, especificacoes);
      assert.equal(res.body.message, "Especificações inválidas");
    }
    assert.equal(await Product.countDocuments(), 0);
  });

  test("reject a row without a value with 400 and the field name", async () => {
    const res = await criarComFormulario({
      especificacoes: JSON.stringify([{ nome: "Peso" }]),
    });

    assert.equal(res.status, 400);
    assert.match(res.body.message, /especificacoes\.0\.valor é obrigatório/);
  });

  test("reject values that are too long or too many rows", async () => {
    const longo = await criarComFormulario({
      especificacoes: JSON.stringify([{ nome: "Peso", valor: "x".repeat(201) }]),
    });
    assert.equal(longo.status, 400);
    assert.match(longo.body.message, /no máximo 200 caracteres/);

    const linhas = Array.from({ length: 41 }, (_, i) => ({ nome: `Linha ${i}`, valor: "x" }));
    const demasiadas = await criarComFormulario({ especificacoes: JSON.stringify(linhas) });
    assert.equal(demasiadas.status, 400);
    assert.match(demasiadas.body.message, /no máximo 40 especificações/);
  });

  test("are replaced on update with JSON, kept when missing and cleared with []", async () => {
    const produto = await criarDiretamente({ especificacoes: FICHA });
    const editar = (corpo) =>
      request(app)
        .put(`/api/products/${produto._id}`)
        .set("Authorization", `Bearer ${loja.token}`)
        .send(corpo);

    const semCampo = await editar({ preco: 55 });
    assert.equal(semCampo.status, 200);
    assert.deepEqual(semCampo.body.especificacoes, FICHA);

    const nova = [{ nome: "Layout", valor: "Português (PT)" }];
    const substituida = await editar({ especificacoes: nova });
    assert.equal(substituida.status, 200);
    assert.deepEqual(substituida.body.especificacoes, nova);

    const vazia = await editar({ especificacoes: "[]" });
    assert.equal(vazia.status, 200);
    assert.deepEqual(vazia.body.especificacoes, []);
  });

  test("are validated on update as well", async () => {
    const produto = await criarDiretamente();

    const res = await request(app)
      .put(`/api/products/${produto._id}`)
      .set("Authorization", `Bearer ${loja.token}`)
      .send({ especificacoes: [{ valor: "sem nome" }] });

    assert.equal(res.status, 400);
    assert.match(res.body.message, /especificacoes\.0\.nome é obrigatório/);
  });
});
