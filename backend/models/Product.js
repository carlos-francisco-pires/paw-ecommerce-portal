const mongoose = require("mongoose");

const opcaoValorSchema = new mongoose.Schema(
  {
    nome: { type: String, required: true },
    precoExtra: { type: Number, default: 0 },
  },
  { _id: false }
);

const opcaoConfiguracaoSchema = new mongoose.Schema(
  {
    nome: { type: String, required: true },
    valores: [opcaoValorSchema],
  },
  { _id: false }
);

// One row of the "Ficha técnica" table on the product page (e.g. Processador:
// AMD Ryzen 7). Optional: products without specs simply hide the table.
const especificacaoSchema = new mongoose.Schema(
  {
    nome: {
      type: String,
      required: true,
      trim: true,
      maxlength: [60, "O nome de uma especificação tem no máximo 60 caracteres"],
    },
    valor: {
      type: String,
      required: true,
      trim: true,
      maxlength: [200, "O valor de uma especificação tem no máximo 200 caracteres"],
    },
  },
  { _id: false }
);

const MAXIMO_ESPECIFICACOES = 40;

const productSchema = new mongoose.Schema(
  {
    ean: { type: String, required: true, unique: true },
    nome: { type: String, required: true },
    descricao: { type: String, required: true },
    categoria: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      required: true,
    },
    preco: { type: Number, required: true },
    stock: { type: Number, required: true, default: 0 },
    imagemDestaque: { type: String },
    imagensAdicionais: [{ type: String }],
    configuravel: { type: Boolean, default: false },
    opcoesConfiguracao: [opcaoConfiguracaoSchema],
    especificacoes: {
      type: [especificacaoSchema],
      default: [],
      validate: {
        validator: (lista) => lista.length <= MAXIMO_ESPECIFICACOES,
        message: `Um produto tem no máximo ${MAXIMO_ESPECIFICACOES} especificações`,
      },
    },
  },
  { timestamps: true }
);

productSchema.index({ nome: "text" });

module.exports = mongoose.model("Product", productSchema);
