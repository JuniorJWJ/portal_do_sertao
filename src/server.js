require('dotenv').config();

const express = require('express');
const multer = require('multer');
const { resolve } = require('path');
const route = require('./route');
const corsMiddleware = require('../middlewares/cors.js');

const server = express();
const uploadsDir = resolve(__dirname, '..', 'tmp', 'uploads');

server.disable('x-powered-by');
server.use(corsMiddleware);
server.use(express.urlencoded({ extended: true, limit: '1mb' }));
server.use(express.json({ limit: '1mb' }));

// Arquivos enviados nunca são executados pelo navegador (sem sniffing de HTML).
const staticOpts = {
  setHeaders: (res) => res.setHeader('X-Content-Type-Options', 'nosniff'),
};
server.use('/images', express.static(uploadsDir, staticOpts));
server.use('/pdf', express.static(uploadsDir, staticOpts));
server.use('/audios', express.static(uploadsDir, staticOpts));

server.use(route);

server.use((req, res) => {
  res.status(404).json({ erro: true, mensagem: 'Rota não encontrada.' });
});

// Resposta JSON uniforme para qualquer erro (multer, CORS, banco, etc.).
// eslint-disable-next-line no-unused-vars
server.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    const mensagem =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'Arquivo muito grande. O limite é 15 MB.'
        : 'Falha no envio do arquivo.';
    return res.status(400).json({ erro: true, mensagem });
  }
  if (err.status) {
    return res.status(err.status).json({ erro: true, mensagem: err.message });
  }
  if (err.message === 'Origem não permitida pelo CORS.') {
    return res.status(403).json({ erro: true, mensagem: err.message });
  }

  console.error(err);
  return res
    .status(500)
    .json({ erro: true, mensagem: 'Erro interno do servidor.' });
});

const port = Number(process.env.PORT || 3000);

const listener = server.listen(port, () => {
  console.log(`Backend rodando em http://localhost:${port}`);
});

listener.on('error', (error) => {
  if (error.code === 'EADDRINUSE') {
    console.error(
      `A porta ${port} ja esta em uso. Feche o processo antigo ou defina outra porta com PORT=3001.`,
    );
    process.exit(1);
  }
  throw error;
});

module.exports = server;
