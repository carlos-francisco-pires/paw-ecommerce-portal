const express = require("express");
const router = express.Router();
const dashboardController = require("../controllers/dashboardController");
const auth = require("../middleware/auth");
const checkRole = require("../middleware/CheckRole");
const requireApproved = require("../middleware/requireApproved");

/**
 * @swagger
 * /api/dashboard/admin:
 *   get:
 *     summary: Dashboard do administrador - número de utilizadores e total de encomendas
 *     tags: [Dashboard]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Estatísticas do administrador
 *       403:
 *         description: Sem permissão (não é admin)
 */
router.get(
  "/admin",
  auth,
  checkRole(["admin"]),
  dashboardController.dashboardAdmin
);

/**
 * @swagger
 * /api/dashboard/loja:
 *   get:
 *     summary: Dashboard da loja - número de encomendas e produtos mais vendidos
 *     tags: [Dashboard]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Estatísticas da loja, incluindo top 5 produtos mais vendidos
 *       403:
 *         description: Sem permissão (não é loja/admin)
 */
router.get(
  "/loja",
  auth,
  checkRole(["loja", "admin"]),
  dashboardController.dashboardLoja
);

/**
 * @swagger
 * /api/dashboard/cliente:
 *   get:
 *     summary: Dashboard do cliente - número de encomendas e produtos mais comprados
 *     tags: [Dashboard]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Estatísticas do cliente autenticado
 */
router.get("/cliente", auth, dashboardController.dashboardCliente);

/**
 * @swagger
 * /api/dashboard/estafeta:
 *   get:
 *     summary: Dashboard do estafeta - número de entregas e valor a receber
 *     tags: [Dashboard]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Estatísticas do estafeta autenticado
 *       403:
 *         description: Sem permissão ou conta de estafeta ainda não aprovada
 */
router.get(
  "/estafeta",
  auth,
  checkRole(["estafeta"]),
  requireApproved,
  dashboardController.dashboardEstafeta
);

module.exports = router;
