// The dashboard's own small database (SQLite inside a Durable Object). It has nothing to do with the other databases on this
// Cloudflare account, so a busy day on another project can't stop it. Cloudflare keeps 30 days of history.
import { DurableObject } from 'cloudflare:workers';
import schema from './schema.sql';

export class Store extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.blockConcurrencyWhile(async () => {
      const { sql } = ctx.storage;
      sql.exec(schema);
      // databases made before 3 January 2027 don't have the link to a reel yet
      for (const t of ['shoots', 'ads']) if (!sql.exec(`SELECT 1 FROM pragma_table_info('${t}') WHERE name = 'content_id'`).toArray().length) sql.exec(`ALTER TABLE ${t} ADD COLUMN content_id TEXT REFERENCES content (id) ON DELETE SET NULL`);
    });
  }
  // All of them are saved, or none
  run(list) {
    return this.ctx.storage.transactionSync(() => list.map(([text, values]) => this.ctx.storage.sql.exec(text, ...values).toArray()));
  }
}

export function database(env) {
  const store = env.STORE.get(env.STORE.idFromName('marqverse'), { locationHint: 'apac' });
  const statement = (text, values = []) => ({
    text, values,
    bind: (...v) => statement(text, v),
    all: async () => ({ results: (await store.run([[text, values]]))[0] }),
    first: async column => { const row = (await store.run([[text, values]]))[0][0]; return row ? (column ? row[column] : row) : null; },
    run: async () => { await store.run([[text, values]]); },
  });
  return { prepare: statement, batch: async list => (await store.run(list.map(s => [s.text, s.values]))).map(results => ({ results })) };
}
