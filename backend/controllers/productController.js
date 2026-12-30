const Product = require("../models/Product");
const Order = require("../models/Order");
const { apagarFicheiros, ficheirosDoPedido } = require("../middleware/upload");

// Escapes regex special characters so user input is matched literally
// (prevents invalid patterns and ReDoS such as "(a+)+$")
function escapeRegex(texto) {
  return texto.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// multipart/form-data sends every field as text, so lists such as the
// configuration options and the specifications arrive as JSON strings.
// Returns false when the text is not a JSON list (the caller answers 400).
const MENSAGEM_LISTA_INVALIDA = {
  opcoesConfiguracao: "Opções de configuração inválidas",
  especificacoes: "Especificações inválidas",
};

function lerListasJson(dados) {
  for (const campo of Object.keys(MENSAGEM_LISTA_INVALIDA)) {
    if (typeof dados[campo] !== "string") continue;
    try {
      dados[campo] = JSON.parse(dados[campo]);
    } catch {
      return MENSAGEM_LISTA_INVALIDA[campo];
    }
  }
  for (const campo of Object.keys(MENSAGEM_LISTA_INVALIDA)) {
    if (dados[campo] !== undefined && !Array.isArray(dados[campo])) {
      return MENSAGEM_LISTA_INVALIDA[campo];
    }
  }
  return null;
}

exports.listarProdutos = async (req, res, next) => {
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
};

exports.obterProduto = async (req, res, next) => {
  try {
    const produto = await Product.findById(req.params.id).populate("categoria");
    if (!produto)
      return res.status(404).json({ message: "Produto não encontrado" });
    res.json(produto);
  } catch (err) {
    next(err);
  }
};

exports.criarProduto = async (req, res, next) => {
  const novosFicheiros = ficheirosDoPedido(req);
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
    const erroLista = lerListasJson(dados);
    if (erroLista) {
      await apagarFicheiros(novosFicheiros);
      return res.status(400).json({ message: erroLista });
    }
    if (dados.configuravel !== undefined) {
      dados.configuravel = dados.configuravel === "true";
    }

    const produto = await Product.create(dados);
    res.status(201).json(produto);
  } catch (err) {
    // A rejected product must not leave its uploaded images behind
    await apagarFicheiros(novosFicheiros);
    next(err);
  }
};

exports.atualizarProduto = async (req, res, next) => {
  const novosFicheiros = ficheirosDoPedido(req);
  try {
    const dados = { ...req.body };

    const erroLista = lerListasJson(dados);
    if (erroLista) {
      await apagarFicheiros(novosFicheiros);
      return res.status(400).json({ message: erroLista });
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

    // runValidators: updates follow the same schema rules as creation
    const produto = await Product.findByIdAndUpdate(req.params.id, dados, {
      new: true,
      runValidators: true,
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
};

exports.apagarProduto = async (req, res, next) => {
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
};
