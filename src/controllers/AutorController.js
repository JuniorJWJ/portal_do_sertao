const Autor = require('../model/Autor');
const Cidade = require('../model/Cidade');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { fileUrl } = require('../config/multer');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD = 8;

const fail = (res, status, mensagem) =>
  res.status(status).json({ erro: true, mensagem });

// Corpo JSON pode trazer objetos/arrays onde se espera texto: bcrypt lança.
const isText = (v) => typeof v === 'string';

const isOwnerOrAdmin = (user, autorId) =>
  Boolean(user) && (user.adm === 1 || user.id === autorId);

module.exports = {
  async get(req, res) {
    const [autor, cidade] = await Promise.all([Autor.get(), Cidade.get()]);
    return res.json({ autor, cidade });
  },

  async get_all(req, res) {
    const [autor, cidade] = await Promise.all([Autor.get_all(), Cidade.get()]);
    return res.json({ autor, cidade });
  },

  async create(req, res) {
    const b = req.body;
    const required = [
      'nome',
      'profissao',
      'biografia',
      'email',
      'id_cidade',
      'genero',
      'cor_de_pele',
      'password',
    ];
    if (required.some((k) => !isText(b[k]) || !b[k].trim()) || !req.file) {
      return fail(res, 400, 'Preencha todos os dados para completar o cadastro.');
    }

    const email = b.email.trim().toLowerCase();
    if (!EMAIL_RE.test(email)) return fail(res, 400, 'E-mail inválido.');
    if (b.password.length < MIN_PASSWORD) {
      return fail(res, 400, `A senha deve ter ao menos ${MIN_PASSWORD} caracteres.`);
    }
    if ((await Autor.show_email(email)).length > 0) {
      return fail(res, 409, 'Já existe um autor com esse e-mail!');
    }

    await Autor.create({
      nome: b.nome.trim(),
      profissao: b.profissao.trim(),
      biografia: b.biografia.trim(),
      email,
      id_cidade: b.id_cidade,
      genero: b.genero,
      cor_de_pele: b.cor_de_pele,
      password: await bcrypt.hash(b.password, 8),
      endereco_foto: fileUrl(req.file, 'images'),
    });
    return res.status(201).json({ mensagem: 'Autor registrado com sucesso!' });
  },

  async delete(req, res) {
    const [autor] = await Autor.show(req.params.id);
    if (!autor) return fail(res, 404, 'Nenhum autor encontrado para deletar!');
    if (autor.id === req.user.id) {
      return fail(res, 400, 'Você não pode excluir a própria conta.');
    }

    await Autor.delete(autor.id);
    return res.json({ mensagem: 'Autor deletado com sucesso' });
  },

  async update(req, res) {
    const [atual] = await Autor.show(req.params.id);
    if (!atual) return fail(res, 404, 'Autor a ser atualizado não encontrado!');
    if (!isOwnerOrAdmin(req.user, atual.id)) {
      return fail(res, 403, 'Você não tem permissão para atualizar este autor.');
    }

    const b = req.body;
    const email = (b.email || atual.email).trim().toLowerCase();
    if (!EMAIL_RE.test(email)) return fail(res, 400, 'E-mail inválido.');
    if (email !== atual.email.toLowerCase()) {
      const [outro] = await Autor.show_email(email);
      if (outro && outro.id !== atual.id) {
        return fail(res, 409, 'Já existe um autor com esse e-mail!');
      }
    }

    await Autor.update(
      {
        nome: (b.nome || atual.nome).trim(),
        profissao: (b.profissao || atual.profissao || '').trim(),
        biografia: (b.biografia || atual.biografia || '').trim(),
        email,
        id_cidade: b.id_cidade || atual.id_cidade,
        genero: b.genero || atual.genero,
        cor_de_pele: b.cor_de_pele || atual.cor_de_pele,
        endereco_foto: req.file
          ? fileUrl(req.file, 'images')
          : atual.endereco_foto,
      },
      atual.id,
    );
    return res.json({ mensagem: 'Autor atualizado com sucesso!' });
  },

  async approv(req, res) {
    const [autor] = await Autor.show(req.params.id);
    if (!autor) return fail(res, 404, 'Nenhum autor encontrado para aprovação!');

    await Autor.approv(autor.id);
    return res.json({ mensagem: 'Autor aprovado com sucesso!' });
  },

  /** Público para autores aprovados; pendentes só para o próprio ou admin. */
  async show(req, res) {
    const [autor] = await Autor.show(req.params.id);
    if (!autor || (autor.aprovado !== 1 && !isOwnerOrAdmin(req.user, autor.id))) {
      return fail(res, 404, 'Nenhum autor encontrado!');
    }
    return res.json({ erro: false, autor: [autor] });
  },

  async show_cidade(req, res) {
    const autor = await Autor.show_cidade(req.params.id);
    return res.json({ erro: false, autor });
  },

  async log_user(req, res) {
    const { email, password } = req.body;
    if (!isText(email) || !isText(password) || !email || !password) {
      return fail(res, 400, 'Preencha todos os campos!');
    }

    const [user] = await Autor.show_email(email.trim());
    const ok = user && (await bcrypt.compare(password, user.password));
    if (!ok) return fail(res, 401, 'Usuário ou senha incorreta!');
    if (user.aprovado !== 1) {
      return fail(res, 403, 'Esse usuário ainda não foi aprovado.');
    }

    const token = jwt.sign(
      { id: user.id, adm: user.adm, nome: user.nome },
      process.env.TOKEN_JWT,
      { expiresIn: '8h' },
    );
    return res.json({
      erro: false,
      mensagem: 'Login realizado com sucesso!',
      token,
      id: user.id,
      adm: user.adm,
    });
  },

  async profile(req, res) {
    return res.json({ erro: false, autor: req.user });
  },
};
