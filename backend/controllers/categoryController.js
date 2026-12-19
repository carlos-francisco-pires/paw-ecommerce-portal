const Category = require("../models/Category");
const Product = require("../models/Product");

exports.listarCategorias = async (req, res, next) => {
  try {
    const categorias = await Category.find().populate("categoriaPai");
    res.json(categorias);
  } catch (err) {
    next(err);
  }
};

exports.obterCategoria = async (req, res, next) => {
  try {
    const categoria = await Category.findById(req.params.id).populate(
      "categoriaPai"
    );
    if (!categoria)
      return res.status(404).json({ message: "Categoria não encontrada" });
    res.json(categoria);
  } catch (err) {
    next(err);
  }
};

exports.criarCategoria = async (req, res, next) => {
  try {
    const dados = { ...req.body };
    const categoria = await Category.create(dados);
    res.status(201).json(categoria);
  } catch (err) {
    next(err);
  }
};

exports.atualizarCategoria = async (req, res, next) => {
  try {
    const categoria = await Category.findByIdAndUpdate(
      req.params.id,
      req.body,
      // runValidators: updates follow the same schema rules as creation
      { new: true, runValidators: true }
    );
    if (!categoria)
      return res.status(404).json({ message: "Categoria não encontrada" });
    res.json(categoria);
  } catch (err) {
    next(err);
  }
};

exports.apagarCategoria = async (req, res, next) => {
  try {
    const categoria = await Category.findById(req.params.id);
    if (!categoria)
      return res.status(404).json({ message: "Categoria não encontrada" });

    // Deleting a category in use would leave products or subcategories
    // pointing to a category that no longer exists
    if (await Product.exists({ categoria: categoria._id })) {
      return res.status(409).json({
        message:
          "Esta categoria tem produtos e não pode ser apagada. Muda os produtos para outra categoria primeiro.",
      });
    }
    if (await Category.exists({ categoriaPai: categoria._id })) {
      return res.status(409).json({
        message:
          "Esta categoria tem subcategorias e não pode ser apagada. Apaga ou muda as subcategorias primeiro.",
      });
    }

    await categoria.deleteOne();
    res.json({ message: "Categoria removida" });
  } catch (err) {
    next(err);
  }
};
