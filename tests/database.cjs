const {PGlite}=require('@electric-sql/pglite');
const fs=require('node:fs');const assert=require('node:assert/strict');
(async()=>{
 const db=new PGlite();
 await db.exec(`CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role; CREATE SCHEMA auth; CREATE TABLE auth.users(id uuid primary key,email text); CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$ SELECT NULLIF(current_setting('request.jwt.claim.sub',true),'')::uuid $$; GRANT USAGE ON SCHEMA public,auth TO anon,authenticated,service_role; GRANT EXECUTE ON FUNCTION auth.uid() TO anon,authenticated;`);
 for(const f of ['schema.sql','guestbook.sql','gallery_schema.sql','migrations/001_public_access.sql'])await db.exec(fs.readFileSync(f,'utf8'));
 // Reapplying migration must also work.
 await db.exec(fs.readFileSync('migrations/001_public_access.sql','utf8'));
 for(let run=0;run<2;run++){
  await db.exec(fs.readFileSync('migrations/003_content_corrections.sql','utf8'));
  const rows=(await db.query('SELECT * FROM public.portfolio_gallery')).rows, visible=rows.filter(r=>r.is_visible);
  assert.equal(rows.length,16,'Corrections never delete rows');assert.equal(rows.length-visible.length,4);
  assert.ok(!visible.some(r=>/Kick Start|IASC/.test(r.title)||/HarvardX|MITx/.test(r.description)));
  assert.ok(rows.filter(r=>/KRENOVA/.test(r.title)).every(r=>/2026/.test(r.sub_category)));
  assert.equal(rows.filter(r=>/IT Data Analytics/.test(r.title)).length,1);assert.ok(rows.every(r=>!r.live_url));
 }
 for(let run=0;run<2;run++)await db.exec(fs.readFileSync('migrations/004_seps_live.sql','utf8'));
 await db.exec(`INSERT INTO auth.users VALUES ('00000000-0000-0000-0000-000000000001','admin@test.invalid'),('00000000-0000-0000-0000-000000000002','visitor@test.invalid'); INSERT INTO public.portfolio_admins VALUES ('00000000-0000-0000-0000-000000000001'); INSERT INTO public.testimonials(customer_name,project_title,category,proof_type,transfer_proof,chat_screenshot,project_proof) VALUES ('Customer','Project','Web','image','private-transfer','private-chat','private-project');`);
 await db.exec('SET ROLE anon');
 let publicRows=await db.query('SELECT * FROM public.public_testimonials');assert.equal(publicRows.rows[0].project_proof,null);assert.ok(!('transfer_proof' in publicRows.rows[0]));
 assert.equal((await db.query('SELECT * FROM public.seps_live')).rows.length,0,'Visitors may read the SEPS row');
 for(const sql of ["INSERT INTO public.seps_live(voltage_v,current_ma,power_mw,temperature_c) VALUES (1,1,1,1)","SELECT public.record_seps_reading(4,100,400,30,80)"])await assert.rejects(db.exec(sql));
 for(const sql of ["SELECT * FROM public.testimonials","INSERT INTO public.guestbook(name,message) VALUES('spam','spam')","SELECT public.consume_public_rate_limit(repeat('a',64),1,60)"]){await assert.rejects(db.exec(sql));}
 await db.exec("RESET ROLE; SET ROLE authenticated; SET request.jwt.claim.sub='00000000-0000-0000-0000-000000000002';");
 assert.equal((await db.query('SELECT public.is_portfolio_admin() AS ok')).rows[0].ok,false);
 assert.equal((await db.query('SELECT * FROM public.testimonials')).rows.length,0);
 await assert.rejects(db.exec("INSERT INTO public.testimonials(customer_name,project_title,category,proof_type) VALUES ('bad','bad','bad','bad')"));
 await db.exec("SET request.jwt.claim.sub='00000000-0000-0000-0000-000000000001';");assert.equal((await db.query('SELECT public.is_portfolio_admin() AS ok')).rows[0].ok,true);
 assert.equal((await db.query('SELECT * FROM public.testimonials')).rows.length,1);
 await db.exec('UPDATE public.testimonials SET public_proof_approved=true');
 assert.equal((await db.query('SELECT project_proof FROM public.public_testimonials')).rows[0].project_proof,'private-project');
 await db.exec('RESET ROLE; SET ROLE service_role');
 assert.equal((await db.query("SELECT public.consume_public_rate_limit(repeat('a',64),1,60) AS ok")).rows[0].ok,true);
 assert.equal((await db.query("SELECT public.consume_public_rate_limit(repeat('a',64),1,60) AS ok")).rows[0].ok,false);
 for(const volts of [3.9,4.1])await db.exec(`SELECT public.record_seps_reading(${volts},500,2000,31.5,NULL)`);
 await db.exec('RESET ROLE');const live=(await db.query('SELECT * FROM public.seps_live')).rows;assert.equal(live.length,1,'Only the present reading is kept');assert.ok(Math.abs(live[0].voltage_v-4.1)<.01);
 // The dashboard: one document per part of the site, hidden entries, conflicts, history, and files.
 const {database,ADMIN,VISITOR}=require('./fake-supabase.cjs'),site=await database();
 await site.exec(fs.readFileSync('migrations/005_dashboard_content.sql','utf8'));
 const who=async(role,id='')=>site.exec(`RESET ROLE; SET request.jwt.claim.sub='${id}'; SET ROLE ${role};`);
 const save=async(name,value,seen=null)=>(await site.query('SELECT public.save_site_content($1,$2::jsonb,$3::timestamptz)::text AS at',[name,value===null?null:JSON.stringify(value),seen])).rows[0].at;
 const shown=async()=>(await site.query('SELECT public.public_site_content() AS c')).rows[0].c;
 for(const [role,id] of [['anon',''],['authenticated',VISITOR]]){await who(role,id);await assert.rejects(save('site',{title:'x'}));await assert.rejects(site.query("INSERT INTO storage.objects(bucket_id,name) VALUES ('media','2026-12/x.webp')"));
  if(role==='anon')await assert.rejects(site.query('SELECT * FROM public.site_content'));else assert.equal((await site.query('SELECT * FROM public.site_content')).rows.length,0);}
 await who('authenticated',ADMIN);
 const first=await save('projects',[{slug:'a',case:{chart:{hidden:true,bars:[1]},lede:'x'}},{slug:'b',hidden:true},{slug:'c'}]);
 await assert.rejects(save('projects',[]),/content_conflict/);await assert.rejects(save('projects',{not:'a list'},first));await assert.rejects(save('other',[]));
 await who('anon');assert.deepEqual(await shown(),{projects:[{slug:'a',case:{lede:'x'}},{slug:'c'}]},'Hidden entries and charts stay private');
 await who('authenticated',ADMIN);
 let at=first;for(let i=0;i<34;i++)at=await save('projects',[{slug:'v'+i}],at);
 assert.equal((await site.query('SELECT * FROM public.site_content_history')).rows.length,30,'History keeps thirty versions');
 await assert.rejects(site.query('DELETE FROM public.site_content_history'));
 assert.equal(await save('projects',null,at),null);await who('anon');assert.deepEqual(await shown(),{});
 await who('authenticated',ADMIN);await site.query("INSERT INTO storage.objects(bucket_id,name) VALUES ('private','2026-12/bukti.webp')");await who('authenticated',VISITOR);assert.equal((await site.query('SELECT * FROM storage.objects')).rows.length,0,'Only the admin sees files');
 await site.close();
 console.log('PASS idempotent migration, anon/visitor/admin permissions, private proof isolation, shared rate limiter, and dashboard content');await db.close();
})().catch(e=>{console.error(e.message);process.exit(1)});
