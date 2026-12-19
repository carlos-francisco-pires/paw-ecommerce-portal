const mongoose = require("mongoose");
const Order = require("../models/Order");
const Product = require("../models/Product");
const DeliveryMethod = require("../models/DeliveryMethod");
const {
  ESTADOS_DEFINIDOS_PELA_LOJA,
  podeTransitar,
  validarTransicao,
} = require("../utils/orderStatus");

exports.listarEncomendas = async (req, res, next) => {
  try {
    // Only the name and email of the customer: never the password hash
    const encomendas = await Order.find()
      .populate("cliente", "nome email")
      .populate("itens.produto")
      .populate("metodoEntrega");
    res.json(encomendas);
  } catch (err) {
    next(err);
  }
};

exports.listarMinhasEncomendas = async (req, res, next) => {
  try {
    const encomendas = await Order.find({ cliente: req.user.id })
      .populate("itens.produto")
      .populate("metodoEntrega");
    res.json(encomendas);
  } catch (err) {
    next(err);
  }
};

exports.criarEncomenda = async (req, res, next) => {
  try {
    const clienteId = req.user.id;
    // custoEntrega is ignored on purpose: the delivery cost always comes from the database
    const { itens, metodoEntrega } = req.body;

    // Validate the items before any database work or stock change
    if (!Array.isArray(itens) || itens.length === 0) {
      return res
        .status(400)
        .json({ message: "A encomenda tem de ter pelo menos um item" });
    }

    for (let i = 0; i < itens.length; i++) {
      const item = itens[i];
      if (!item || !mongoose.isValidObjectId(item.produtoId)) {
        return res.status(400).json({
          message: `Item ${i + 1}: o ID do produto é inválido`,
        });
      }
      if (!Number.isInteger(item.quantidade) || item.quantidade < 1) {
        return res.status(400).json({
          message: `Item ${i + 1} (produto ${item?.produtoId}): a quantidade tem de ser um número inteiro maior ou igual a 1`,
        });
      }
    }

    // Validate the delivery method before touching any stock
    if (!mongoose.isValidObjectId(metodoEntrega)) {
      return res.status(400).json({ message: "Método de entrega inválido" });
    }

    const metodo = await DeliveryMethod.findById(metodoEntrega);

    if (!metodo || !metodo.ativo) {
      return res
        .status(400)
        .json({ message: "Método de entrega inexistente ou inativo" });
    }

    const custoEntrega = metodo.custo;

    const itensProcessados = [];
    for (const item of itens) {
      const produto = await Product.findById(item.produtoId);

      if (!produto) {
        return res
          .status(404)
          .json({ message: `Produto ${item.produtoId} não encontrado` });
      }

      let precoUnidade = produto.preco;

      // A missing configuration is treated as an empty list
      const escolhas = item.configuracaoEscolhida ?? [];
      if (!Array.isArray(escolhas)) {
        return res.status(400).json({
          message: `Produto ${produto.nome}: a configuração escolhida tem de ser uma lista`,
        });
      }

      const configuracaoValidada = [];

      if (produto.configuravel) {
        for (const escolha of escolhas) {
          const encontraOpcao = produto.opcoesConfiguracao.find(
            (opcao) => opcao.nome === escolha?.nome
          );
          if (!encontraOpcao) {
            return res.status(400).json({
              message: `Produto ${produto.nome}: a opção "${escolha?.nome}" não existe`,
            });
          }

          const encontraValor = encontraOpcao.valores.find(
            (valor) => valor.nome === escolha.valorEscolhido
          );
          if (!encontraValor) {
            return res.status(400).json({
              message: `Produto ${produto.nome}: o valor "${escolha.valorEscolhido}" não existe na opção "${encontraOpcao.nome}"`,
            });
          }

          precoUnidade += encontraValor.precoExtra;
          configuracaoValidada.push({
            nome: encontraOpcao.nome,
            valorEscolhido: encontraValor.nome,
          });
        }
      }

      itensProcessados.push({
        produto: produto._id,
        quantidade: item.quantidade,
        // Only options validated against the product are saved
        configuracaoEscolhida: configuracaoValidada,
        precoUnitario: precoUnidade,
      });
    }

    let total = 0;
    // Items whose stock was already reserved, to give it back if the order fails
    const reservados = [];

    const devolverStockReservado = async () => {
      for (const reservado of reservados) {
        await Product.updateOne(
          { _id: reservado.produto },
          { $inc: { stock: reservado.quantidade } }
        );
      }
    };

    for (const itemProcessado of itensProcessados) {
      // Check and decrement in one atomic operation: the update only matches
      // while there is enough stock, so simultaneous orders cannot oversell
      const reservado = await Product.findOneAndUpdate(
        {
          _id: itemProcessado.produto,
          stock: { $gte: itemProcessado.quantidade },
        },
        { $inc: { stock: -itemProcessado.quantidade } },
        { new: true }
      );

      if (!reservado) {
        await devolverStockReservado();
        return res.status(400).json({
          message: `Produto ${itemProcessado.produto} não tem stock suficiente`,
        });
      }

      reservados.push(itemProcessado);
      total += itemProcessado.precoUnitario * itemProcessado.quantidade;
    }

    total += custoEntrega;

    let encomenda;
    try {
      encomenda = await Order.create({
        cliente: clienteId,
        itens: itensProcessados,
        total,
        metodoEntrega: metodo._id,
        custoEntrega,
      });
    } catch (err) {
      // The order was not saved, so the reserved stock must not stay taken
      await devolverStockReservado();
      throw err;
    }

    res.status(201).json(encomenda);
  } catch (err) {
    next(err);
  }
};

