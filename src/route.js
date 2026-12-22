const express = require('express');
const rateLimit = require('express-rate-limit');
const { imageUpload, obraUpload, discardOnError } = require('./config/multer');
const { eAdmin, requireAdmin, optionalAuth } = require('../middlewares/auth');

// Express 4 não captura rejeições de handlers async: embrulha todos.
const wrap = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);
const load = (p) =>
  Object.fromEntries(
    Object.entries(require(p)).map(([k, fn]) => [k, wrap(fn)]),
  );

const autorController = load('./controllers/AutorController');
const obraController = load('./controllers/ObraController');
const generoLiterarioController = load('./controllers/GeneroLiterarioController');
const cidadeController = load('./controllers/CidadeController');

const limiter = (windowMs, limit) =>
  rateLimit({
    windowMs,
    limit,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { erro: true, mensagem: 'Muitas tentativas. Aguarde e tente novamente.' },
  });
const loginLimiter = limiter(15 * 60 * 1000, 20);
const signupLimiter = limiter(60 * 60 * 1000, 10);

const route = express.Router();

// Autor
route.get('/lista_autor', autorController.get);
route.get('/lista_autor_adm', eAdmin, requireAdmin, autorController.get_all);
route.get('/autor/:id', optionalAuth, autorController.show);
route.post('/create_autor', signupLimiter, discardOnError, imageUpload, autorController.create);
route.put('/autor/update/:id', eAdmin, discardOnError, imageUpload, autorController.update);
route.patch('/autor/approv/:id', eAdmin, requireAdmin, autorController.approv);
route.delete('/autor/delete/:id', eAdmin, requireAdmin, autorController.delete);
route.post('/autor/log', loginLimiter, autorController.log_user);
route.get('/profile/autor', eAdmin, autorController.profile);

// Obra
route.get('/lista_obra', obraController.get);
route.get('/lista_obra_adm', eAdmin, requireAdmin, obraController.get_all);
route.get('/lista_obra/autor/:id', optionalAuth, obraController.show_autor);
route.get('/obra/:id', optionalAuth, obraController.show);
route.post('/create_obra', eAdmin, discardOnError, obraUpload, obraController.create);
route.put('/obra/update/:id', eAdmin, discardOnError, obraUpload, obraController.update);
route.patch('/obra/approv/:id', eAdmin, requireAdmin, obraController.approv);
route.delete('/obra/delete/:id', eAdmin, obraController.delete);

// Cidade
route.get('/lista_cidade', cidadeController.get);
route.get('/cidade/:id', cidadeController.show);

// Gênero literário
route.get('/lista_generos_literarios', generoLiterarioController.get);
route.get('/genero_literario/:id', generoLiterarioController.show);

module.exports = route;
