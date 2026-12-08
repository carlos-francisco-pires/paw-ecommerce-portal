const express = require("express");
const router = express.Router();
const Product = require("../models/Product");
const Order = require("../models/Order");
const auth = require("../middleware/auth");
const checkRole = require("../middleware/CheckRole");
const {
  upload,
  apagarFicheiros,
  ficheirosDoPedido,
} = require("../middleware/upload");

// Escapes regex special characters so user input is matched literally
// (prevents invalid patterns and ReDoS such as "(a+)+$")
function escapeRegex(texto) {
  return texto.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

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
router.get("/", async (req, res, next) => {
  try {
    const { search, categoria, sort, page = 1, limit = 12 } = req.query;

    const filtro = {};
    if (search) {
      const pesquisa = escapeRegex(String(search));
      filtro.$or = [
        { nome: { $regex: pesquisa, $options: "i" } },
        { ean: { $regex: pesquisa, $options: "i" } },
      ];
    }
    if (categoria) filtro.categoria = categoria;

    let ordenacao = {};
    if (sort === "price_asc") ordenacao.preco = 1;
    if (sort === "price_desc") ordenacao.preco = -1;

    const skip = (Number(page) - 1) * Number(limit);

    const [produtos, total] = await Promise.all([
      Product.find(filtro)
        .populate("categoria")
        .sort(ordenacao)
        .skip(skip)
        .limit(Number(limit)),
      Product.countDocuments(filtro),
    ]);

    res.json({
      produtos,
      total,
      totalPaginas: Math.ceil(total / Number(limit)),
      paginaAtual: Number(page),
    });
  } catch (err) {
    next(err);
  }
});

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
 *         description: Produto encontrado
 *       404:
 *         description: Produto não encontrado
 */
router.get("/:id", async (req, res, next) => {
  try {
    const produto = await Product.findById(req.params.id).populate("categoria");
    if (!produto)
      return res.status(404).json({ message: "Produto não encontrado" });
    res.json(produto);
  } catch (err) {
    next(err);
  }
});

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
 *         description: Imagem com mais de 2 MB ou ficheiro que não é uma imagem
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
  async (req, res, next) => {
    try {
      const dados = { ...req.body };

      if (req.files?.imagemDestaque) {
        dados.imagemDestaque = `/uploads/${req.files.imagemDestaque[0].filename}`;
      }
      if (req.files?.imagensAdicionais) {
        dados.imagensAdicionais = req.files.imagensAdicionais.map(
          (f) => `/uploads/${f.filename}`
        );
      }
      if (dados.opcoesConfiguracao) {
        dados.opcoesConfiguracao = JSON.parse(dados.opcoesConfiguracao);
      }
      if (dados.configuravel !== undefined) {
        dados.configuravel = dados.configuravel === "true";
      }

      const produto = await Product.create(dados);
      res.status(201).json(produto);
    } catch (err) {
      next(err);
    }
  }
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
 *         description: Imagem inválida ou com mais de 2 MB, ou opções de configuração inválidas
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
  async (req, res, next) => {
    const novosFicheiros = ficheirosDoPedido(req);
    try {
      const dados = { ...req.body };

      // multipart/form-data sends every field as text
      if (typeof dados.opcoesConfiguracao === "string") {
        try {
          dados.opcoesConfiguracao = JSON.parse(dados.opcoesConfiguracao);
        } catch {
          await apagarFicheiros(novosFicheiros);
          return res
            .status(400)
            .json({ message: "Opções de configuração inválidas" });
        }
      }
      if (typeof dados.configuravel === "string") {
        dados.configuravel = dados.configuravel === "true";
      }

      // Image paths are only set from uploaded files, never from the body
      delete dados.imagemDestaque;
      delete dados.imagensAdicionais;

      const atual = await Product.findById(req.params.id);
      if (!atual) {
        await apagarFicheiros(novosFicheiros);
        return res.status(404).json({ message: "Produto não encontrado" });
      }

      const ficheirosAntigos = [];
      if (req.files?.imagemDestaque) {
        dados.imagemDestaque = `/uploads/${req.files.imagemDestaque[0].filename}`;
        if (atual.imagemDestaque) ficheirosAntigos.push(atual.imagemDestaque);
      }
      if (req.files?.imagensAdicionais) {
        dados.imagensAdicionais = req.files.imagensAdicionais.map(
          (f) => `/uploads/${f.filename}`
        );
        ficheirosAntigos.push(...(atual.imagensAdicionais || []));
      }

      const produto = await Product.findByIdAndUpdate(req.params.id, dados, {
        new: true,
      });

      // Old files are only removed once the product points to the new ones,
      // and only if no other product still uses the same file
      const naoUsados = [];
      for (const url of ficheirosAntigos) {
        const emUso = await Product.exists({
          $or: [{ imagemDestaque: url }, { imagensAdicionais: url }],
        });
        if (!emUso) naoUsados.push(url);
      }
      await apagarFicheiros(naoUsados);
      res.json(produto);
    } catch (err) {
      await apagarFicheiros(novosFicheiros);
      next(err);
    }
  }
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
  async (req, res, next) => {
    try {
      const produto = await Product.findById(req.params.id);
      if (!produto)
        return res.status(404).json({ message: "Produto não encontrado" });

      // Order items keep a reference to the product
      if (await Order.exists({ "itens.produto": produto._id })) {
        return res.status(409).json({
          message:
            "Este produto faz parte de encomendas e não pode ser apagado. Para deixar de o vender, põe o stock a 0.",
        });
      }

      await produto.deleteOne();
      res.json({ message: "Produto removido" });
    } catch (err) {
      next(err);
    }
  }
);

module.exports = router;