exports.confirmarEncomenda = async (req, res, next) => {
  try {
    const encomenda = await Order.findById(req.params.id);

    if (!encomenda) {
      return res.status(404).json({ message: "Encomenda não encontrada" });
    }

    if (!podeTransitar(encomenda.estado, "confirmada")) {
      return res
        .status(409)
        .json({ message: "Esta encomenda já não está pendente" });
    }

    encomenda.estado = "confirmada";
    encomenda.dataConfirmacao = new Date();
    await encomenda.save();
    res.json(encomenda);
  } catch (err) {
    next(err);
  }
};

exports.cancelarEncomenda = async (req, res, next) => {
  try {
    const encomenda = await Order.findById(req.params.id);

    if (!encomenda) {
      return res.status(404).json({ message: "Encomenda não encontrada" });
    }

    if (encomenda.cliente.toString() !== req.user.id) {
      return res
        .status(403)
        .json({ message: "Não podes cancelar uma encomenda que não é tua" });
    }

    if (!podeTransitar(encomenda.estado, "cancelada")) {
      return res
        .status(409)
        .json({ message: "O estado da encomenda não permite cancelar" });
    }

    if (encomenda.estado === "confirmada") {
      const dezMinutosEmMs = 10 * 60 * 1000;
      const tempoPassado =
        Date.now() - new Date(encomenda.dataConfirmacao).getTime();

      if (tempoPassado > dezMinutosEmMs) {
        return res
          .status(400)
          .json({ message: "Já se passaram mais de 10 minutos" });
      }
    }

    // Change the state only if nobody changed it meanwhile, so that two
    // simultaneous cancellations cannot restore the stock twice
    const cancelada = await Order.findOneAndUpdate(
      { _id: encomenda._id, estado: encomenda.estado },
      { $set: { estado: "cancelada" } },
      { new: true }
    );

    if (!cancelada) {
      return res
        .status(409)
        .json({ message: "O estado da encomenda mudou entretanto, tenta de novo" });
    }

    // Give back the stock of every item
    for (const item of cancelada.itens) {
      await Product.updateOne(
        { _id: item.produto },
        { $inc: { stock: item.quantidade } }
      );
    }

    return res.json(cancelada);
  } catch (err) {
    next(err);
  }
};

// Store Staff and the Administrator move an order to another status.
// Allowed changes come from the shared map in utils/orderStatus.js.
exports.atualizarEstado = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "ID de encomenda inválido" });
    }

    const { estado } = req.body;
    if (!ESTADOS_DEFINIDOS_PELA_LOJA.includes(estado)) {
      return res.status(400).json({
        message: `Estado inválido. A loja só pode definir: ${ESTADOS_DEFINIDOS_PELA_LOJA.join(", ")}`,
      });
    }

    const encomenda = await Order.findById(req.params.id).populate(
      "metodoEntrega"
    );
    if (!encomenda) {
      return res.status(404).json({ message: "Encomenda não encontrada" });
    }

    const erro = validarTransicao(encomenda, estado, req.user.role);
    if (erro) {
      return res.status(409).json({ message: erro });
    }

    const alteracoes = { estado };
    if (estado === "confirmada") {
      alteracoes.dataConfirmacao = new Date();
    }

    // Only update if nobody changed the status meanwhile
    const atualizada = await Order.findOneAndUpdate(
      { _id: encomenda._id, estado: encomenda.estado },
      { $set: alteracoes },
      { new: true }
    )
      .populate("cliente", "nome email")
      .populate("itens.produto")
      .populate("metodoEntrega");

    if (!atualizada) {
      return res
        .status(409)
        .json({ message: "O estado da encomenda mudou entretanto, tenta de novo" });
    }

    res.json(atualizada);
  } catch (err) {
    next(err);
  }
};

exports.obterEncomenda = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "ID de encomenda inválido" });
    }

    const compra = await Order.findById(req.params.id)
      .populate("itens.produto")
      .populate("metodoEntrega");
    if (!compra)
      return res.status(404).json({ message: "Compra não encontrada" });

    // Only the owner, store staff and admins may see an order (prevents IDOR)
    const isOwner = compra.cliente.toString() === req.user.id;
    const isStaff = ["loja", "admin"].includes(req.user.role);
    if (!isOwner && !isStaff) {
      return res
        .status(403)
        .json({ message: "Não tens permissão para ver esta encomenda" });
    }

    res.json(compra);
  } catch (err) {
    next(err);
  }
};
