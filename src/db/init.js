const db = require('./config');

const initDb = {
  async init() {
    const client = await db.connect();
    console.log('Connected to the database');

    try {
      await client.query('BEGIN');

      await client.query(`
        CREATE EXTENSION IF NOT EXISTS "pgcrypto";
      `);
      console.log('Extension pgcrypto checked/created');

      await client.query(`
        CREATE TABLE IF NOT EXISTS cidade (
          id SERIAL PRIMARY KEY,
          nome VARCHAR
        )
      `);
      console.log('Table cidade checked/created');

      await client.query(`
        CREATE TABLE IF NOT EXISTS generoLiterario (
          id SERIAL PRIMARY KEY,
          nome VARCHAR
        )
      `);
      console.log('Table generoLiterario checked/created');

      await client.query(`
        CREATE TABLE IF NOT EXISTS autor (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          nome VARCHAR NOT NULL,
          profissao VARCHAR,
          biografia TEXT,
          email VARCHAR NOT NULL,
          endereco_foto VARCHAR,
          genero VARCHAR,
          cor_de_pele VARCHAR,
          id_cidade INTEGER,
          password VARCHAR(255) NOT NULL,
          adm INTEGER NOT NULL DEFAULT 0,
          aprovado INTEGER DEFAULT 0,
          FOREIGN KEY (id_cidade) REFERENCES cidade(id)
        )
      `);
      console.log('Table autor checked/created');

      await client.query(`
        CREATE TABLE IF NOT EXISTS obra (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          nome VARCHAR NOT NULL,
          endereco_pdf VARCHAR,
          endereco_audio VARCHAR,
          endereco_video VARCHAR,
          id_autor UUID NOT NULL,
          id_genero_literario INTEGER,
          aprovado INTEGER DEFAULT 0, -- Define o valor padrão como 0
          FOREIGN KEY (id_genero_literario) REFERENCES generoLiterario(id),
          FOREIGN KEY (id_autor) REFERENCES autor(id)
        )
      `);
      console.log('Table obra checked/created');

      // E-mail único sem diferenciar maiúsculas; falha se já houver duplicados.
      await client.query(`
        CREATE UNIQUE INDEX IF NOT EXISTS autor_email_unique
          ON autor (lower(email))
      `);
      console.log('Unique index on autor.email checked/created');

      await client.query('COMMIT');
      console.log('Transaction committed');
    } catch (e) {
      await client.query('ROLLBACK');
      console.error('Error executing query', e.stack);
      process.exitCode = 1;
    } finally {
      client.release();
      console.log('Client released');
    }
  },
};

initDb.init();
