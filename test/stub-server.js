// API com dados em memória, sem PostgreSQL: para desenvolver/validar o
// frontend localmente. Uso: `node test/stub-server.js` (porta 3000).
// Logins: admin@portal.local / maria@portal.local, senha 123456.
const path = require('path');
const bcrypt = require('bcryptjs');
const { randomUUID } = require('crypto');

process.env.TOKEN_JWT = process.env.TOKEN_JWT || 'stub-secret';
process.env.APP_API_URL = process.env.APP_API_URL || 'http://localhost:3000';
process.env.STORAGE_TYPE = 'local';
process.env.PORT = process.env.PORT || '3000';

const API = process.env.APP_API_URL;
const HASH = bcrypt.hashSync('123456', 4);
const img = (f) => `${API}/images/${f}`;
const pdf = (f) => `${API}/pdf/${f}`;

const cidades = [
  { id: 8, nome: 'Feira de Santana' },
  { id: 10, nome: 'Irará' },
  { id: 13, nome: 'Santo Estêvão' },
];
const generos = [
  { id: 3, nome: 'Suspense' },
  { id: 11, nome: 'Poema' },
  { id: 14, nome: 'Cordel' },
  { id: 16, nome: 'Crônica Literária' },
];
const autores = [
  { id: 'a1', nome: 'Admin Portal', profissao: 'Administrador', biografia: 'Conta administrativa.', email: 'admin@portal.local', endereco_foto: img('seed-admin-portal.svg'), genero: 'Prefiro não informar', cor_de_pele: 'Parda', id_cidade: 8, adm: 1, aprovado: 1 },
  { id: 'u1', nome: 'Maria do Sertão', profissao: 'Poeta', biografia: 'Autora de poemas sobre memória e feira livre.', email: 'maria@portal.local', endereco_foto: img('seed-maria-do-sertao.svg'), genero: 'Feminino', cor_de_pele: 'Parda', id_cidade: 8, adm: 0, aprovado: 1 },
  { id: 'u2', nome: 'João Cordelista', profissao: 'Cordelista', biografia: 'Narrativas de humor e cotidiano.', email: 'joao@portal.local', endereco_foto: img('seed-joao-cordelista.svg'), genero: 'Masculino', cor_de_pele: 'Preta', id_cidade: 10, adm: 0, aprovado: 1 },
  { id: 'u3', nome: 'Ana Feira', profissao: 'Professora', biografia: 'Pesquisadora de literatura regional.', email: 'ana@portal.local', endereco_foto: img('seed-ana-feira.svg'), genero: 'Feminino', cor_de_pele: 'Branca', id_cidade: 13, adm: 0, aprovado: 0 },
];
const obras = [
  { id: 'o1', nome: 'Caminhos de Feira', id_autor: 'u1', id_genero_literario: 11, endereco_pdf: pdf('seed-caminhos-de-feira.pdf'), endereco_audio: '', endereco_video: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', aprovado: 1 },
  { id: 'o2', nome: 'A Feira Antes do Sol', id_autor: 'u1', id_genero_literario: 16, endereco_pdf: pdf('seed-a-feira-antes-do-sol.pdf'), endereco_audio: '', endereco_video: '', aprovado: 0 },
  { id: 'o3', nome: 'O Romance do Licuri', id_autor: 'u2', id_genero_literario: 14, endereco_pdf: pdf('seed-o-romance-do-licuri.pdf'), endereco_audio: '', endereco_video: '', aprovado: 1 },
  { id: 'o4', nome: 'Noite em Santo Estêvão', id_autor: 'u3', id_genero_literario: 3, endereco_pdf: pdf('seed-noite-em-santo-estevao.pdf'), endereco_audio: '', endereco_video: '', aprovado: 0 },
];

const byId = (list, id) => list.filter((x) => String(x.id) === String(id));
const pub = ({ password, ...a }) => a; // eslint-disable-line no-unused-vars

function stub(modulePath, impl) {
  const full = require.resolve(path.join(__dirname, '..', 'src', modulePath));
  require.cache[full] = { id: full, filename: full, loaded: true, exports: impl };
}

stub('model/Autor.js', {
  get: async () => autores.filter((a) => a.aprovado === 1).map(pub),
  get_all: async () => autores.map(pub),
  show: async (id) => byId(autores, id).map(pub),
  show_cidade: async (id) =>
    autores.filter((a) => a.aprovado === 1 && String(a.id_cidade) === String(id)).map(pub),
  show_email: async (email) =>
    autores
      .filter((a) => a.email.toLowerCase() === email.toLowerCase())
      .map((a) => ({ ...a, password: HASH })),
  create: async (a) => {
    autores.push({ ...a, id: randomUUID(), adm: 0, aprovado: 0 });
  },
  update: async (a, id) => Object.assign(byId(autores, id)[0], a),
  approv: async (id) => (byId(autores, id)[0].aprovado = 1),
  delete: async (id) => autores.splice(autores.findIndex((a) => a.id === id), 1),
});
stub('model/Obra.js', {
  get: async () => obras.filter((o) => o.aprovado === 1),
  getAll: async () => obras,
  get_home: async () => obras.filter((o) => o.aprovado === 1).slice(0, 5),
  show: async (id) => byId(obras, id),
  show_genero: async (id) =>
    obras.filter((o) => o.aprovado === 1 && String(o.id_genero_literario) === String(id)),
  show_autor: async (id, all) =>
    obras.filter((o) => o.id_autor === id && (all || o.aprovado === 1)),
  create: async (o) => {
    obras.push({ ...o, id: randomUUID(), aprovado: 0 });
  },
  update: async (o, id) => Object.assign(byId(obras, id)[0], o),
  approv: async (id) => (byId(obras, id)[0].aprovado = 1),
  delete: async (id) => obras.splice(obras.findIndex((o) => o.id === id), 1),
});
stub('model/Cidade.js', { get: async () => cidades, show: async (id) => byId(cidades, id) });
stub('model/GeneroLiterario.js', { get: async () => generos, show: async (id) => byId(generos, id) });

require('../src/server');
console.log('API stub (sem banco) pronta. Logins: admin@portal.local | maria@portal.local / 123456');
