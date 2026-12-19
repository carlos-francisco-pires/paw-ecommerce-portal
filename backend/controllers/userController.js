const User = require("../models/User");

// Only these fields can be changed by the user on their own profile.
// role, aprovado, email and password are never copied from the body.
const CAMPOS_EDITAVEIS = ["nome", "telefone", "morada"];
const NOME_MAX_LENGTH = 100;
const MORADA_MAX_LENGTH = 200;
// Optional leading "+", then 9 to 15 digits (spaces are ignored).
// Keep in sync with frontend/src/app/core/profile-rules.ts.
const TELEFONE_REGEX = /^\+?\d{9,15}$/;

/**
 * Builds the update from the allow-listed fields of the body.
 * Returns { dados } when valid or { erro } with a message for the user.
 */
function validarPerfil(body) {
  const dados = {};

  for (const campo of CAMPOS_EDITAVEIS) {
    if (body[campo] === undefined) continue;
    if (typeof body[campo] !== "string") {
      return { erro: `O campo ${campo} tem de ser texto` };
    }
    dados[campo] = body[campo].trim();
  }

  if (dados.nome !== undefined) {
    if (!dados.nome) return { erro: "O nome é obrigatório" };
    if (dados.nome.length > NOME_MAX_LENGTH)
      return { erro: `O nome não pode ter mais de ${NOME_MAX_LENGTH} caracteres` };
  }

  if (dados.morada !== undefined) {
    if (!dados.morada) return { erro: "A morada é obrigatória" };
    if (dados.morada.length > MORADA_MAX_LENGTH)
      return { erro: `A morada não pode ter mais de ${MORADA_MAX_LENGTH} caracteres` };
  }

  if (dados.telefone !== undefined) {
    const telefone = dados.telefone.replace(/\s+/g, "");
    if (!TELEFONE_REGEX.test(telefone)) {
      return {
        erro: "Telefone inválido: usa 9 a 15 dígitos, opcionalmente começando por +",
      };
    }
    dados.telefone = telefone;
  }

  return { dados };
}

exports.listarUtilizadores = async (req, res, next) => {
  try {
    const utilizador = await User.find().select("-password");
    res.json(utilizador);
  } catch (err) {
    next(err);
  }
};

exports.obterPerfil = async (req, res, next) => {
  try {
    const utilizador = await User.findById(req.user.id).select("-password");
    if (!utilizador)
      return res.status(404).json({ message: "Utilizador não encontrado" });
    res.json(utilizador);
  } catch (err) {
    next(err);
  }
};

exports.atualizarPerfil = async (req, res, next) => {
  try {
    const { dados, erro } = validarPerfil(req.body || {});
    if (erro) return res.status(400).json({ message: erro });

    const utilizador = await User.findByIdAndUpdate(
      req.user.id,
      { $set: dados },
      { new: true, runValidators: true }
    ).select("-password");
    if (!utilizador)
      return res.status(404).json({ message: "Utilizador não encontrado" });
    res.json(utilizador);
  } catch (err) {
    next(err);
  }
};

exports.aprovarEstafeta = async (req, res, next) => {
  try {
    const utilizador = await User.findById(req.params.id);
    if (!utilizador)
      return res.status(404).json({ message: "Utilizador não encontrado" });
    if (utilizador.role !== "estafeta") {
      return res.status(400).json({ message: "O utilizador não é estafeta" });
    }
    utilizador.aprovado = true;
    await utilizador.save();
    res.json(utilizador);
  } catch (err) {
    next(err);
  }
};
