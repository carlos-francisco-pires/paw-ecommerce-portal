// Order rules: server-side totals (US01), order privacy (US03) and
// stock consistency (US04).
const { describe, test, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");

const { usarBaseDeDadosDeTeste, criarUtilizador } = require("./setup");
const app = require("../app");
const Category = require("../models/Category");
const Product = require("../models/Product");
const DeliveryMethod = require("../models/DeliveryMethod");
const Order = require("../models/Order");

usarBaseDeDadosDeTeste();

// Fresh data for every test (the collections are cleared after each one)
let cliente, outroCliente, loja, portatil, rato, estafeta, levantamento;

beforeEach(async () => {
  cliente = await criarUtilizador({ role: "cliente" });
  outroCliente = await criarUtilizador({ role: "cliente" });
  loja = await criarUtilizador({ role: "loja" });

  const categoria = await Category.create({ nome: "Portáteis" });
  portatil = await Product.create({
    ean: "5600000000001",
    nome: "Portátil Teste",
    descricao: "Portátil configurável",
    categoria: categoria._id,
    preco: 800,
    stock: 5,
    configuravel: true,
    opcoesConfiguracao: [
      {
        nome: "RAM",
        valores: [
          { nome: "8GB", precoExtra: 0 },
          { nome: "16GB", precoExtra: 100 },
        ],
      },
    ],
  });
  rato = await Product.create({
    ean: "5600000000002",
    nome: "Rato Teste",
    descricao: "Rato sem fios",
    categoria: categoria._id,
    preco: 20,
    stock: 1,
  });

  estafeta = await DeliveryMethod.create({ nome: "estafeta", custo: 5 });
  levantamento = await DeliveryMethod.create({ nome: "levantamento_loja", custo: 0 });
});

function encomendar(utilizador, corpo) {
  return request(app)
    .post("/api/orders")
    .set("Authorization", `Bearer ${utilizador.token}`)
    .send(corpo);
}

function obter(utilizador, id) {
  return request(app)
    .get(`/api/orders/${id}`)
    .set("Authorization", `Bearer ${utilizador.token}`);
}

function cancelar(utilizador, id) {
  return request(app)
    .patch(`/api/orders/${id}/cancelar`)
    .set("Authorization", `Bearer ${utilizador.token}`);
}

async function stockDe(produto) {
  return (await Product.findById(produto._id)).stock;
}

describe("US01 - Totals come from the server", () => {
  test("total, unit prices and delivery cost sent by the client are ignored", async () => {
    const res = await encomendar(cliente, {
      itens: [
        {
          produtoId: portatil._id,
          quantidade: 2,
          configuracaoEscolhida: [{ nome: "RAM", valorEscolhido: "16GB" }],
          precoUnitario: 1,
        },
        { produtoId: rato._id, quantidade: 1 },
      ],
      metodoEntrega: estafeta._id,
      total: 1,
      custoEntrega: 0,
    });

    assert.equal(res.status, 201);
    // (800 + 100) x 2 + 20 x 1 + 5 delivery
    assert.equal(res.body.total, 1825, "the total must be calculated from the database prices");
    assert.equal(res.body.custoEntrega, 5, "the delivery cost must come from the delivery method");
    assert.equal(res.body.itens[0].precoUnitario, 900, "the unit price must include the option's extra price");
  });

  test("an inactive delivery method is rejected", async () => {
    await DeliveryMethod.updateOne({ _id: estafeta._id }, { ativo: false });

    const res = await encomendar(cliente, {
      itens: [{ produtoId: rato._id, quantidade: 1 }],
      metodoEntrega: estafeta._id,
    });

    assert.equal(res.status, 400);
    assert.equal(await stockDe(rato), 1, "a rejected order must not change the stock");
  });

  test("a configuration option that does not exist is rejected", async () => {
    const res = await encomendar(cliente, {
      itens: [
        {
          produtoId: portatil._id,
          quantidade: 1,
          configuracaoEscolhida: [{ nome: "RAM", valorEscolhido: "64GB" }],
        },
      ],
      metodoEntrega: levantamento._id,
    });

    assert.equal(res.status, 400, "only option values saved in the product can be ordered");
  });

  for (const quantidade of [0, -1, 1.5, "2"]) {
    test(`quantity ${JSON.stringify(quantidade)} is rejected and the stock is unchanged`, async () => {
      const res = await encomendar(cliente, {
        itens: [{ produtoId: portatil._id, quantidade }],
        metodoEntrega: levantamento._id,
      });

      assert.equal(res.status, 400, "quantities must be whole numbers greater than or equal to 1");
      assert.equal(await stockDe(portatil), 5);
    });
  }

  test("an order without items is rejected", async () => {
    const res = await encomendar(cliente, { itens: [], metodoEntrega: levantamento._id });

    assert.equal(res.status, 400);
  });
});

describe("US03 - Order privacy", () => {
  let encomendaId;

  beforeEach(async () => {
    const res = await encomendar(cliente, {
      itens: [{ produtoId: rato._id, quantidade: 1 }],
      metodoEntrega: levantamento._id,
    });
    encomendaId = res.body._id;
  });

  test("the owner can read their order", async () => {
    const res = await obter(cliente, encomendaId);

    assert.equal(res.status, 200);
  });

  test("another customer cannot read the order", async () => {
    const res = await obter(outroCliente, encomendaId);

    assert.equal(res.status, 403, "a customer must not read other customers' orders");
    assert.equal(res.body.total, undefined, "no order data may be returned");
  });

  test("store staff can read any order", async () => {
    const res = await obter(loja, encomendaId);

    assert.equal(res.status, 200);
  });

  test("a customer's order list only has their own orders", async () => {
    const res = await request(app)
      .get("/api/orders/minhas")
      .set("Authorization", `Bearer ${outroCliente.token}`);

    assert.equal(res.status, 200);
    assert.equal(res.body.length, 0, "the list must not include other customers' orders");
  });

  test("an invalid order id gets 400 instead of a server error", async () => {
    const res = await obter(cliente, "id-invalido");

    assert.equal(res.status, 400);
  });
});

describe("US04 - Stock stays consistent", () => {
  test("placing an order decrements the stock of each item", async () => {
    const res = await encomendar(cliente, {
      itens: [
        { produtoId: portatil._id, quantidade: 2 },
        { produtoId: rato._id, quantidade: 1 },
      ],
      metodoEntrega: levantamento._id,
    });

    assert.equal(res.status, 201);
    assert.equal(await stockDe(portatil), 3);
    assert.equal(await stockDe(rato), 0);
  });

  test("an order for more than the stock is rejected", async () => {
    const res = await encomendar(cliente, {
      itens: [{ produtoId: rato._id, quantidade: 2 }],
      metodoEntrega: levantamento._id,
    });

    assert.equal(res.status, 400);
    assert.equal(await stockDe(rato), 1, "the stock must never go below what was available");
  });

  test("when one item has no stock, the stock already reserved for the others is given back", async () => {
    const res = await encomendar(cliente, {
      itens: [
        { produtoId: portatil._id, quantidade: 2 },
        { produtoId: rato._id, quantidade: 5 },
      ],
      metodoEntrega: levantamento._id,
    });

    assert.equal(res.status, 400);
    assert.equal(await stockDe(portatil), 5, "a failed order must roll back the stock of every item");
    assert.equal(await Order.countDocuments(), 0, "a failed order must not be saved");
  });

  test("cancelling an order restores the stock", async () => {
    const criada = await encomendar(cliente, {
      itens: [{ produtoId: portatil._id, quantidade: 2 }],
      metodoEntrega: levantamento._id,
    });

    const res = await cancelar(cliente, criada.body._id);

    assert.equal(res.status, 200);
    assert.equal(res.body.estado, "cancelada");
    assert.equal(await stockDe(portatil), 5, "cancelling must give back the stock of every item");
  });

  test("cancelling twice does not restore the stock twice", async () => {
    const criada = await encomendar(cliente, {
      itens: [{ produtoId: portatil._id, quantidade: 2 }],
      metodoEntrega: levantamento._id,
    });

    await cancelar(cliente, criada.body._id);
    const segunda = await cancelar(cliente, criada.body._id);

    assert.equal(segunda.status, 409);
    assert.equal(await stockDe(portatil), 5, "a cancelled order must not restore the stock again");
  });

  test("another customer cannot cancel the order", async () => {
    const criada = await encomendar(cliente, {
      itens: [{ produtoId: portatil._id, quantidade: 2 }],
      metodoEntrega: levantamento._id,
    });

    const res = await cancelar(outroCliente, criada.body._id);

    assert.equal(res.status, 403);
    assert.equal(await stockDe(portatil), 3, "the stock must stay reserved for the owner's order");
  });

  test("an order confirmed more than 10 minutes ago can no longer be cancelled", async () => {
    const criada = await encomendar(cliente, {
      itens: [{ produtoId: portatil._id, quantidade: 1 }],
      metodoEntrega: levantamento._id,
    });
    await Order.updateOne(
      { _id: criada.body._id },
      { estado: "confirmada", dataConfirmacao: new Date(Date.now() - 11 * 60 * 1000) }
    );

    const res = await cancelar(cliente, criada.body._id);

    assert.equal(res.status, 400, "the customer can only cancel up to 10 minutes after the confirmation");
    assert.equal(await stockDe(portatil), 4);
  });
});
