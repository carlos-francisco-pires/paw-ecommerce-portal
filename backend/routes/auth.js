const express = require("express");
const router = express.Router();
const authController = require("../controllers/authController");
const auth = require("../middleware/auth");
const rateLimit = require("express-rate-limit");

// Brute-force protection: at most 10 attempts per IP every 15 minutes
// on each of login and register. The 11th attempt gets 429.
function criarLimitador(mensagem) {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: { message: mensagem },
  });
}

const limitadorLogin = criarLimitador(
  "Demasiadas tentativas de login. Tenta novamente daqui a 15 minutos."
);
const limitadorRegisto = criarLimitador(
  "Demasiados registos a partir deste endereço. Tenta novamente daqui a 15 minutos."
);

/**
 * @swagger
 * /api/auth/register:
 *   post:
 *     summary: Regista um novo utilizador só clientes ou estafetas
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               nome:
 *                 type: string
 *                 example: Carlos Pires
 *               email:
 *                 type: string
 *                 example: carlosnovo@teste.com
 *               password:
 *                 type: string
 *                 minLength: 8
 *                 example: "Passw0rd!"
 *               morada:
 *                 type: string
 *                 example: Rua Nova, 349
 *               telefone:
 *                 type: string
 *                 example: "917234898"
 *               role:
 *                 type: string
 *                 example: cliente
 *     responses:
 *       201:
 *         description: >
 *           Utilizador criado com sucesso. Clientes recebem o token; estafetas
 *           não recebem token e a resposta indica que a conta aguarda aprovação
 *           (aguardaAprovacao = true).
 *       400:
 *         description: Faltam campos obrigatórios ou a password tem menos de 8 caracteres
 *       409:
 *         description: Já existe uma conta com este email
 *       429:
 *         description: Mais de 10 registos a partir do mesmo IP em 15 minutos
 */
router.post("/register", limitadorRegisto, authController.register);

/**
 * @swagger
 * /api/auth/login:
 *   post:
 *     summary: Permite efetuar login e devolve um token
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               email:
 *                 type: string
 *                 example: carlos@teste.com
 *               password:
 *                 type: string
 *                 example: "123456"
 *     responses:
 *       200:
 *         description: Login efetuado com sucesso, devolve o token
 *       401:
 *         description: Credenciais inválidas
 *       429:
 *         description: Mais de 10 tentativas de login a partir do mesmo IP em 15 minutos
 */
router.post("/login", limitadorLogin, authController.login);

/**
 * @swagger
 * /api/auth/change-password:
 *   patch:
 *     summary: Altera a password do utilizador
 *     tags: [Auth]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               passwordAtual:
 *                 type: string
 *                 example: "Passw0rd!"
 *               novaPassword:
 *                 type: string
 *                 minLength: 8
 *                 example: "NovaPass9"
 *     responses:
 *       200:
 *         description: Password alterada com sucesso
 *       400:
 *         description: Password atual incorreta, campos em falta ou nova password com menos de 8 caracteres
 */
router.patch("/change-password", auth, authController.changePassword);

module.exports = router;
