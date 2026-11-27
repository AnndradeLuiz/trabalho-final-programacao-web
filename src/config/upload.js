const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const multer = require('multer');

const uploadsDir = path.join(__dirname, '..', '..', 'uploads');
fs.mkdirSync(uploadsDir, { recursive: true });

const IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const VIDEO_MIMES = new Set(['video/mp4', 'video/webm']);
const IMAGE_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp']);
const VIDEO_EXTS = new Set(['.mp4', '.webm']);

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;   // 5 MB por foto
const MAX_VIDEO_BYTES = 25 * 1024 * 1024;  // 25 MB por vídeo
const MAX_ANUNCIO_FILES = 10;

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const nome = `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${ext}`;
    cb(null, nome);
  },
});

function fileFilterImagens(req, file, cb) {
  const ext = path.extname(file.originalname).toLowerCase();
  if (IMAGE_MIMES.has(file.mimetype) && IMAGE_EXTS.has(ext)) {
    return cb(null, true);
  }
  const err = new Error('Formato de imagem inválido. Use JPG, PNG ou WEBP.');
  err.statusCode = 400;
  return cb(err);
}

function fileFilterMidias(req, file, cb) {
  const ext = path.extname(file.originalname).toLowerCase();
  const isImage = IMAGE_MIMES.has(file.mimetype) && IMAGE_EXTS.has(ext);
  const isVideo = VIDEO_MIMES.has(file.mimetype) && VIDEO_EXTS.has(ext);

  if (isImage || isVideo) {
    return cb(null, true);
  }
  const err = new Error('Formato inválido. Envie fotos (JPG, PNG, WEBP) ou vídeos (MP4, WEBM).');
  err.statusCode = 400;
  return cb(err);
}

const uploadFotoPerfil = multer({
  storage,
  fileFilter: fileFilterImagens,
  limits: { fileSize: MAX_IMAGE_BYTES, files: 1 },
});

const uploadMidiasAnuncio = multer({
  storage,
  fileFilter: fileFilterMidias,
  limits: { fileSize: MAX_VIDEO_BYTES, files: MAX_ANUNCIO_FILES },
});

function removerArquivos(files = []) {
  for (const file of files) {
    if (file && file.path && fs.existsSync(file.path)) {
      fs.unlink(file.path, () => {});
    }
  }
}

// Garante que fotos enviadas junto com vídeos não passem de 5 MB
function validarLimitesMidia(req, res, next) {
  const arquivos = req.files || [];
  for (const file of arquivos) {
    if (IMAGE_MIMES.has(file.mimetype) && file.size > MAX_IMAGE_BYTES) {
      removerArquivos(arquivos);
      return res.status(400).json({
        erro: `A imagem "${file.originalname}" excede o limite de 5 MB por foto.`,
      });
    }
  }
  return next();
}

module.exports = {
  uploadsDir,
  uploadFotoPerfil,
  uploadMidiasAnuncio,
  validarLimitesMidia,
  removerArquivos,
};
