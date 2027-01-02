const mongoose = require("mongoose");
const Order = require("../models/Order");
const User = require("../models/User");
const Product = require("../models/Product");

// Products with this many units or fewer show in the store's low-stock warning
const LIMITE_STOCK_BAIXO = 5;

exports.dashboardAdmin = async (req, res, next) => {
  try {
    const numUtilizadores = await User.countDocuments();
    const totalEncomendas = await Order.countDocuments();

    res.json({ numUtilizadores, totalEncomendas });
  } catch (err) {
    next(err);
  }
};

exports.dashboardLoja = async (req, res, next) => {
  try {
    const numEncomendas = await Order.countDocuments();

    const produtosMaisVendidos = await Order.aggregate([
      // A cancelled order gave its stock back, so it is not a sale
      { $match: { estado: { $ne: "cancelada" } } },
      { $unwind: "$itens" },
      {
        $group: {
          _id: "$itens.produto",
          totalVendido: { $sum: "$itens.quantidade" },
        },
      },
      { $sort: { totalVendido: -1 } },
      { $limit: 5 },
      {
        $lookup: {
          from: "products",
          localField: "_id",
          foreignField: "_id",
          as: "produto",
        },
      },
      { $unwind: "$produto" },
      {
        $project: {
          _id: 0,
          nome: "$produto.nome",
          totalVendido: 1,
        },
      },
    ]);

    // Only the fields the warning needs, lowest stock first
    const stockBaixo = await Product.find({ stock: { $lte: LIMITE_STOCK_BAIXO } })
      .select("nome stock")
      .sort({ stock: 1, nome: 1 });

    res.json({ numEncomendas, produtosMaisVendidos, stockBaixo });
  } catch (err) {
    next(err);
  }
};

exports.dashboardCliente = async (req, res, next) => {
  try {
    const clienteId = new mongoose.Types.ObjectId(req.user.id);

    const numEncomendas = await Order.countDocuments({ cliente: clienteId });

    const produtosMaisComprados = await Order.aggregate([
      { $match: { cliente: clienteId } },
      { $unwind: "$itens" },
      {
        $group: {
          _id: "$itens.produto",
          totalComprado: { $sum: "$itens.quantidade" },
        },
      },
      { $sort: { totalComprado: -1 } },
      { $limit: 5 },
      {
        $lookup: {
          from: "products",
          localField: "_id",
          foreignField: "_id",
          as: "produto",
        },
      },
      { $unwind: "$produto" },
      {
        $project: {
          _id: 0,
          nome: "$produto.nome",
          totalComprado: 1,
        },
      },
    ]);

    res.json({ numEncomendas, produtosMaisComprados });
  } catch (err) {
    next(err);
  }
};

exports.dashboardEstafeta = async (req, res, next) => {
  try {
    const numEntregas = await Order.countDocuments({
      estafeta: req.user.id,
      estado: "entregue",
    });

    const encomendasEntregues = await Order.find({
      estafeta: req.user.id,
      estado: "entregue",
    });

    let valorAReceber = 0;
    for (const encomenda of encomendasEntregues) {
      valorAReceber += encomenda.custoEntrega;
    }

    res.json({ numEntregas, valorAReceber });
  } catch (err) {
    next(err);
  }
};
