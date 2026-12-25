// Sky by the clock, live SEPS data, the guiding assistant, page transitions and layout widths. Same setup as browser.cjs.
const {chromium}=require('playwright');const assert=require('node:assert/strict');const B='http://127.0.0.1:8765';
const reading={voltage_v:4.12,current_ma:850,power_mw:3502,temperature_c:33.4,battery_pct:78,age_seconds:6};
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE||undefined,args:['--no-sandbox']});
 const open=async(options={})=>{const context=await browser.newContext({viewport:{width:1440,height:900},...options});const page=await context.newPage();page.errors=[];page.on('pageerror',e=>page.errors.push(e.message));return page;};
 const seps=(page,value)=>page.route('**/api/seps.php',r=>r.fulfill({json:{reading:value}}));
 const jobs={
  async sky(){
   const page=await open();
   for(const [hour,phase] of [['03','malam'],['07','pagi'],['12','siang'],['17','senja'],['21','malam']]){await page.clock.setFixedTime(new Date(`2026-12-25T${hour}:30:00`));await page.goto(B+'/',{waitUntil:'domcontentloaded'});assert.equal(await page.evaluate(()=>document.documentElement.dataset.sky),phase,hour);}
   await page.locator('#skyToggle').click();assert.equal(await page.evaluate(()=>RelV.sky),'pagi','The button shows the next time of day');
   await page.goto(B+'/en',{waitUntil:'domcontentloaded'});assert.match(await page.locator('#skyToggle').innerText(),/Night/);assert.deepEqual(page.errors,[]);
  },
  async live(){
   const page=await open();await seps(page,reading);await page.goto(B+'/');await page.waitForFunction(()=>/menyala/.test(document.querySelector('[data-live=pill]').innerText));
   assert.match(await page.locator('[data-live=pill]').innerText(),/3,5 W/);assert.ok(await page.evaluate(()=>RelV.power>.69&&RelV.power<.71));
   await page.goto(B+'/en/work/seps');await page.locator('.live-panel:not(.simulated)').waitFor();assert.match(await page.locator('[data-live=panel]').innerText(),/3\.5 W[\s\S]*78%/);
   assert.equal(await page.locator('.day').isVisible(),false,'A connected device replaces the simulation');
   for(const value of [null,{...reading,age_seconds:7200}]){
    const sim=await open();await sim.clock.setFixedTime(new Date('2026-12-25T12:00:00'));await seps(sim,value);await sim.goto(B+'/karya/seps');await sim.waitForTimeout(600);
    assert.match(await sim.locator('.live-state').innerText(),/^Simulasi, bukan data dari alat/,'Modelled values are always labelled');
    const at=async hour=>{await sim.locator('.day input').evaluate((el,v)=>{el.value=v;el.dispatchEvent(new Event('input'));},hour*60);return sim.evaluate(()=>Object.fromEntries([...document.querySelectorAll('[data-value]')].map(n=>[n.dataset.value,parseFloat(n.textContent.replace(',','.'))])));};
    const day=[];for(let h=0;h<24;h+=.5)day.push(await at(h));
    for(const v of day)assert.ok(v.power>=0&&v.power<=3.6&&v.battery>=40&&v.battery<=100&&v.temperature>=25&&v.temperature<=45&&v.voltage>=3.3&&v.voltage<=4.2,JSON.stringify(v));
    assert.equal(day[4].power,0);assert.ok(day[24].power>1);assert.ok(day[36].battery>day[12].battery&&day[41].battery<day[37].battery,'Fills by day, then charges a phone');
    await sim.locator('.day button').click();assert.match(await sim.locator('.day-now b').innerText(),/12.00/);assert.deepEqual(sim.errors,[]);
   }
   const home=await open();await seps(home,null);await home.goto(B+'/');assert.match(await home.locator('[data-live=pill]').innerText(),/^Simulasi SEPS/);
  },
  async guide(){
   const page=await open();const ask=async text=>{await page.locator('#chatInput').fill(text);await page.keyboard.press('Enter');};let sent=null;
   await page.route('**/api/chat.php',r=>{if(r.request().method()!=='POST')return r.fulfill({json:{ready:true}});sent=r.request().postDataJSON();return r.fulfill({json:{answer:'x',sources:[{title:'MyBTIKA',url:'/en/work/mybtika'},{title:'bad',url:'https://evil.test/'},{title:'bad',url:'javascript:alert(1)'}]}});});
   await page.goto(B+'/');await page.locator('#chatToggleBtn').click();await ask('tunjukkan prestasi');
   await page.waitForFunction(()=>Math.abs(document.querySelector('#achievements').getBoundingClientRect().top)<200);assert.equal(sent,null,'Guiding needs no language model');
   await ask('bawa aku ke SEPS dong');await page.waitForURL('**/karya/seps');await page.locator('#chatInput').waitFor({timeout:8000}); // the assistant stays open on the next page
   await page.goto(B+'/en');await page.locator('#chatToggleBtn').click();await ask('what is mybtika');await page.locator('#chatMessages a').first().waitFor();
   assert.equal(sent.lang,'en');assert.deepEqual(await page.locator('#chatMessages a').evaluateAll(l=>l.map(a=>a.getAttribute('href'))),['/en/work/mybtika'],'Only addresses of this site become links');assert.deepEqual(page.errors,[]);
  },
  async transitions(){
   for(const reducedMotion of ['no-preference','reduce']){
    const page=await open({reducedMotion});await page.addInitScript(()=>addEventListener('pagereveal',e=>{window.moved=!!e.viewTransition;e.viewTransition?.ready.then(()=>{window.names=document.getAnimations().map(a=>a.effect.pseudoElement).join()}).catch(()=>{});}));
    await page.goto(B+'/karya');await page.locator('a[href="/karya/mybtika"]').first().click();await page.waitForURL('**/mybtika');await page.waitForTimeout(700);
    if(reducedMotion==='reduce')assert.equal(await page.evaluate(()=>window.moved),false,'No page motion when reduced');else assert.match(await page.evaluate(()=>window.names||''),/group\(work\)/,'The chosen picture grows into the next page');
   }
  },
  async widths(){
   const page=await open();
   for(const path of ['/','/en','/karya','/karya/seps','/en/work/lilin-jelantah','/karya/design-system-btika','/ringkasan','/en/summary']){await page.goto(B+path,{waitUntil:'domcontentloaded'});
    for(const width of [320,390,820,1000,1100,1440]){await page.setViewportSize({width,height:800});const wide=await page.evaluate(()=>{const h=document.querySelector('.site-header');return [document.documentElement.scrollWidth-innerWidth,h.scrollWidth-h.clientWidth,h.offsetHeight]});assert.ok(wide[0]<=1&&wide[1]<=1&&wide[2]<100,`${path} at ${width}: ${wide}`);}}
  }};
 const results=await Promise.allSettled(Object.entries(jobs).map(([name,job])=>job().catch(error=>{error.message=name+': '+error.message;throw error;})));
 await browser.close();const failed=results.filter(r=>r.reason);failed.forEach(r=>console.error(r.reason.message));
 if(failed.length)process.exit(1);console.log('PASS sky by the clock, live SEPS states, guiding assistant, page transitions, reduced motion and six widths');
})();
