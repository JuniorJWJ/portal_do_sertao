const GeneroLiterario = require('../model/GeneroLiterario');

module.exports = {
  async get(req, res) {
    return res.json({ generoLiterario: await GeneroLiterario.get() });
  },
  async show(req, res) {
    return res.json({
      generoLiterario: await GeneroLiterario.show(req.params.id),
    });
  },
};
