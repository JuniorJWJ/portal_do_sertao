const multer = require('multer');
const path = require('path');
const crypto = require('crypto');

const uploadsDir = path.resolve(__dirname, '..', '..', 'tmp', 'uploads');
const appApiUrl = (process.env.APP_API_URL || '').replace(/\/$/, '');

// Tipo permitido por campo: a foto do autor e o PDF da obra chegam em `file`,
// o áudio em `audioFile`. Extensão precisa bater com o MIME declarado.
const ALLOWED = {
  'image/jpeg': ['.jpg', '.jpeg'],
  'image/pjpeg': ['.jpg', '.jpeg'],
  'image/png': ['.png'],
  'image/gif': ['.gif'],
  'application/pdf': ['.pdf'],
  'audio/mpeg': ['.mp3'],
  'audio/wav': ['.wav'],
  'audio/x-wav': ['.wav'],
  'audio/ogg': ['.ogg', '.oga'],
  'audio/mp4': ['.m4a', '.mp4'],
};

function safeName(originalname) {
  const base = path.basename(originalname).replace(/[^\w.\-]+/g, '_');
  return `${crypto.randomBytes(16).toString('hex')}-${base}`;
}

function fileFilter(req, file, cb) {
  const exts = ALLOWED[file.mimetype];
  const ext = path.extname(file.originalname).toLowerCase();
  const isAudio = file.mimetype.startsWith('audio/');
  const fieldOk = file.fieldname === 'audioFile' ? isAudio : !isAudio;

  if (exts && exts.includes(ext) && fieldOk) return cb(null, true);
  const err = new Error('Tipo de arquivo não permitido.');
  err.status = 400;
  return cb(err);
}

function buildStorage() {
  if (process.env.STORAGE_TYPE === 's3') {
    const aws = require('aws-sdk');
    const multerS3 = require('multer-s3');
    require('./aws');
    return multerS3({
      s3: new aws.S3({ region: process.env.AWS_DEFAULT_REGION }),
      bucket: process.env.BUCKET_NAME,
      contentType: multerS3.AUTO_CONTENT_TYPE,
      acl: 'public-read',
      key: (req, file, cb) => cb(null, safeName(file.originalname)),
    });
  }

  return multer.diskStorage({
    destination: uploadsDir,
    filename: (req, file, cb) => cb(null, safeName(file.originalname)),
  });
}

module.exports = {
  storage: buildStorage(),
  limits: { fileSize: 15 * 1024 * 1024 },
  fileFilter,
};

/** URL pública de um arquivo enviado (`/images`, `/pdf` ou `/audios`). */
module.exports.fileUrl = (file, folder) => {
  if (!file) return '';
  return process.env.STORAGE_TYPE === 's3'
    ? file.location
    : `${appApiUrl}/${folder}/${file.filename}`;
};
