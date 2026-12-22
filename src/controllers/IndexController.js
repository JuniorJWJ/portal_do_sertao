const Obra = require('../model/Obra');

module.exports = {
  async get(req, res) {
    return res.json({ obra: await Obra.get_home() });
  },
};
