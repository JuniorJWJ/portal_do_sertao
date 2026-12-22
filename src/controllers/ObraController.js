const Obra = require('../model/Obra');
const Autor = require('../model/Autor');
const { fileUrl } = require('../config/multer');

const fail = (res, status, mensagem) =>
  res.status(status).json({ erro: true, mensagem });

const isOwnerOrAdmin = (user, idAutor) =>
  Boolean(user) && (user.adm === 1 || user.id === idAutor);

const first = (files, field) => files?.[field]?.[0];

module.exports = {
  async get(req, res) {
    return res.json({ obra: await Obra.get() });
  },

  async get_all(req, res) {
    return res.json({ obra: await Obra.getAll() });
  },

  async create(req, res) {
    const b = req.body;
    const pdf = first(req.files, 'file');
    if (!String(b.nome || '').trim() || !b.select_genero_literario || !pdf) {
      return fail(res, 400, 'Preencha todos os dados para completar o cadastro.');
    }

    // Admin pode cadastrar em nome de outro autor aprovado.
    let idAutor = req.user.id;
    if (req.user.adm === 1 && b.select_autor) {
      const [alvo] = await Autor.show(b.select_autor);
      if (!alvo || alvo.aprovado !== 1) {
        return fail(res, 400, 'Selecione um autor aprovado.');
      }
      idAutor = alvo.id;
    }

    const obra = {
      nome: b.nome.trim(),
      id_autor: idAutor,
      id_genero_literario: b.select_genero_literario,
      endereco_pdf: fileUrl(pdf, 'pdf'),
      endereco_audio: fileUrl(first(req.files, 'audioFile'), 'audios'),
      endereco_video: (b.endereco_video || '').trim(),
    };
    await Obra.create(obra);
    return res.status(201).json({ mensagem: 'Obra registrada com sucesso!', obra });
  },

  async delete(req, res) {
    const [obra] = await Obra.show(req.params.id);
    if (!obra) return fail(res, 404, 'Obra não encontrada!');
    if (!isOwnerOrAdmin(req.user, obra.id_autor)) {
      return fail(res, 403, 'Você não tem permissão para excluir esta obra!');
    }

    await Obra.delete(obra.id);
    return res.json({ mensagem: 'Obra excluída com sucesso!' });
  },

  async update(req, res) {
    const [atual] = await Obra.show(req.params.id);
    if (!atual) return fail(res, 404, 'Obra a ser atualizada não encontrada!');
    if (!isOwnerOrAdmin(req.user, atual.id_autor)) {
      return fail(res, 403, 'Você não tem permissão para atualizar esta obra.');
    }

    const b = req.body;
    const isAdmin = req.user.adm === 1;
    const pdf = first(req.files, 'file');
    const audio = first(req.files, 'audioFile');

    // Admin pode transferir a obra, mas só para autor aprovado.
    let idAutor = atual.id_autor;
    if (isAdmin && b.select_autor && b.select_autor !== atual.id_autor) {
      const [alvo] = await Autor.show(b.select_autor);
      if (!alvo || alvo.aprovado !== 1) {
        return fail(res, 400, 'Selecione um autor aprovado.');
      }
      idAutor = alvo.id;
    }

    await Obra.update(
      {
        nome: (b.nome || atual.nome).trim(),
        id_autor: idAutor,
        id_genero_literario:
          b.select_genero_literario || atual.id_genero_literario,
        endereco_pdf: pdf ? fileUrl(pdf, 'pdf') : atual.endereco_pdf,
        endereco_audio: audio ? fileUrl(audio, 'audios') : atual.endereco_audio,
        endereco_video:
          b.endereco_video !== undefined
            ? b.endereco_video.trim()
            : atual.endereco_video,
        // Edição do próprio autor volta para a fila de aprovação; admin mantém.
        aprovado: isAdmin ? atual.aprovado : 0,
      },
      atual.id,
    );
    return res.json({ mensagem: 'Obra atualizada com sucesso!' });
  },

  async approv(req, res) {
    const [obra] = await Obra.show(req.params.id);
    if (!obra) return fail(res, 404, 'Nenhuma obra encontrada para aprovação!');

    await Obra.approv(obra.id);
    return res.json({ mensagem: 'Obra aprovada com sucesso!' });
  },

  /** Pública para obras aprovadas; pendentes só para o dono ou admin. */
  async show(req, res) {
    const [obra] = await Obra.show(req.params.id);
    if (!obra || (obra.aprovado !== 1 && !isOwnerOrAdmin(req.user, obra.id_autor))) {
      return fail(res, 404, 'Nenhuma obra encontrada!');
    }
    return res.json({ erro: false, obra: [obra] });
  },

  /** Dono e admin veem também as obras pendentes. */
  async show_autor(req, res) {
    const all = isOwnerOrAdmin(req.user, req.params.id);
    return res.json({
      erro: false,
      obra: await Obra.show_autor(req.params.id, all),
    });
  },
};
