const db = require('../db/config');
const { randomUUID } = require('crypto');

// Nunca expor o hash da senha fora do login.
const PUBLIC_COLUMNS = `id, nome, profissao, biografia, email, endereco_foto,
  genero, cor_de_pele, id_cidade, adm, aprovado`;

module.exports = {
  async get() {
    const { rows } = await db.query(
      `SELECT ${PUBLIC_COLUMNS} FROM autor WHERE aprovado = 1 ORDER BY nome`,
    );
    return rows;
  },

  async get_all() {
    const { rows } = await db.query(
      `SELECT ${PUBLIC_COLUMNS} FROM autor ORDER BY aprovado, nome`,
    );
    return rows;
  },

  async create(a) {
    await db.query(
      `INSERT INTO autor (id, nome, profissao, biografia, email, endereco_foto,
         genero, cor_de_pele, id_cidade, password, adm, aprovado)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 0, 0)`,
      [
        randomUUID(),
        a.nome,
        a.profissao,
        a.biografia,
        a.email,
        a.endereco_foto || '',
        a.genero,
        a.cor_de_pele,
        a.id_cidade,
        a.password,
      ],
    );
  },

  async delete(id) {
    await db.query('DELETE FROM autor WHERE id = $1', [id]);
  },

  async update(a, id) {
    await db.query(
      `UPDATE autor SET nome = $1, profissao = $2, email = $3, endereco_foto = $4,
         biografia = $5, genero = $6, id_cidade = $7, cor_de_pele = $8
       WHERE id = $9`,
      [
        a.nome,
        a.profissao,
        a.email,
        a.endereco_foto,
        a.biografia,
        a.genero,
        a.id_cidade,
        a.cor_de_pele,
        id,
      ],
    );
  },

  async approv(id) {
    await db.query('UPDATE autor SET aprovado = 1 WHERE id = $1', [id]);
  },

  async show(id) {
    const { rows } = await db.query(
      `SELECT ${PUBLIC_COLUMNS} FROM autor WHERE id = $1`,
      [id],
    );
    return rows;
  },

  async show_cidade(idCidade) {
    const { rows } = await db.query(
      `SELECT ${PUBLIC_COLUMNS} FROM autor
       WHERE id_cidade = $1 AND aprovado = 1 ORDER BY nome`,
      [idCidade],
    );
    return rows;
  },

  /** Inclui o hash da senha: uso exclusivo do login e da checagem de duplicidade. */
  async show_email(email) {
    const { rows } = await db.query(
      `SELECT ${PUBLIC_COLUMNS}, password FROM autor WHERE lower(email) = lower($1)`,
      [email],
    );
    return rows;
  },
};
