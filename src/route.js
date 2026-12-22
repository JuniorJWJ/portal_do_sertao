const express = require('express');
const multer = require('multer');
const multerConfig = require('./config/multer');
const { eAdmin, requireAdmin, optionalAuth } = require('../middlewares/auth');

// Express 4 não captura rejeições de handlers async: embrulha todos.
const wrap = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);
const load = (p) =>
  Object.fromEntries(
    Object.entries(require(p)).map(([k, fn]) => [k, wrap(fn)]),
  );

const indexController = load('./controllers/IndexController');
const autorController = load('./controllers/AutorController');
const obraController = load('./controllers/ObraController');
const generoLiterarioController = load('./controllers/GeneroLiterarioController');
const cidadeController = load('./controllers/CidadeController');

const upload = multer(multerConfig);
const single = upload.single('file');
const obraFiles = upload.fields([
  { name: 'file', maxCount: 1 },
  { name: 'audioFile', maxCount: 1 },
]);

const route = express.Router();

// Home
route.get('/', indexController.get);

// Autor
route.get('/lista_autor', autorController.get);
route.get('/lista_autor_adm', eAdmin, requireAdmin, autorController.get_all);
route.get('/lista_autor/cidade/:id', autorController.show_cidade);
route.get('/autor/:id', optionalAuth, autorController.show);
route.post('/create_autor', single, autorController.create);
route.put('/autor/update/:id', eAdmin, single, autorController.update);
route.patch('/autor/approv/:id', eAdmin, requireAdmin, autorController.approv);
route.delete('/autor/delete/:id', eAdmin, requireAdmin, autorController.delete);
route.post('/autor/log', autorController.log_user);
route.get('/profile/autor', eAdmin, autorController.profile);

// Obra
route.get('/lista_obra', obraController.get);
route.get('/lista_obra_adm', eAdmin, requireAdmin, obraController.get_all);
route.get('/lista_obra/genero/:id', obraController.show_genero);
route.get('/lista_obra/autor/:id', optionalAuth, obraController.show_autor);
route.get('/obra/:id', optionalAuth, obraController.show);
route.post('/create_obra', eAdmin, obraFiles, obraController.create);
route.put('/obra/update/:id', eAdmin, obraFiles, obraController.update);
route.patch('/obra/approv/:id', eAdmin, requireAdmin, obraController.approv);
route.delete('/obra/delete/:id', eAdmin, obraController.delete);

// Cidade
route.get('/lista_cidade', cidadeController.get);
route.get('/cidade/:id', cidadeController.show);

// Gênero literário
route.get('/lista_generos_literarios', generoLiterarioController.get);
route.get('/genero_literario/:id', generoLiterarioController.show);

module.exports = route;
