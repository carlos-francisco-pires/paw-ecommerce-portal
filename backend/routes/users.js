const express = require("express");
const router = express.Router();
const User = require("../models/User");
const auth = require("../middleware/auth");
const checkRole = require("../middleware/CheckRole");

/**
 * @swagger
 * /api/users:
 *   get:
 *     summary: Lista todos os utilizadores
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Lista de utilizadores só sem as passwords
 */
router.get("/", auth, checkRole(["admin"]), async (req, res, next) => {
  try {
    const utilizador = await User.find().select("-password");
    res.json(utilizador);
  } catch (err) {
    next(err);
  }
});

/**
 * @swagger
 * /api/users/me:
 *   get:
 *     summary: Devolve os dados do utilizador autenticado
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Dados do utilizador
 */
router.get("/me", auth, async (req, res, next) => {
  try {
    const utilizador = await User.findById(req.user.id).select("-password");
    if (!utilizador)
      return res.status(404).json({ message: "Utilizador não encontrado" });
    res.json(utilizador);
  } catch (err) {
    next(err);
  }
});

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

/**
 * @swagger
 * /api/users/me:
 *   patch:
 *     summary: Atualiza o nome, telefone e morada do utilizador autenticado
 *     description: >
 *       Só os campos nome, telefone e morada são alterados. Os campos role,
 *       aprovado, email e password são ignorados (a password tem a sua própria rota).
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               nome:
 *                 type: string
 *                 example: Ana Silva
 *               telefone:
 *                 type: string
 *                 description: 9 a 15 dígitos, opcionalmente começando por +
 *                 example: "912345678"
 *               morada:
 *                 type: string
 *                 example: Rua do Almada 10, Porto
 *     responses:
 *       200:
 *         description: Dados atualizados (sem a password)
 *       400:
 *         description: Dados inválidos (nome ou morada vazios, telefone inválido)
 *       401:
 *         description: Não autenticado
 *       404:
 *         description: Utilizador não encontrado
 */
router.patch("/me", auth, async (req, res, next) => {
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
});

/**
 * @swagger
 * /api/users/{id}/aprovar:
 *   patch:
 *     summary: Aprova um utilizador estafeta
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Estafeta aprovado
 *       400:
 *         description: O utilizador não é estafeta
 *       404:
 *         description: Utilizador não encontrado
 */
router.patch(
  "/:id/aprovar",
  auth,
  checkRole(["admin"]),
  async (req, res, next) => {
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
  }
);

module.exports = router;
