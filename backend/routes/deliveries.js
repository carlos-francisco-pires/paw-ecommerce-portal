const express = require("express");
const router = express.Router();
const deliveryController = require("../controllers/deliveryController");
const auth = require("../middleware/auth");
const checkRole = require("../middleware/CheckRole");
const requireApproved = require("../middleware/requireApproved");

/**
 * @swagger
 * /api/deliveries:
 *   get:
 *     summary: Lista os métodos de entrega disponíveis
 *     tags: [Deliveries]
 *     responses:
 *       200:
 *         description: Lista de métodos de entrega
 */
router.get("/", deliveryController.listarMetodos);

/**
 * @swagger
 * /api/deliveries:
 *   post:
 *     summary: Cria um novo método de entrega
 *     tags: [Deliveries]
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
 *                 example: estafeta
 *               custo:
 *                 type: number
 *                 example: 5
 *     responses:
 *       201:
 *         description: Método de entrega criado
 */
router.post(
  "/",
  auth,
  checkRole(["loja", "admin"]),
  deliveryController.criarMetodo
);

/**
 * @swagger
 * /api/deliveries/{id}:
 *   put:
 *     summary: Edita um método de entrega
 *     tags: [Deliveries]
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
 *             properties:
 *               nome:
 *                 type: string
 *                 example: estafeta
 *               custo:
 *                 type: number
 *                 example: 6
 *     responses:
 *       200:
 *         description: Método de entrega atualizado
 *       404:
 *         description: Método não encontrado
 */
router.put(
  "/:id",
  auth,
  checkRole(["loja", "admin"]),
  deliveryController.atualizarMetodo
);

/**
 * @swagger
 * /api/deliveries/{id}:
 *   delete:
 *     summary: Remove um método de entrega
 *     tags: [Deliveries]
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
 *         description: Método de entrega removido
 *       404:
 *         description: Método não encontrado
 *       409:
 *         description: O método é usado em encomendas e não foi apagado (pode ser desativado)
 */
router.delete(
  "/:id",
  auth,
  checkRole(["loja", "admin"]),
  deliveryController.apagarMetodo
);

/**
 * @swagger
 * /api/deliveries/disponiveis:
 *   get:
 *     summary: Lista as encomendas prontas a sair para entrega ao domicílio
 *     description: >
 *       Só encomendas em preparação, com entrega ao domicílio (estafeta ou transportadora)
 *       e ainda sem estafeta. As encomendas de levantamento na loja nunca aparecem.
 *     tags: [Deliveries]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Lista de encomendas disponíveis para entrega
 *       403:
 *         description: Sem permissão ou conta de estafeta ainda não aprovada
 */
router.get(
  "/disponiveis",
  auth,
  checkRole(["estafeta"]),
  requireApproved,
  deliveryController.listarDisponiveis
);

/**
 * @swagger
 * /api/deliveries/minha-atual:
 *   get:
 *     summary: Devolve a entrega atual do estafeta autenticado, se houver
 *     tags: [Deliveries]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Entrega atual ou null
 *       403:
 *         description: Sem permissão ou conta de estafeta ainda não aprovada
 */
router.get(
  "/minha-atual",
  auth,
  checkRole(["estafeta"]),
  requireApproved,
  deliveryController.obterEntregaAtual
);

/**
 * @swagger
 * /api/deliveries/{id}/aceitar:
 *   patch:
 *     summary: Estafeta aceita uma encomenda para entregar
 *     tags: [Deliveries]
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
 *         description: Encomenda aceite
 *       400:
 *         description: Estafeta já tem entrega ativa, ou a encomenda já tem estafeta
 *       403:
 *         description: Sem permissão ou conta de estafeta ainda não aprovada
 *       404:
 *         description: Encomenda não encontrada
 *       409:
 *         description: >
 *           A encomenda não está em preparação ou não é de entrega ao domicílio
 *           (transição de estado não permitida)
 */
router.patch(
  "/:id/aceitar",
  auth,
  checkRole(["estafeta"]),
  requireApproved,
  deliveryController.aceitarEncomenda
);

/**
 * @swagger
 * /api/deliveries/{id}/entregar:
 *   patch:
 *     summary: Estafeta marca a encomenda como entregue
 *     tags: [Deliveries]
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
 *         description: Encomenda marcada como entregue
 *       403:
 *         description: >
 *           Encomenda não atribuída a este estafeta, sem permissão ou conta
 *           de estafeta ainda não aprovada
 *       404:
 *         description: Encomenda não encontrada
 *       409:
 *         description: A encomenda não está em entrega
 */
router.patch(
  "/:id/entregar",
  auth,
  checkRole(["estafeta"]),
  requireApproved,
  deliveryController.entregarEncomenda
);

module.exports = router;
