const express = require("express");
const router = express.Router();
const productController = require("../controllers/productController");
const auth = require("../middleware/auth");
const checkRole = require("../middleware/CheckRole");
const { upload } = require("../middleware/upload");

/**
 * @swagger
 * /api/products:
 *   get:
 *     summary: Lista produtos pesquisa, filtro por categoria, ordenação e paginação
 *     tags: [Products]
 *     parameters:
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Pesquisa por nome ou ean (texto literal; caracteres especiais como ( ou [ não são interpretados)
 *       - in: query
 *         name: categoria
 *         schema:
 *           type: string
 *         description: id da categoria para filtrar
 *       - in: query
 *         name: sort
 *         schema:
 *           type: string
 *           enum: [price_asc, price_desc]
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           example: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           example: 12
 *     responses:
 *       200:
 *         description: Lista de produtos
 */
router.get("/", productController.listarProdutos);

/**
 * @swagger
 * /api/products/{id}:
 *   get:
 *     summary: detalhes de um produto por id
 *     tags: [Products]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Produto encontrado (inclui especificacoes, a ficha técnica, que pode estar vazia)
 *       404:
 *         description: Produto não encontrado
 */
router.get("/:id", productController.obterProduto);

/**
 * @swagger
 * /api/products:
 *   post:
 *     summary: Cria um novo produto
 *     tags: [Products]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               ean:
 *                 type: string
 *                 example: "1234567890123"
 *               nome:
 *                 type: string
 *                 example: Rato HP
 *               descricao:
 *                 type: string
 *                 example: Rato sem fios
 *               categoria:
 *                 type: string
 *                 example: 670abc123def456789012345
 *               preco:
 *                 type: number
 *                 example: 10
 *               stock:
 *                 type: integer
 *                 example: 16
 *               configuravel:
 *                 type: boolean
 *                 example: false
 *               especificacoes:
 *                 type: string
 *                 description: >
 *                   Opcional. Ficha técnica em JSON, uma lista de { nome, valor }
 *                   (máximo 40; nome até 60 e valor até 200 caracteres).
 *                 example: '[{"nome":"Ligação","valor":"Bluetooth 5.0"}]'
 *               imagemDestaque:
 *                 type: string
 *                 format: binary
 *               imagensAdicionais:
 *                 type: array
 *                 items:
 *                   type: string
 *                   format: binary
 *     responses:
 *       201:
 *         description: Produto criado com sucesso
 *       400:
 *         description: Imagem com mais de 2 MB, ficheiro que não é uma imagem ou especificações inválidas
 *       403:
 *         description: Sem permissão não é loja ou admin
 */
router.post(
  "/",
  auth,
  checkRole(["loja", "admin"]),
  upload.fields([
    { name: "imagemDestaque", maxCount: 1 },
    { name: "imagensAdicionais", maxCount: 3 },
  ]),
  productController.criarProduto
);

/**
 * @swagger
 * /api/products/{id}:
 *   put:
 *     summary: Edita um produto (e, opcionalmente, substitui as imagens)
 *     description: >
 *       Aceita JSON ou multipart/form-data. Se for enviada uma nova imagem
 *       destaque ou novas imagens adicionais, substituem as atuais e os
 *       ficheiros antigos são apagados de uploads/. Sem imagens novas, as
 *       imagens atuais mantêm-se.
 *     tags: [Products]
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
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               ean:
 *                 type: string
 *               nome:
 *                 type: string
 *               descricao:
 *                 type: string
 *               categoria:
 *                 type: string
 *               preco:
 *                 type: number
 *               stock:
 *                 type: integer
 *               configuravel:
 *                 type: boolean
 *               opcoesConfiguracao:
 *                 type: string
 *                 description: Lista de opções em JSON
 *               especificacoes:
 *                 type: string
 *                 description: >
 *                   Ficha técnica em JSON, uma lista de { nome, valor }. Enviar
 *                   "[]" apaga a ficha; sem o campo, a ficha atual mantém-se.
 *               imagemDestaque:
 *                 type: string
 *                 format: binary
 *               imagensAdicionais:
 *                 type: array
 *                 items:
 *                   type: string
 *                   format: binary
 *     responses:
 *       200:
 *         description: Produto atualizado
 *       400:
 *         description: Imagem inválida ou com mais de 2 MB, ou opções de configuração ou especificações inválidas
 *       404:
 *         description: Produto não encontrado
 */
router.put(
  "/:id",
  auth,
  checkRole(["loja", "admin"]),
  upload.fields([
    { name: "imagemDestaque", maxCount: 1 },
    { name: "imagensAdicionais", maxCount: 3 },
  ]),
  productController.atualizarProduto
);

/**
 * @swagger
 * /api/products/{id}:
 *   delete:
 *     summary: Remove um produto
 *     tags: [Products]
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
 *         description: Produto removido
 *       404:
 *         description: Produto não encontrado
 *       409:
 *         description: O produto faz parte de encomendas e não foi apagado (pode ficar com stock 0)
 */
router.delete(
  "/:id",
  auth,
  checkRole(["loja", "admin"]),
  productController.apagarProduto
);

module.exports = router;
