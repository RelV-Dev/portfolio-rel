// A small Supabase stand-in for tests: the real SQL files on PGlite, with their roles and policies, behind the same addresses.
const {PGlite} = require('@electric-sql/pglite'); const fs = require('node:fs'), http = require('node:http');
const ADMIN = '00000000-0000-0000-0000-000000000001', VISITOR = '00000000-0000-0000-0000-000000000002';
const USERS = {'rel@relv.biz.id': [ADMIN, 'benar-sekali-1'], 'visitor@test.invalid': [VISITOR, 'benar-sekali-2']};
const PRELUDE = `CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role; CREATE SCHEMA auth; CREATE SCHEMA storage; CREATE TABLE auth.users(id uuid PRIMARY KEY, email text);
 CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$ SELECT NULLIF(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
 CREATE TABLE storage.buckets(id text PRIMARY KEY, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
 CREATE TABLE storage.objects(bucket_id text REFERENCES storage.buckets(id), name text, created_at timestamptz DEFAULT now(), metadata jsonb, PRIMARY KEY (bucket_id, name)); ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;
 GRANT USAGE ON SCHEMA public, auth, storage TO anon, authenticated, service_role; GRANT EXECUTE ON FUNCTION auth.uid() TO anon, authenticated, service_role; GRANT SELECT ON storage.buckets TO anon, authenticated; GRANT ALL ON storage.objects TO anon, authenticated;
 INSERT INTO auth.users VALUES ('${ADMIN}', 'rel@relv.biz.id'), ('${VISITOR}', 'visitor@test.invalid');`;
