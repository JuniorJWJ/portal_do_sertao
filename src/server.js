require('dotenv').config();

const express = require('express');
const helmet = require('helmet');
const multer = require('multer');
const route = require('./route');
const corsMiddleware = require('../middlewares/cors.js');
const { uploadsDir } = require('./config/multer');

const server = express();

// Atrás de um proxy reverso (nginx na VPS) o IP real vem no X-Forwarded-For.
if (process.env.TRUST_PROXY) server.set('trust proxy', Number(process.env.TRUST_PROXY));

// API JSON consumida por outra origem: imagens/PDF precisam carregar no
// frontend, então CORP cross-origin e sem X-Frame-Options; CSP não se aplica.
server.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    frameguard: false,
  }),
);
server.use(corsMiddleware);
server.use(express.urlencoded({ extended: true, limit: '1mb' }));
server.use(express.json({ limit: '1mb' }));

server.use('/images', express.static(uploadsDir));
server.use('/pdf', express.static(uploadsDir));
server.use('/audios', express.static(uploadsDir));

server.use(route);

server.use((req, res) => {
  res.status(404).json({ erro: true, mensagem: 'Rota não encontrada.' });
});

// Erros do PostgreSQL que vêm de entrada do usuário, não de falha do servidor.
const PG_ERRORS = {
  '22P02': [404, 'Registro não encontrado.'], // id com formato inválido
  23503: [400, 'Referência inválida.'], // FK: cidade, gênero ou autor inexistente
  23505: [409, 'Já existe um registro com esse valor.'], // e-mail duplicado
};

// Resposta JSON uniforme para qualquer erro (multer, CORS, banco, etc.).
// eslint-disable-next-line no-unused-vars
server.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    const mensagem =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'Arquivo muito grande.'
        : 'Falha no envio do arquivo.';
    return res.status(400).json({ erro: true, mensagem });
  }
  if (err.status) {
    return res.status(err.status).json({ erro: true, mensagem: err.message });
  }
  if (err.message === 'Origem não permitida pelo CORS.') {
    return res.status(403).json({ erro: true, mensagem: err.message });
  }
  if (PG_ERRORS[err.code]) {
    const [status, mensagem] = PG_ERRORS[err.code];
    return res.status(status).json({ erro: true, mensagem });
  }

  console.error(err);
  return res
    .status(500)
    .json({ erro: true, mensagem: 'Erro interno do servidor.' });
});

if (require.main === module) {
  const port = Number(process.env.PORT || 3000);
  const listener = server.listen(port, () => {
    console.log(`Backend rodando em http://localhost:${port}`);
  });
  listener.on('error', (error) => {
    if (error.code === 'EADDRINUSE') {
      console.error(`A porta ${port} já está em uso. Defina outra com PORT=3001.`);
      process.exit(1);
    }
    throw error;
  });
}

module.exports = server;
