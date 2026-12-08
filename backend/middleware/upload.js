const multer = require("multer");
const path = require("path");
const fs = require("fs/promises");

const PASTA_UPLOADS = path.join(__dirname, "..", "uploads");

// Shared upload configuration for product images and the store logo
const TAMANHO_MAXIMO_MB = 2;
const TIPOS_PERMITIDOS = ["image/jpeg", "image/png", "image/webp", "image/gif"];

const storage = multer.diskStorage({
  destination: (req, file, cb) =>
    cb(null, PASTA_UPLOADS),
  filename: (req, file, cb) => {
    const nomeUnico = `${Date.now()}-${file.originalname}`;
    cb(null, nomeUnico);
  },
});

function fileFilter(req, file, cb) {
  if (TIPOS_PERMITIDOS.includes(file.mimetype)) {
    return cb(null, true);
  }
  const erro = new Error(
    "Só são aceites imagens (JPEG, PNG, WebP ou GIF)"
  );
  erro.status = 400;
  cb(erro);
}

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: TAMANHO_MAXIMO_MB * 1024 * 1024 },
});

// Deletes files from uploads/ given their public URLs ("/uploads/<file>").
// Only the base name is used, so a stored URL can never point outside the
// folder; files that no longer exist are ignored.
async function apagarFicheiros(urls) {
  const ficheiros = urls.filter(
    (url) => typeof url === "string" && url.startsWith("/uploads/")
  );
  await Promise.all(
    ficheiros.map((url) =>
      fs.unlink(path.join(PASTA_UPLOADS, path.basename(url))).catch((err) => {
        if (err.code !== "ENOENT") console.error("Erro ao apagar ficheiro", err);
      })
    )
  );
}

// URLs of the files multer saved for the current request
function ficheirosDoPedido(req) {
  return Object.values(req.files || {})
    .flat()
    .map((f) => `/uploads/${f.filename}`);
}

module.exports = {
  upload,
  TAMANHO_MAXIMO_MB,
  apagarFicheiros,
  ficheirosDoPedido,
};