async function database({content = true} = {}) {
  const db = new PGlite(), read = file => fs.readFileSync(file, 'utf8');
  await db.exec(PRELUDE);
  for (const file of ['schema.sql', 'guestbook.sql', 'gallery_schema.sql', 'migrations/001_public_access.sql', 'migrations/002_enrol_admin.sql', 'migrations/004_seps_live.sql', ...content ? ['migrations/005_dashboard_content.sql'] : []]) await db.exec(read(file));
  return db;
}
const TABLES = ['testimonials', 'public_testimonials', 'portfolio_gallery', 'guestbook', 'seps_live', 'site_content', 'site_content_history'];
async function start(port, options) {
  const db = await database(options), files = new Map(), base = `http://127.0.0.1:${port}`;
  const token = id => ['e30', Buffer.from(JSON.stringify({sub: id, role: 'authenticated', exp: 4102444800})).toString('base64url'), 'c2lnbmF0dXJl'].join('.');
  const session = id => ({access_token: token(id), token_type: 'bearer', expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, refresh_token: 'refresh-' + id, user: {id, email: Object.keys(USERS).find(k => USERS[k][0] === id), aud: 'authenticated', role: 'authenticated', app_metadata: {}, user_metadata: {}, created_at: '2026-01-01T00:00:00Z'}});
  const as = (request, work) => db.transaction(async tx => {
    let id = ''; try { id = JSON.parse(Buffer.from(request.headers.authorization.split('.')[1], 'base64url')).sub || ''; } catch {}
    await tx.query("SELECT set_config('request.jwt.claim.sub', $1, true)", [id]); await tx.exec(`SET LOCAL ROLE ${id ? 'authenticated' : 'anon'}`); return work(tx);
  });
  const word = name => { if (!/^[a-z_]+$/.test(name)) throw new Error('bad name ' + name); return `"${name}"`; };
  const rows = async (tx, sql, values) => (await tx.query(`WITH x AS (${sql}) SELECT COALESCE(jsonb_agg(to_jsonb(x)), '[]') AS out FROM x`, values)).rows[0].out;
  async function rest(request, url, body) {
    const name = url.pathname.slice('/rest/v1/'.length), args = body.length ? JSON.parse(body) : {};
    if (name === 'rpc/is_portfolio_admin' || name === 'rpc/public_site_content') return as(request, async tx => (await tx.query(`SELECT to_jsonb(public.${name.slice(4)}()) AS out`)).rows[0].out);
    if (name === 'rpc/save_site_content') return as(request, async tx => (await tx.query('SELECT to_jsonb(public.save_site_content($1, $2::jsonb, $3::timestamptz)) AS out', [args.p_name, args.p_value === null ? null : JSON.stringify(args.p_value), args.p_seen])).rows[0].out);
    if (!TABLES.includes(name)) throw Object.assign(new Error('Could not find ' + name), {code: 'PGRST205'});
    const query = url.searchParams, columns = (query.get('select') || '*').split(',').map(c => c === '*' ? '*' : word(c)).join(','), values = [], where = [];
    for (const [key, value] of query) if (/^(eq|is)\./.test(value) && !['select', 'order', 'limit'].includes(key)) { values.push(value.slice(3)); where.push(`${word(key)}::text = $${values.length}`); }
    const filter = where.length ? ' WHERE ' + where.join(' AND ') : '';
    return as(request, async tx => {
      if (request.method === 'GET') return rows(tx, `SELECT ${columns} FROM public.${name}${filter}` + (query.get('order') ? ' ORDER BY ' + query.get('order').split(',').map(o => word(o.split('.')[0]) + (o.includes('.desc') ? ' DESC' : ' ASC')).join(',') : '') + (query.get('limit') ? ` LIMIT ${Number(query.get('limit'))}` : ''), values);
      if (!filter && request.method !== 'POST') throw new Error('refusing to change every row');
      const row = Array.isArray(args) ? args[0] : args, list = Object.keys(row).map(word).join(','); let sql;
      if (request.method === 'POST') { values.push(JSON.stringify(row)); sql = `INSERT INTO public.${name} (${list}) SELECT ${list} FROM jsonb_populate_record(NULL::public.${name}, $1::jsonb) RETURNING *`; }
      if (request.method === 'PATCH') { values.push(JSON.stringify(row)); sql = `UPDATE public.${name} SET (${list}) = (SELECT ${list} FROM jsonb_populate_record(NULL::public.${name}, $${values.length}::jsonb))${filter} RETURNING *`; }
      if (request.method === 'DELETE') sql = `DELETE FROM public.${name}${filter} RETURNING *`;
      return rows(tx, sql, values);
    });
  }
  async function storage(request, url, body) {
    const [action, ...rest] = url.pathname.slice('/storage/v1/object/'.length).split('/').map(decodeURIComponent), args = () => JSON.parse(body.toString() || '{}');
    if (action === 'list') return as(request, async tx => { const prefix = args().prefix, all = (await tx.query('SELECT name, created_at, metadata FROM storage.objects WHERE bucket_id = $1 ORDER BY created_at DESC', [rest[0]])).rows;
      return prefix ? all.filter(f => f.name.startsWith(prefix + '/')).map(f => ({...f, id: f.name, name: f.name.slice(prefix.length + 1)})) : [...new Set(all.map(f => f.name.split('/')[0]))].map(name => ({name, id: null, metadata: null})); });
    if (action === 'sign') return as(request, async tx => { const [bucket, ...name] = rest; if (!(await tx.query('SELECT 1 FROM storage.objects WHERE bucket_id = $1 AND name = $2', [bucket, name.join('/')])).rows.length) throw new Error('Object not found'); return {signedURL: `/object/signed/${bucket}/${name.join('/')}?token=ok`}; });
    if (request.method === 'DELETE') return as(request, async tx => { for (const name of args().prefixes) { const gone = await tx.query('DELETE FROM storage.objects WHERE bucket_id = $1 AND name = $2 RETURNING name', [action, name]); if (gone.rows.length) files.delete(action + '/' + name); } return []; });
    const form = await new Response(body, {headers: {'content-type': request.headers['content-type']}}).formData(), file = [...form.values()].find(v => typeof v !== 'string'), name = rest.join('/');
    return as(request, async tx => { const bucket = (await tx.query('SELECT * FROM storage.buckets WHERE id = $1', [action])).rows[0]; if (!bucket) throw new Error('Bucket not found'); if (!bucket.allowed_mime_types.includes(file.type)) throw new Error('mime type not supported');
      await tx.query('INSERT INTO storage.objects(bucket_id, name, metadata) VALUES ($1, $2, $3)', [action, name, JSON.stringify({size: file.size, mimetype: file.type})]); files.set(action + '/' + name, {type: file.type, data: Buffer.from(await file.arrayBuffer())}); return {Key: name, Id: name}; });
  }
  const server = http.createServer(async (request, response) => {
    const url = new URL(request.url, base), chunks = []; for await (const chunk of request) chunks.push(chunk); const body = Buffer.concat(chunks);
    const send = (status, data) => { response.writeHead(status, {'content-type': 'application/json', 'access-control-allow-origin': '*', 'access-control-allow-headers': '*, authorization, apikey, content-type, prefer, x-client-info, accept-profile, content-profile, x-supabase-api-version, x-upsert, cache-control', 'access-control-allow-methods': '*, GET, POST, PATCH, PUT, DELETE'}); response.end(data === undefined ? '' : JSON.stringify(data)); };
    try {
      if (request.method === 'OPTIONS') return send(204);
      const file = url.pathname.match(/^\/storage\/v1\/object\/(public|signed)\/((media|private)\/.+)$/);
      if (request.method === 'GET' && file) { const found = files.get(decodeURIComponent(file[2])); if (!found || file[1] === 'public' && file[3] !== 'media') return send(404, {}); response.writeHead(200, {'content-type': found.type, 'access-control-allow-origin': '*'}); return response.end(found.data); }
      if (url.pathname === '/auth/v1/token') { const args = JSON.parse(body), user = USERS[args.email]; if (args.refresh_token) return send(200, session(args.refresh_token.slice(8))); return user && user[1] === args.password ? send(200, session(user[0])) : send(400, {code: 'invalid_credentials', msg: 'Invalid login credentials'}); }
      if (url.pathname === '/auth/v1/logout') return send(204);
      if (url.pathname === '/auth/v1/user') return send(200, session(ADMIN).user);
      send(200, await (url.pathname.startsWith('/storage/') ? storage : rest)(request, url, body));
    } catch (error) { const code = {'42P01': 'PGRST205', '42883': 'PGRST202'}[error.code] || error.code; send(/^PGRST20/.test(code) ? 404 : code === '42501' ? 403 : 400, {code, message: error.message, statusCode: '400', error: error.message}); }
  });
  await new Promise(resolve => server.listen(port, '127.0.0.1', resolve));
  return {db, base, files, stop: () => new Promise(resolve => { server.closeAllConnections(); server.close(async () => { await db.close(); resolve(); }); })};
}
module.exports = {database, start, ADMIN, VISITOR, USERS};
