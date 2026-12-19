const Store = require("../models/Store");

exports.obterLoja = async (req, res, next) => {
  try {
    const loja = await Store.findOne();
    res.json(loja);
  } catch (err) {
    next(err);
  }
};

exports.atualizarLoja = async (req, res, next) => {
  try {
    const dados = { ...req.body };

    if (req.file) {
      dados.logotipo = `/uploads/${req.file.filename}`;
    }

    const loja = await Store.findOneAndUpdate({}, dados, {
      new: true,
      upsert: true,
      // runValidators: updates follow the same schema rules as creation
      runValidators: true,
    });
    res.json(loja);
  } catch (err) {
    next(err);
  }
};
