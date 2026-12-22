const db = require('../db/config');
const { randomUUID } = require('crypto');

module.exports = {
  async get() {
    const { rows } = await db.query(
      'SELECT * FROM obra WHERE aprovado = 1 ORDER BY nome',
    );
    return rows;
  },

  async getAll() {
    const { rows } = await db.query('SELECT * FROM obra ORDER BY aprovado, nome');
    return rows;
  },

  async get_home() {
    const { rows } = await db.query(
      `SELECT o.nome, o.id, o.id_genero_literario, o.endereco_pdf, a.nome AS autor
       FROM obra o JOIN autor a ON o.id_autor = a.id
       WHERE o.aprovado = 1
       ORDER BY o.nome LIMIT 5`,
    );
    return rows;
  },

  async create(o) {
    await db.query(
      `INSERT INTO obra (id, nome, id_autor, id_genero_literario, endereco_video,
         endereco_pdf, endereco_audio)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        randomUUID(),
        o.nome,
        o.id_autor,
        o.id_genero_literario,
        o.endereco_video || '',
        o.endereco_pdf || '',
        o.endereco_audio || '',
      ],
    );
  },

  async delete(id) {
    await db.query('DELETE FROM obra WHERE id = $1', [id]);
  },

  async update(o, id) {
    await db.query(
      `UPDATE obra SET nome = $1, id_autor = $2, endereco_pdf = $3,
         endereco_audio = $4, id_genero_literario = $5, endereco_video = $6,
         aprovado = $7
       WHERE id = $8`,
      [
        o.nome,
        o.id_autor,
        o.endereco_pdf,
        o.endereco_audio,
        o.id_genero_literario,
        o.endereco_video,
        o.aprovado,
        id,
      ],
    );
  },

  async approv(id) {
    await db.query('UPDATE obra SET aprovado = 1 WHERE id = $1', [id]);
  },

  async show(id) {
    const { rows } = await db.query('SELECT * FROM obra WHERE id = $1', [id]);
    return rows;
  },

  async show_genero(idGenero) {
    const { rows } = await db.query(
      'SELECT * FROM obra WHERE id_genero_literario = $1 AND aprovado = 1 ORDER BY nome',
      [idGenero],
    );
    return rows;
  },

  /** `all = true` inclui obras pendentes (dono ou administrador). */
  async show_autor(idAutor, all = false) {
    const { rows } = await db.query(
      `SELECT * FROM obra WHERE id_autor = $1 ${all ? '' : 'AND aprovado = 1'}
       ORDER BY nome`,
      [idAutor],
    );
    return rows;
  },
};
