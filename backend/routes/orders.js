const express = require("express");
const mongoose = require("mongoose");
const router = express.Router();
const Order = require("../models/Order");
const auth = require("../middleware/auth");
const orderController = require("../controllers/orderController");
const checkRole = require("../middleware/CheckRole");

/**
 * @swagger
 * /api/orders:
 *   post:
 *     summary: Cria uma nova encomenda para o cliente
 *     tags: [Orders]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               itens:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     produtoId:
 *                       type: string
 *                       example: 670abc123def75839203857
 *                     quantidade:
 *                       type: integer
 *                       example: 2
 *                     configuracaoEscolhida:
 *                       type: array
 *                       example: []
 *               metodoEntrega:
 *                 type: string
 *                 description: ID de um método de entrega ativo (o custo é lido da base de dados)
 *                 example: 670abc123def73829393948
 *     responses:
 *       201:
 *         description: Encomenda criada com sucesso (custoEntrega vem do método de entrega guardado na base de dados)
 *       400:
 *         description: Lista de itens vazia, ID de produto inválido, quantidade inválida (tem de ser inteiro >= 1), opção ou valor de configuração inexistente, stock insuficiente ou método de entrega inexistente/inativo
 *       404:
 *         description: Algum produto não foi encontrado
 */
router.post("/", auth, orderController.criarEncomenda);

/**
 * @swagger
 * /api/orders/minhas:
 *   get:
 *     summary: Lista as encomendas do cliente autenticado
 *     tags: [Orders]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Lista de encomendas do cliente
 */
router.get("/minhas", auth, orderController.listarMinhasEncomendas);

/**
 * @swagger
 * /api/orders:
 *   get:
 *     summary: Lista todas as encomendas
 *     tags: [Orders]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Lista de todas as encomendas, com o nome e o email do cliente
 *       403:
 *         description: Sem permissão
 */
router.get(
  "/",
  auth,
  checkRole(["loja", "admin"]),
  orderController.listarEncomendas
);

/**
 * @swagger
 * /api/orders/{id}:
 *   get:
 *     summary: Devolve uma encomenda específica (só ao dono, à loja e ao admin)
 *     tags: [Orders]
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
 *         description: Encomenda encontrada
 *       400:
 *         description: ID de encomenda inválido
 *       401:
 *         description: Token não fornecido ou inválido
 *       403:
 *         description: A encomenda não pertence ao utilizador e este não é loja nem admin
 *       404:
 *         description: Encomenda não encontrada
 */
router.get("/:id", auth, async (req, res, next) => {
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
});

/**
 * @swagger
 * /api/orders/{id}/confirmar:
 *   patch:
 *     summary: Confirma uma encomenda pendente
 *     tags: [Orders]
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
 *         description: Encomenda confirmada
 *       409:
 *         description: Esta encomenda já não está pendente (transição de estado não permitida)
 *       404:
 *         description: Encomenda não encontrada
 */
router.patch(
  "/:id/confirmar",
  auth,
  checkRole(["loja", "admin"]),
  orderController.confirmarEncomenda
);

/**
 * @swagger
 * /api/orders/{id}/cancelar:
 *   patch:
 *     summary: Cancela uma encomenda só até 10 min se já confirmada
 *     tags: [Orders]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: ID da encomenda
 *     responses:
 *       200:
 *         description: Encomenda cancelada com sucesso e stock de cada item reposto
 *       400:
 *         description: Já passaram mais de 10 minutos desde a confirmação
 *       403:
 *         description: A encomenda não pertence a este cliente
 *       404:
 *         description: Encomenda não encontrada
 *       409:
 *         description: >
 *           O estado atual não permite cancelar (por exemplo, já em preparação, entregue ou cancelada),
 *           ou o estado mudou entretanto noutro pedido
 */
router.patch("/:id/cancelar", auth, orderController.cancelarEncomenda);

/**
 * @swagger
 * /api/orders/{id}/estado:
 *   patch:
 *     summary: Muda o estado de uma encomenda (loja e admin)
 *     description: >
 *       As transições permitidas estão definidas num único mapa (backend/utils/orderStatus.js):
 *       pendente → confirmada | cancelada; confirmada → em_preparacao | cancelada;
 *       em_preparacao → em_entrega (estafeta, entregas ao domicílio) | entregue (loja, só levantamento na loja);
 *       em_entrega → entregue. Entregue e cancelada são estados finais.
 *       Por esta rota a loja pode definir os estados indicados no enum.
 *     tags: [Orders]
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
 *             required: [estado]
 *             properties:
 *               estado:
 *                 type: string
 *                 enum: [confirmada, em_preparacao, entregue]
 *                 example: em_preparacao
 *     responses:
 *       200:
 *         description: Estado atualizado (devolve a encomenda)
 *       400:
 *         description: ID inválido ou estado que a loja não pode definir
 *       403:
 *         description: Sem permissão (só loja e admin)
 *       404:
 *         description: Encomenda não encontrada
 *       409:
 *         description: >
 *           Transição de estado não permitida (por exemplo, encomenda cancelada ou entregue,
 *           ou entrega ao domicílio marcada como entregue pela loja) ou o estado mudou entretanto
 */
router.patch(
  "/:id/estado",
  auth,
  checkRole(["loja", "admin"]),
  orderController.atualizarEstado
);

module.exports = router;
