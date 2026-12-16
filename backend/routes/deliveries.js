const express = require("express");
const router = express.Router();
const DeliveryMethod = require("../models/DeliveryMethod");
const auth = require("../middleware/auth");
const checkRole = require("../middleware/CheckRole");
const requireApproved = require("../middleware/requireApproved");
const Order = require("../models/Order");
const {
  METODOS_ENTREGA_DOMICILIO,
  validarTransicao,
} = require("../utils/orderStatus");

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
router.get("/", async (req, res, next) => {
  try {
    const metodos = await DeliveryMethod.find();
    res.json(metodos);
  } catch (err) {
    next(err);
  }
});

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
router.post("/", auth, checkRole(["loja", "admin"]), async (req, res, next) => {
  try {
    const dados = { ...req.body };
    const metodo = await DeliveryMethod.create(dados);
    res.status(201).json(metodo);
  } catch (err) {
    next(err);
  }
});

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
  async (req, res, next) => {
    try {
      const metodo = await DeliveryMethod.findByIdAndUpdate(
        req.params.id,
        req.body,
        { new: true }
      );
      if (!metodo)
        return res.status(404).json({ message: "Método não encontrado" });
      res.json(metodo);
    } catch (err) {
      next(err);
    }
  }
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
  async (req, res, next) => {
    try {
      const metodo = await DeliveryMethod.findById(req.params.id);
      if (!metodo)
        return res.status(404).json({ message: "Método não encontrado" });

      // Orders keep a reference to their delivery method
      if (await Order.exists({ metodoEntrega: metodo._id })) {
        return res.status(409).json({
          message:
            "Este método de entrega é usado em encomendas e não pode ser apagado. Desativa-o para deixar de o oferecer no checkout.",
        });
      }

      await metodo.deleteOne();
      res.json({ message: "Método removido" });
    } catch (err) {
      next(err);
    }
  }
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
  async (req, res, next) => {
    try {
      const metodosDomicilio = await DeliveryMethod.find({
        nome: { $in: METODOS_ENTREGA_DOMICILIO },
      }).select("_id");

      const encomendas = await Order.find({
        estado: "em_preparacao",
        estafeta: null,
        metodoEntrega: { $in: metodosDomicilio.map((metodo) => metodo._id) },
      })
        .populate("cliente", "nome morada telefone")
        .populate("itens.produto")
        .populate("metodoEntrega");
      res.json(encomendas);
    } catch (err) {
      next(err);
    }
  }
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
  async (req, res, next) => {
    try {
      const encomenda = await Order.findOne({
        estafeta: req.user.id,
        estado: "em_entrega",
      })
        .populate("cliente", "nome morada telefone")
        .populate("itens.produto")
        .populate("metodoEntrega");
      res.json(encomenda);
    } catch (err) {
      next(err);
    }
  }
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
  async (req, res, next) => {
    try {
      const verificacao = await Order.findOne({
        estafeta: req.user.id,
        estado: "em_entrega",
      });
      if (verificacao)
        return res
          .status(400)
          .json({ message: "O estafeta já tem uma encomenda ativa" });

      const encomenda = await Order.findById(req.params.id)
        .populate("itens.produto")
        .populate("metodoEntrega");
      if (!encomenda)
        return res.status(404).json({ message: "Encomenda não encontrada" });

      const erro = validarTransicao(encomenda, "em_entrega", req.user.role);
      if (erro) {
        return res.status(409).json({ message: erro });
      }

      if (encomenda.estafeta !== null) {
        return res
          .status(400)
          .json({ message: "Esta encomenda não está disponível" });
      }

      // Only one courier can take the order, even if two accept at the same time
      const aceite = await Order.findOneAndUpdate(
        { _id: encomenda._id, estado: encomenda.estado, estafeta: null },
        { $set: { estafeta: req.user.id, estado: "em_entrega" } },
        { new: true }
      )
        .populate("itens.produto")
        .populate("metodoEntrega");

      if (!aceite) {
        return res
          .status(409)
          .json({ message: "Esta encomenda já não está disponível" });
      }

      res.json(aceite);
    } catch (err) {
      next(err);
    }
  }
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
  async (req, res, next) => {
    try {
      const encomenda = await Order.findById(req.params.id).populate(
        "metodoEntrega"
      );
      if (!encomenda)
        return res.status(404).json({ message: "Encomenda não encontrada" });

      if (encomenda.estafeta?.toString() !== req.user.id) {
        return res
          .status(403)
          .json({ message: "Esta encomenda não está atribuída a ti" });
      }

      // A courier only delivers orders that are out for delivery
      if (encomenda.estado !== "em_entrega") {
        return res
          .status(409)
          .json({ message: "Esta encomenda não está em entrega" });
      }

      const erro = validarTransicao(encomenda, "entregue", req.user.role);
      if (erro) {
        return res.status(409).json({ message: erro });
      }

      encomenda.estado = "entregue";
      await encomenda.save();
      res.json(encomenda);
    } catch (err) {
      next(err);
    }
  }
);

module.exports = router;
