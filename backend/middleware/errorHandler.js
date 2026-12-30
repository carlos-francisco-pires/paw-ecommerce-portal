const mongoose = require("mongoose");
const multer = require("multer");
const { TAMANHO_MAXIMO_MB } = require("./upload");

// Central error handler: the only place that turns errors into HTTP responses.
// Controllers call next(err) and this middleware decides the status:
// - Mongoose validation and cast errors -> 400 with the field and the message
// - duplicate keys (unique indexes)    -> 409
// - upload and JSON body errors          -> 400
// - errors with a 4xx status (err.status) -> that status and their message
// - anything else                        -> 500 with a generic message
// Stack traces and internal messages only go to the server log.

const MENSAGEM_ERRO_INTERNO = "Erro interno do servidor";

// Readable Portuguese message for one failed field of a ValidationError.
// "campo" is the full path (e.g. especificacoes.0.valor): inside a list of
// subdocuments erro.path is only the last part, which does not say which row.
function mensagemDoCampo(erro, campo) {
  switch (erro.kind) {
    case "required":
      return `O campo ${campo} é obrigatório`;
    case "enum":
      return `O valor "${erro.value}" não é válido para o campo ${campo}`;
    case "min":
      return `O campo ${campo} tem de ser maior ou igual a ${erro.properties?.min}`;
    case "max":
      return `O campo ${campo} tem de ser menor ou igual a ${erro.properties?.max}`;
    default:
      // Cast errors inside a validation (e.g. "abc" for a Number field)
      if (erro.name === "CastError") {
        return `O campo ${campo} tem um valor inválido`;
      }
      return erro.message;
  }
}

function respostaValidacao(err) {
  const erros = Object.entries(err.errors).map(([campo, erro]) => ({
    campo,
    mensagem: mensagemDoCampo(erro, campo),
  }));
  return {
    message: `Dados inválidos: ${erros.map((e) => e.mensagem).join("; ")}`,
    erros,
  };
}

function respostaCast(err) {
  // A bad id in the URL (/api/products/abc) or in a reference field
  if (err.kind === "ObjectId") {
    const campo = err.path && err.path !== "_id" ? ` (${err.path})` : "";
    return { message: `ID inválido${campo}` };
  }
  const mensagem = `O campo ${err.path} tem um valor inválido`;
  return {
    message: `Dados inválidos: ${mensagem}`,
    erros: [{ campo: err.path, mensagem }],
  };
}

function respostaDuplicado(err) {
  const campos = Object.keys(err.keyValue || err.keyPattern || {});
  const lista = campos.join(", ") || "indicado";
  return {
    message: `Já existe um registo com o mesmo valor no campo ${lista}`,
    erros: campos.map((campo) => ({
      campo,
      mensagem: `O valor do campo ${campo} já está a ser usado`,
    })),
  };
}

function errorHandler(err, req, res, next) {
  // The response already started: let Express close the connection
  if (res.headersSent) return next(err);

  if (err instanceof mongoose.Error.ValidationError) {
    return res.status(400).json(respostaValidacao(err));
  }

  if (err instanceof mongoose.Error.CastError) {
    return res.status(400).json(respostaCast(err));
  }

  if (err.code === 11000) {
    return res.status(409).json(respostaDuplicado(err));
  }

  if (err instanceof multer.MulterError) {
    const mensagem =
      err.code === "LIMIT_FILE_SIZE"
        ? `O ficheiro é demasiado grande (máximo ${TAMANHO_MAXIMO_MB} MB)`
        : `Erro no upload: ${err.message}`;
    return res.status(400).json({ message: mensagem });
  }

  // Body that is not valid JSON (thrown by express.json())
  if (err.type === "entity.parse.failed") {
    return res
      .status(400)
      .json({ message: "O corpo do pedido não é JSON válido" });
  }

  // Known errors created with a status (e.g. the upload file filter)
  const status = err.status || err.statusCode;
  if (Number.isInteger(status) && status >= 400 && status < 500) {
    return res.status(status).json({ message: err.message });
  }

  // Unexpected error: full details in the log, nothing internal to the client
  console.error(`[${req.method} ${req.originalUrl}]`, err);
  res.status(500).json({ message: MENSAGEM_ERRO_INTERNO });
}

module.exports = errorHandler;
