const multer = require("multer");
const path = require("path");

// Shared upload configuration for product images and the store logo
const TAMANHO_MAXIMO_MB = 2;
const TIPOS_PERMITIDOS = ["image/jpeg", "image/png", "image/webp", "image/gif"];

const storage = multer.diskStorage({
  destination: (req, file, cb) =>
    cb(null, path.join(__dirname, "..", "uploads")),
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

module.exports = { upload, TAMANHO_MAXIMO_MB };
