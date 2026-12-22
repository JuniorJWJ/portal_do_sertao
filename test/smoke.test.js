// Teste de fumaça da API sem banco: os models são substituídos por stubs em
// memória. Roda com `npm test` (node:test, sem dependências extras).
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

process.env.TOKEN_JWT = 'segredo-de-teste';
process.env.PORT = '0';
process.env.APP_API_URL = 'http://api.test';

const ADMIN = { id: 'a1', nome: 'Admin', adm: 1, aprovado: 1, email: 'admin@t.io' };
const AUTOR = { id: 'u1', nome: 'Maria', adm: 0, aprovado: 1, email: 'maria@t.io' };
const PENDENTE = { id: 'u2', nome: 'Pendente', adm: 0, aprovado: 0, email: 'p@t.io' };
const HASH = bcrypt.hashSync('senha-certa', 4);
const autores = [ADMIN, AUTOR, PENDENTE];
const obras = [
  { id: 'o1', nome: 'Aprovada', id_autor: 'u1', aprovado: 1 },
  { id: 'o2', nome: 'Pendente', id_autor: 'u1', aprovado: 0 },
];

function stub(modulePath, impl) {
  const full = require.resolve(path.join(__dirname, '..', 'src', modulePath));
  require.cache[full] = { id: full, filename: full, loaded: true, exports: impl };
}

stub('model/Autor.js', {
  get: async () => autores.filter((a) => a.aprovado === 1),
  get_all: async () => autores,
  show: async (id) => autores.filter((a) => a.id === id),
  show_email: async (email) =>
    autores.filter((a) => a.email === email).map((a) => ({ ...a, password: HASH })),
});
stub('model/Obra.js', {
  get: async () => obras.filter((o) => o.aprovado === 1),
  getAll: async () => obras,
  show: async (id) => obras.filter((o) => o.id === id),
  show_autor: async (id, all) =>
    obras.filter((o) => o.id_autor === id && (all || o.aprovado === 1)),
});
stub('model/Cidade.js', { get: async () => [], show: async () => [] });
stub('model/GeneroLiterario.js', { get: async () => [], show: async () => [] });

const app = require('../src/server');
const token = (u) => jwt.sign({ id: u.id, adm: u.adm }, process.env.TOKEN_JWT);
let base;

async function api(method, url, { auth, body } = {}) {
  const headers = {};
  if (auth) headers.authorization = `Bearer ${token(auth)}`;
  if (body) headers['content-type'] = 'application/json';
  const res = await fetch(base + url, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, data: await res.json() };
}

test.before(async () => {
  const srv = await new Promise((ok) => {
    const s = app.listen(0, () => ok(s));
  });
  base = `http://127.0.0.1:${srv.address().port}`;
});

test.after(() => process.exit(0));

test('lista pública de autores nunca expõe a senha', async () => {
  const { status, data } = await api('GET', '/lista_autor');
  assert.equal(status, 200);
  assert.ok(data.autor.length > 0);
  assert.ok(data.autor.every((a) => !('password' in a)));
  assert.ok(data.autor.every((a) => a.aprovado === 1));
});

test('obra pendente é visível só para o dono ou admin', async () => {
  assert.equal((await api('GET', '/obra/o2')).status, 404);
  assert.equal((await api('GET', '/obra/o2', { auth: AUTOR })).status, 200);
  assert.equal((await api('GET', '/obra/o2', { auth: ADMIN })).status, 200);
  assert.equal((await api('GET', '/obra/o1')).status, 200);
});

test('minhas obras inclui pendentes para o dono, não para anônimo', async () => {
  const anon = await api('GET', '/lista_obra/autor/u1');
  const dono = await api('GET', '/lista_obra/autor/u1', { auth: AUTOR });
  assert.equal(anon.data.obra.length, 1);
  assert.equal(dono.data.obra.length, 2);
});

test('rotas administrativas exigem perfil admin', async () => {
  assert.equal((await api('GET', '/lista_autor_adm')).status, 401);
  assert.equal((await api('GET', '/lista_autor_adm', { auth: AUTOR })).status, 403);
  assert.equal((await api('GET', '/lista_autor_adm', { auth: ADMIN })).status, 200);
  assert.equal((await api('PATCH', '/obra/approv/o2', { auth: AUTOR })).status, 403);
});

test('token de usuário pendente ou inexistente é rejeitado', async () => {
  assert.equal((await api('GET', '/profile/autor', { auth: PENDENTE })).status, 401);
  assert.equal(
    (await api('GET', '/profile/autor', { auth: { id: 'nope', adm: 1 } })).status,
    401,
  );
});

test('login: senha errada 401, pendente 403, sucesso traz token com nome', async () => {
  const body = { email: 'maria@t.io', password: 'errada' };
  assert.equal((await api('POST', '/autor/log', { body })).status, 401);

  const pend = await api('POST', '/autor/log', {
    body: { email: 'p@t.io', password: 'senha-certa' },
  });
  assert.equal(pend.status, 403);

  const ok = await api('POST', '/autor/log', {
    body: { email: 'maria@t.io', password: 'senha-certa' },
  });
  assert.equal(ok.status, 200);
  assert.equal(jwt.decode(ok.data.token).nome, 'Maria');
});

test('cadastro incompleto e rota inexistente respondem JSON', async () => {
  const create = await api('POST', '/create_autor', { body: { nome: 'x' } });
  assert.equal(create.status, 400);
  assert.equal(create.data.erro, true);

  const missing = await api('GET', '/nao-existe');
  assert.equal(missing.status, 404);
  assert.equal(missing.data.erro, true);
});

test('regras novas: senha não-string 400, autor com obras não é excluído', async () => {
  const login = await api('POST', '/autor/log', { body: { email: 'maria@t.io', password: { a: 1 } } });
  assert.equal(login.status, 400);

  const del = await api('DELETE', '/autor/delete/u1', { auth: ADMIN });
  assert.equal(del.status, 409);
});
