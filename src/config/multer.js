const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

const uploadsDir = path.resolve(__dirname, '..', '..', 'tmp', 'uploads');
const appApiUrl = (process.env.APP_API_URL || '').replace(/\/$/, '');

// Cada rota declara o tipo esperado por campo: foto do autor é imagem,
// obra é PDF em `file` e áudio em `audioFile`. Extensão precisa bater com o MIME.
const KINDS = {
  image: {
    'image/jpeg': ['.jpg', '.jpeg'],
    'image/pjpeg': ['.jpg', '.jpeg'],
    'image/png': ['.png'],
  },
  pdf: { 'application/pdf': ['.pdf'] },
  audio: {
    'audio/mpeg': ['.mp3'],
    'audio/wav': ['.wav'],
    'audio/x-wav': ['.wav'],
    'audio/ogg': ['.ogg', '.oga'],
    'audio/mp4': ['.m4a', '.mp4'],
  },
};

const MB = 1024 * 1024;

function safeName(originalname) {
  const base = path.basename(originalname).replace(/[^\w.\-]+/g, '_');
  return `${crypto.randomBytes(16).toString('hex')}-${base}`;
}

const storage = multer.diskStorage({
  destination: uploadsDir,
  filename: (req, file, cb) => cb(null, safeName(file.originalname)),
});

function makeUpload(fieldKinds, fileSize) {
  return multer({
    storage,
    limits: { fileSize },
    fileFilter(req, file, cb) {
      const allowed = KINDS[fieldKinds[file.fieldname]] || {};
      const exts = allowed[file.mimetype];
      const ext = path.extname(file.originalname).toLowerCase();
      if (exts && exts.includes(ext)) return cb(null, true);
      const err = new Error('Tipo de arquivo não permitido para este campo.');
      err.status = 400;
      return cb(err);
    },
  });
}

/** Foto de autor: campo `file`, imagem até 5 MB. */
const imageUpload = makeUpload({ file: 'image' }, 5 * MB).single('file');

/** Obra: `file` PDF e `audioFile` áudio, até 15 MB cada. */
const obraUpload = makeUpload({ file: 'pdf', audioFile: 'audio' }, 15 * MB).fields([
  { name: 'file', maxCount: 1 },
  { name: 'audioFile', maxCount: 1 },
]);

/** Apaga os arquivos recebidos quando a requisição termina com erro (4xx/5xx). */
function discardOnError(req, res, next) {
  res.on('finish', () => {
    if (res.statusCode < 400) return;
    const files = req.file ? [req.file] : Object.values(req.files || {}).flat();
    files.forEach((f) => fs.unlink(f.path, () => {}));
  });
  next();
}

/** URL pública de um arquivo enviado (`/images`, `/pdf` ou `/audios`). */
const fileUrl = (file, folder) =>
  file ? `${appApiUrl}/${folder}/${file.filename}` : '';

module.exports = { imageUpload, obraUpload, discardOnError, fileUrl, uploadsDir };
