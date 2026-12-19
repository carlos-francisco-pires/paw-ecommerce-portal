const DeliveryMethod = require("../models/DeliveryMethod");
const Order = require("../models/Order");
const {
  METODOS_ENTREGA_DOMICILIO,
  validarTransicao,
} = require("../utils/orderStatus");

exports.listarMetodos = async (req, res, next) => {
  try {
    const metodos = await DeliveryMethod.find();
    res.json(metodos);
  } catch (err) {
    next(err);
  }
};

exports.criarMetodo = async (req, res, next) => {
  try {
    const dados = { ...req.body };
    const metodo = await DeliveryMethod.create(dados);
    res.status(201).json(metodo);
  } catch (err) {
    next(err);
  }
};

exports.atualizarMetodo = async (req, res, next) => {
  try {
    const metodo = await DeliveryMethod.findByIdAndUpdate(
      req.params.id,
      req.body,
      // runValidators: updates follow the same schema rules as creation
      { new: true, runValidators: true }
    );
    if (!metodo)
      return res.status(404).json({ message: "Método não encontrado" });
    res.json(metodo);
  } catch (err) {
    next(err);
  }
};

exports.apagarMetodo = async (req, res, next) => {
  try {
    const metodo = await DeliveryMethod.findById(req.params.id);
    if (!metodo)
      return res.status(404).json({ message: "Método não encontrado" });

    // Orders keep a reference to their delivery method
    if (await Order.exists({ metodoEntrega: metodo._id })) {
      return res.status(409).json({
        message:
          "Este método de entrega é usado em encomendas e não pode ser apagado. Desativa-o para deixar de o oferecer no checkout.",
      });
    }

    await metodo.deleteOne();
    res.json({ message: "Método removido" });
  } catch (err) {
    next(err);
  }
};

exports.listarDisponiveis = async (req, res, next) => {
  try {
    const metodosDomicilio = await DeliveryMethod.find({
      nome: { $in: METODOS_ENTREGA_DOMICILIO },
    }).select("_id");

    const encomendas = await Order.find({
      estado: "em_preparacao",
      estafeta: null,
      metodoEntrega: { $in: metodosDomicilio.map((metodo) => metodo._id) },
    })
      .populate("cliente", "nome morada telefone")
      .populate("itens.produto")
      .populate("metodoEntrega");
    res.json(encomendas);
  } catch (err) {
    next(err);
  }
};

exports.obterEntregaAtual = async (req, res, next) => {
  try {
    const encomenda = await Order.findOne({
      estafeta: req.user.id,
      estado: "em_entrega",
    })
      .populate("cliente", "nome morada telefone")
      .populate("itens.produto")
      .populate("metodoEntrega");
    res.json(encomenda);
  } catch (err) {
    next(err);
  }
};

exports.aceitarEncomenda = async (req, res, next) => {
  try {
    const verificacao = await Order.findOne({
      estafeta: req.user.id,
      estado: "em_entrega",
    });
    if (verificacao)
      return res
        .status(400)
        .json({ message: "O estafeta já tem uma encomenda ativa" });

    const encomenda = await Order.findById(req.params.id)
      .populate("itens.produto")
      .populate("metodoEntrega");
    if (!encomenda)
      return res.status(404).json({ message: "Encomenda não encontrada" });

    const erro = validarTransicao(encomenda, "em_entrega", req.user.role);
    if (erro) {
      return res.status(409).json({ message: erro });
    }

    if (encomenda.estafeta !== null) {
      return res
        .status(400)
        .json({ message: "Esta encomenda não está disponível" });
    }

    // Only one courier can take the order, even if two accept at the same time
    const aceite = await Order.findOneAndUpdate(
      { _id: encomenda._id, estado: encomenda.estado, estafeta: null },
      { $set: { estafeta: req.user.id, estado: "em_entrega" } },
      { new: true }
    )
      .populate("itens.produto")
      .populate("metodoEntrega");

    if (!aceite) {
      return res
        .status(409)
        .json({ message: "Esta encomenda já não está disponível" });
    }

    res.json(aceite);
  } catch (err) {
    next(err);
  }
};

exports.entregarEncomenda = async (req, res, next) => {
  try {
    const encomenda = await Order.findById(req.params.id).populate(
      "metodoEntrega"
    );
    if (!encomenda)
      return res.status(404).json({ message: "Encomenda não encontrada" });

    if (encomenda.estafeta?.toString() !== req.user.id) {
      return res
        .status(403)
        .json({ message: "Esta encomenda não está atribuída a ti" });
    }

    // A courier only delivers orders that are out for delivery
    if (encomenda.estado !== "em_entrega") {
      return res
        .status(409)
        .json({ message: "Esta encomenda não está em entrega" });
    }

    const erro = validarTransicao(encomenda, "entregue", req.user.role);
    if (erro) {
      return res.status(409).json({ message: erro });
    }

    encomenda.estado = "entregue";
    await encomenda.save();
    res.json(encomenda);
  } catch (err) {
    next(err);
  }
};
