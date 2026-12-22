const db = require('../db/config');

module.exports = {
  async get() {
    const { rows } = await db.query('SELECT * FROM cidade ORDER BY nome');
    return rows;
  },

  async show(id) {
    const { rows } = await db.query(
      'SELECT id, nome FROM cidade WHERE id = $1',
      [id],
    );
    return rows;
  },
};
