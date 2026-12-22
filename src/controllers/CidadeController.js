const Cidade = require('../model/Cidade');

module.exports = {
  async get(req, res) {
    return res.json({ cidade: await Cidade.get() });
  },
  async show(req, res) {
    return res.json({ cidade: await Cidade.show(req.params.id) });
  },
};
