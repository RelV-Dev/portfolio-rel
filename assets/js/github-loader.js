// Loads the 3D scene and GitHub statistics only when the section is near the viewport.
(() => {
'use strict';
const { t, locale } = window.RelV;
const githubScriptLoads = new Map();
let githubLoadPromise;
function loadGithubScript(src) {
  if (!githubScriptLoads.has(src)) {
    const pending = new Promise((resolve,reject) => {
      const script=document.createElement('script');
      const fail=()=>{clearTimeout(timeout);script.remove();reject(new Error('Dependency unavailable'));};
      const timeout=setTimeout(fail,10000);
      script.src=src;
      script.onload=()=>{clearTimeout(timeout);resolve();};
      script.onerror=fail;
      document.head.appendChild(script);
    }).catch(error=>{githubScriptLoads.delete(src);throw error;});
    githubScriptLoads.set(src,pending);
  }
  return githubScriptLoads.get(src);
}
function loadGithubDependencies() {
  if (!githubLoadPromise) githubLoadPromise = (async () => {
    const base='/assets/three-r128/';
    await Promise.all([
      loadGithubScript('/github-scene.js'),
      (async()=>{
        await loadGithubScript(base+'three.min.js');
        await loadGithubScript(base+'OrbitControls.js');
      })()
    ]);
  })().catch(error=>{githubLoadPromise=null;throw error;});
  return githubLoadPromise;
}
const githubContainer=document.getElementById('github-3d-canvas');
const githubLoadButton=document.createElement('button');
const githubLoadingStatus=document.createElement('p');
githubLoadButton.className='button'; githubLoadButton.textContent=t('Muat visualisasi interaktif');
githubLoadingStatus.setAttribute('role','status');
githubContainer.replaceChildren(githubLoadButton);
let githubInitializing=false, githubInitialized=false;
githubLoadButton.addEventListener('click', initGithub3D);
// Begin downloading before the visitor reaches the canvas. Respect data/motion preferences.
if (!navigator.connection?.saveData && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const githubPreloadObserver=new IntersectionObserver(entries=>{
    if (entries.some(entry=>entry.isIntersecting)) { githubPreloadObserver.disconnect(); initGithub3D(); }
  }, {rootMargin:'600px 0px',threshold:0});
  githubPreloadObserver.observe(githubContainer);
}
async function initGithub3D() {
  if (githubInitializing || githubInitialized) return;
  githubInitializing=true; githubLoadButton.disabled=true;
  githubContainer.setAttribute('aria-busy','true');
  githubLoadingStatus.className='gh-loading';
  githubLoadingStatus.textContent=t('Menyiapkan orbit kontribusi…');
  githubContainer.replaceChildren(githubLoadingStatus);
  try {
    // Scene creation does not wait for the remote statistics API.
    const fetchData=async()=>{
      try {
        const cached=JSON.parse(sessionStorage.getItem('relv-github-v1') || 'null');
        if (cached && Date.now()-cached.time < 300000 && Array.isArray(cached.data?.contributionGraph)) return cached.data;
      } catch (_) { /* Storage may be disabled. */ }
      const response=await fetch('https://github-stats-api-tau.vercel.app/api/github-stats?username=relv-dev', {signal:AbortSignal.timeout(10000)});
      if (!response.ok) throw new Error('GitHub data unavailable');
      const data=await response.json();
      if (!Array.isArray(data.contributionGraph)) throw new Error('Invalid GitHub data');
      try { sessionStorage.setItem('relv-github-v1',JSON.stringify({time:Date.now(),data})); } catch (_) {}
      return data;
    };
    const pendingData=fetchData().then(data=>({data}),error=>({error}));
    await loadGithubDependencies();
    window.PortfolioGithubScene.mount(githubContainer, {contributionGraph:[],pending:true});
    const status=document.getElementById('gh-data-status');
    const retry=document.getElementById('gh-data-retry');
    const applyData=result=>{
      if (result.error) { status.textContent=t('Data GitHub belum tersedia. Semesta profil tetap bisa dijelajahi.'); retry.hidden=false; return; }
      const data=result.data;
      document.getElementById('gh-username').textContent=`@${data.username || 'RelV-Dev'}`;
      for (const [id,key] of [['gh-repos','totalRepos'],['gh-commits','totalCommits'],['gh-contributions','contributionsCurrentYear']]) {
        document.getElementById(id).textContent=Number.isFinite(Number(data[key])) ? Number(data[key]).toLocaleString(locale) : '—';
      }
      githubContainer._githubScene?.dispose();
      window.PortfolioGithubScene.mount(githubContainer, data);
      status.textContent=data.contributionGraph.length ? '' : t('Belum ada data kontribusi dari GitHub.');
      retry.hidden=true;
    };
    pendingData.then(applyData);
    retry.onclick=async()=>{
      retry.disabled=true; status.textContent=t('Memuat ulang data GitHub…');
      try { applyData({data:await fetchData()}); } catch(error) { applyData({error}); }
      finally { retry.disabled=false; }
    };
    githubInitialized=true;
  } catch(error) {
    console.warn('GitHub visualization unavailable:',error.message);
    githubLoadingStatus.textContent=t('Visualisasi belum berhasil dimuat.');
    githubLoadButton.textContent=t('Coba lagi'); githubLoadButton.disabled=false;
    githubContainer.replaceChildren(githubLoadingStatus,githubLoadButton);
  } finally {
    githubInitializing=false; githubContainer.setAttribute('aria-busy','false');
  }
}
})();
