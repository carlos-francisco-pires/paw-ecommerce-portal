const express = require("express");
const router = express.Router();
const categoryController = require("../controllers/categoryController");
const auth = require("../middleware/auth");
const checkRole = require("../middleware/CheckRole");

/**
 * @swagger
 * /api/categories:
 *   get:
 *     summary: Lista todas as categorias
 *     tags: [Categories]
 *     responses:
 *       200:
 *         description: Lista de categorias
 */
router.get("/", categoryController.listarCategorias);

/**
 * @swagger
 * /api/categories/{id}:
 *   get:
 *     summary: Devolve uma categoria específica
 *     tags: [Categories]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Categoria encontrada
 *       404:
 *         description: Categoria não encontrada
 */
router.get("/:id", categoryController.obterCategoria);

/**
 * @swagger
 * /api/categories:
 *   post:
 *     summary: Cria uma nova categoria
 *     tags: [Categories]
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
 *                 example: Computadores
 *               categoriaPai:
 *                 type: string
 *                 example: null
 *     responses:
 *       201:
 *         description: Categoria criada
 */
router.post(
  "/",
  auth,
  checkRole(["loja", "admin"]),
  categoryController.criarCategoria
);

/**
 * @swagger
 * /api/categories/{id}:
 *   put:
 *     summary: Edita uma categoria
 *     tags: [Categories]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *     responses:
 *       200:
 *         description: Categoria atualizada
 *       404:
 *         description: Categoria não encontrada
 */
router.put(
  "/:id",
  auth,
  checkRole(["loja", "admin"]),
  categoryController.atualizarCategoria
);

/**
 * @swagger
 * /api/categories/{id}:
 *   delete:
 *     summary: Remove uma categoria
 *     tags: [Categories]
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
 *         description: Categoria removida
 *       404:
 *         description: Categoria não encontrada
 *       409:
 *         description: A categoria tem produtos ou subcategorias e não foi apagada
 */
router.delete(
  "/:id",
  auth,
  checkRole(["loja", "admin"]),
  categoryController.apagarCategoria
);

module.exports = router;
