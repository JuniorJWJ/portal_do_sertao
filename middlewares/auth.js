const jwt = require('jsonwebtoken');
const Autor = require('../src/model/Autor');

function getBearerToken(req) {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  return scheme === 'Bearer' && token ? token : null;
}

/** Decodifica o token e carrega o autor do banco (ou null se inválido). */
async function resolveUser(req) {
  const token = getBearerToken(req);
  const secret = process.env.TOKEN_JWT;
  if (!token || !secret) return null;

  try {
    const { id } = jwt.verify(token, secret);
    const [autor] = await Autor.show(id);
    return autor && autor.aprovado === 1 ? autor : null;
  } catch {
    return null;
  }
}

module.exports = {
  /** Exige usuário autenticado (qualquer perfil). Popula `req.user`. */
  async eAdmin(req, res, next) {
    if (!process.env.TOKEN_JWT) {
      return res
        .status(500)
        .json({ erro: true, mensagem: 'Erro de configuração do servidor.' });
    }

    const user = await resolveUser(req);
    if (!user) {
      return res.status(401).json({
        erro: true,
        mensagem: 'Sessão inválida ou expirada. Faça login novamente.',
      });
    }

    req.user = user;
    return next();
  },

  /** Exige administrador. Usar sempre depois de `eAdmin`. */
  requireAdmin(req, res, next) {
    if (req.user?.adm !== 1) {
      return res
        .status(403)
        .json({ erro: true, mensagem: 'Acesso restrito a administradores.' });
    }
    return next();
  },

  /** Popula `req.user` quando houver token válido; nunca bloqueia. */
  async optionalAuth(req, res, next) {
    req.user = await resolveUser(req);
    return next();
  },
};
