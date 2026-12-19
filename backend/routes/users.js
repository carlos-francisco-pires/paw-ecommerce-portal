const express = require("express");
const router = express.Router();
const userController = require("../controllers/userController");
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
router.get(
  "/",
  auth,
  checkRole(["admin"]),
  userController.listarUtilizadores
);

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
router.get("/me", auth, userController.obterPerfil);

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
router.patch("/me", auth, userController.atualizarPerfil);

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
  userController.aprovarEstafeta
);

module.exports = router;
