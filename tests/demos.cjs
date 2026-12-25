// SEPS in 3D, the project demos, the journey map, the weather and the opening. Same setup as browser.cjs.
const {chromium}=require('playwright');const assert=require('node:assert/strict');const B='http://127.0.0.1:8765';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE||undefined,args:['--no-sandbox']});
 const open=async(options={})=>{const context=await browser.newContext({viewport:{width:1280,height:900},...options});const page=await context.newPage();page.errors=[];page.on('pageerror',e=>page.errors.push(e.message));await page.route('**/api/weather.php',r=>r.fulfill({json:{weather:options.weather||null}}));return page;};
 const at=(page,section,step)=>page.evaluate(([section,step])=>{const box=document.querySelectorAll(`${section} [data-step]`)[step].getBoundingClientRect();scrollTo({top:box.top+box.height/2+scrollY-innerHeight*(innerWidth<861?.74:.5),behavior:'instant'});},[section,step]);
 const say=(page,pattern)=>page.waitForFunction(p=>new RegExp(p).test(document.querySelector('.demo-say').textContent),pattern);
 const jobs={
  async parts(){
   for(const options of [{},{reducedMotion:'reduce'},{viewport:{width:390,height:800}}]){
    const page=await open(options);await page.goto(B+'/karya/seps');await at(page,'.seps-parts',0);await page.locator('.seps-parts .ready').waitFor({timeout:25000});
    for(const [step,part] of [[2,'pack'],[5,'oled']]){await at(page,'.seps-parts',step);await page.waitForFunction(([s,p])=>document.querySelector('.seps-parts').dataset.at==s&&document.querySelector(`[data-part=${p}]`).classList.contains('on'),[step,part],{timeout:20000});}
    assert.deepEqual(page.errors,[]);
   }
   const page=await open();await page.addInitScript(()=>{const real=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...rest){return /webgl/.test(type)?null:real.call(this,type,...rest);};});
   await page.goto(B+'/karya/seps');await at(page,'.seps-parts',0);await page.locator('.seps-parts.flat').waitFor({timeout:20000});assert.ok(await page.locator('.seps-parts [data-step]').nth(3).isVisible(),'Without WebGL the text remains');
  },
  async resnaps(){
   const page=await open();await page.goto(B+'/karya/resnaps');await page.locator('.demo').scrollIntoViewIfNeeded();const code=()=>page.locator('.qr').getAttribute('data-code');
   await page.locator('[data-do=scan]').click();await say(page,'Alya tercatat');await page.locator('[data-do=scan]').click();await say(page,'sudah tercatat');
   const meal=page.locator('[data-voucher]').first();await meal.click();assert.ok(await meal.isDisabled(),'A voucher works once');
   await page.locator('[data-do=photo]').click();const old=await code();await page.waitForFunction(c=>document.querySelector('.qr').dataset.code!==c,old,{timeout:15000});await page.locator('[data-do=send]').click();await say(page,'Ditolak');
   assert.equal(await page.locator('[data-count-now]').innerText(),'1');assert.deepEqual(page.errors,[]);
  },
  async ujiinaja(){
   const page=await open();await page.goto(B+'/en/work/ujiinaja');
   // Reference values from SciPy 1.x: ttest_ind(equal_var=False), ttest_rel and pearsonr on the same numbers.
   const got=await page.evaluate(()=>{const a=[68,74,61,79,70,66,83,72,64,76],c=[73,71,70,80,77,61,87,70,74,75],h=[1,2,2.5,3.5,4,5,6,6.5,8,9],s=RelV.stats;return [s.two(a,c),s.pair(a,c),s.link(h,c)].map(r=>r.p);});
   [0.427021787071,0.166704578371,0.715767701888].forEach((p,i)=>assert.ok(Math.abs(p-got[i])<1e-8,`p ${got[i]}`));
   for(const [value,name] of [['two','Welch'],['pair','Paired'],['link','Pearson']]){await page.locator(`[value=${value}]`).check();assert.match(await page.locator('.test-name').innerText(),new RegExp(name));await page.locator('.slide input').fill('100');await say(page,'Strong evidence');}
   assert.deepEqual(page.errors,[]);
  },
  async others(){
   const page=await open();const go=slug=>page.goto(B+'/karya/'+slug);
   await go('mybtika');for(let i=0;i<3;i++)await page.locator('.people button').nth(i).click();const jobs=await page.locator('.roster tbody tr').evaluateAll(rows=>rows.map(r=>[...r.querySelectorAll('td')].map(c=>c.textContent)));
   assert.ok(!jobs.flat().some(n=>['Adi','Bagas','Candra','-'].includes(n)));for(let d=0;d<7;d++)assert.equal(new Set(jobs.map(j=>j[d])).size,3,'Nobody works twice on one day');const turns=Object.values(jobs.flat().reduce((o,n)=>(o[n]=(o[n]||0)+1,o),{}));assert.ok(Math.max(...turns)-Math.min(...turns)<=1,'Fair');
   await go('monitor-wifi-btika');await page.locator('[data-floor="2"]').click();assert.match(await page.locator('.big-number').innerText(),/10\/16/);await say(page,'lantai 2');
   await go('rujukcepat');for(const [i,score] of [[0,75],[1,100]]){await page.locator('[type=checkbox]').nth(i).check();assert.equal(await page.locator('.score b').innerText(),String(score));}await say(page,'Urutan ke-1');
   await go('blockchain-anggaran');await say(page,'Ketiga validator');await page.locator('.chain input').nth(1).fill('9');await say(page,'Blok 2 tidak cocok');assert.ok(await page.locator('.chain li').nth(2).evaluate(n=>n.classList.contains('loose')));await page.locator('[data-do=restore]').click();await say(page,'Ketiga validator');
   await go('design-system-btika');await page.locator('[data-layout="2"].button').click();assert.equal(await page.locator('.poster').getAttribute('data-layout'),'2');
   await go('laksamanago');await page.locator('.demo textarea').fill('<b>halo</b>');assert.equal(await page.locator('.letter blockquote').innerText(),'<b>halo</b>');assert.ok(!(await page.locator('.letter').innerText()).includes('Rani'));
   await go('seleksi-osis');await page.locator('[name=number]').fill('24');await page.locator('[name=birth]').fill('2008-08-18');await page.locator('.check-form button').click();await say(page,'tidak cocok');await page.locator('[name=birth]').fill('2008-08-17');await page.locator('.check-form button').click();await say(page,'lolos');
   assert.deepEqual(page.errors,[]);
  },
  async players(){
   const page=await open();const asked=[];await page.route(/road-to-airlangga-web|youtube/,r=>{asked.push(r.request().url());return r.fulfill({contentType:'text/html',body:'ok'});});
   for(const [slug,address] of [['the-road-to-airlangga','road-to-airlangga-web-one.vercel.app'],['film-genre','www.youtube-nocookie.com/embed/ynavmPh-68c'],['lilin-jelantah','www.youtube-nocookie.com/embed/BL9MISOUqzc']]){asked.length=0;await page.goto(B+'/karya/'+slug);await page.waitForTimeout(300);assert.deepEqual(asked,[],'Nothing loads before the click');await page.locator('.player-start').click();await page.locator('.player iframe').waitFor();assert.ok((await page.locator('.player iframe').getAttribute('src')).includes(address));assert.ok(await page.locator('[data-full]').isVisible());}
  },
  async map(){
   for(const options of [{},{reducedMotion:'reduce'},{viewport:{width:390,height:800}}]){
    const page=await open(options);await page.goto(B+'/',{waitUntil:'load'});const drawn=()=>page.locator('.map-road').evaluateAll(l=>l.map(p=>Math.round(+p.style.strokeDashoffset)));
    for(const [step,city,roads] of [[0,'Pati',[1,1,1,1,1]],[3,'Malang',[0,0,0,1,1]],[5,'Surabaya',[0,0,0,0,0]]]){await at(page,'.road-map',step);await page.waitForFunction(c=>document.querySelector('.map-city.here')?.dataset.city===c,city);await page.waitForTimeout(150);assert.deepEqual(await drawn(),roads,`Step ${step}`);}
    assert.deepEqual(page.errors,[]);
   }
  },
  async weather(){
   const wet=await open({weather:{temperature:26,code:63,cloud:90}});await wet.goto(B+'/');const chip=wet.locator('#weatherChip');await chip.waitFor();assert.match(await chip.innerText(),/Surabaya 26°C, hujan/);await wet.waitForFunction(()=>RelV.rain>.2);await chip.click();await wet.waitForFunction(()=>RelV.rain<.02,null,{timeout:15000});
   const dry=await open({weather:{temperature:31,code:1,cloud:20}});await dry.goto(B+'/en');await dry.locator('#weatherChip').waitFor();assert.match(await dry.locator('#weatherChip').innerText(),/31°C, clear/);assert.equal(await dry.locator('.rain').count(),0);
   const none=await open();await none.goto(B+'/');await none.waitForTimeout(1500);assert.equal(await none.locator('#weatherChip').isVisible(),false);assert.deepEqual([...wet.errors,...dry.errors,...none.errors],[]);
  },
  async opening(){
   const seen=()=>{window.opened=false;const add=DOMTokenList.prototype.add;DOMTokenList.prototype.add=function(...names){if(names.includes('opening'))window.opened=true;return add.apply(this,names);};};
   const page=await open();await page.addInitScript(seen);await page.goto(B+'/',{waitUntil:'domcontentloaded'});assert.equal(await page.evaluate(()=>window.opened),true);await page.waitForFunction(()=>!document.documentElement.classList.contains('opening'),null,{timeout:4000});await page.reload();assert.equal(await page.evaluate(()=>window.opened),false,'Only on the first visit');
   const calm=await open({reducedMotion:'reduce'});await calm.addInitScript(seen);await calm.goto(B+'/');assert.equal(await calm.evaluate(()=>window.opened),false);
   const work=await open();await work.addInitScript(seen);await work.goto(B+'/karya/seps');assert.equal(await work.evaluate(()=>window.opened),false);
  },
  async widths(){
   const page=await open({reducedMotion:'reduce'});for(const slug of ['resnaps','ujiinaja','mybtika','monitor-wifi-btika','rujukcepat','blockchain-anggaran','design-system-btika','laksamanago','seleksi-osis','the-road-to-airlangga']){await page.goto(`${B}/en/work/${slug}`,{waitUntil:'load'});for(const width of [320,390,820,1440]){await page.setViewportSize({width,height:800});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)<=1,`${slug} at ${width}`);}}
  }};
 const only=process.argv.slice(2),list=Object.entries(jobs).filter(([name])=>!only.length||only.includes(name));
 const results=await Promise.allSettled(list.map(([name,job])=>job().catch(error=>{error.message=name+': '+error.message;throw error;})));
 await browser.close();const failed=results.filter(r=>r.reason);failed.forEach(r=>console.error(r.reason.message));
 if(failed.length)process.exit(1);console.log('PASS '+list.map(([name])=>name).join(', '));
})();
