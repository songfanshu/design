
(() => {
  'use strict';
  const pages = [...document.querySelectorAll('#pages > .page')];
  const nav = document.getElementById('mainNav');
  const menu = document.querySelector('.menu-toggle');
  const home = document.getElementById('home');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let activePage = 'home';
  let lastRoute = null;
  let mapLoaded = false;
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

  function resolveRoute(raw) {
    const id = raw === 'research' ? 'home-research' : raw;
    const target = document.getElementById(id);
    const page = target?.closest('#pages > .page');
    return page ? { id, target, page } : { id:'home',target:home,page:home };
  }

  function closeMenu() {
    nav.classList.remove('open');
    menu.setAttribute('aria-expanded','false');
    menu.setAttribute('aria-label','打开导航');
  }
  function show(raw, { push = false, initial = false } = {}) {
    const {id,target,page} = resolveRoute(raw);
    const index = pages.indexOf(page);
    const oldPage = pages.find(p=>p.id === activePage);
    const focusedInsideOld = oldPage?.contains(document.activeElement);
    activePage = page.id;
    lastRoute = id;
    pages.forEach((p,i)=>{
      const active = p === page;
      p.classList.toggle('active',active);
      p.classList.toggle('before',i<index);
      p.classList.toggle('leaving',!initial && p === oldPage && oldPage !== page);
      p.inert = !active;
      p.setAttribute('aria-hidden',String(!active));
    });
    nav.querySelectorAll('a').forEach(a=>{
      if(a.hash === '#'+page.id) a.setAttribute('aria-current','page');
      else a.removeAttribute('aria-current');
    });
    closeMenu();
    if(push && location.hash !== '#'+id) history.pushState({page:id},'', '#'+id);
    if(target === page) {
      if(push || initial) page.scrollTop=0;
    } else {
      const offset = target.getBoundingClientRect().top - page.getBoundingClientRect().top + page.scrollTop;
      page.scrollTo({top:Math.max(0,offset),behavior:push&&!reduced.matches&&oldPage===page?'smooth':'auto'});
    }
    if(push && focusedInsideOld && oldPage !== page){
      page.tabIndex=-1;page.focus({preventScroll:true});
    }
    if(page.id==='contact' && !mapLoaded){
      const map=document.querySelector('.map-frame iframe[data-src]');
      if(map){map.src=map.dataset.src;mapLoaded=true;}
    }
    document.dispatchEvent(new CustomEvent('ambic:pagechange'));
  }
  menu.addEventListener('click',()=>{
    const open=nav.classList.toggle('open');
    menu.setAttribute('aria-expanded',String(open));
    menu.setAttribute('aria-label',open?'关闭导航':'打开导航');
  });
  document.addEventListener('click',e=>{
    const link=e.target.closest('a[href^="#"]');
    if(link){
      if(e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
      const raw=link.hash.slice(1);if(raw!=='research'&&!document.getElementById(raw))return;
      e.preventDefault();show(raw,{push:true});
    }else if(!nav.contains(e.target)&&!menu.contains(e.target))closeMenu();
  });
  const syncRoute=()=>{
    const raw=location.hash.slice(1)||new URLSearchParams(location.search).get('page')||'home';
    if(resolveRoute(raw).id!==lastRoute)show(raw);
  };
  window.addEventListener('popstate',syncRoute);
  window.addEventListener('hashchange',syncRoute);

  // Single intentional navigation handler for keyboard and horizontal gestures.
  function movePage(delta) {
    const i=pages.findIndex(p=>p.id===activePage);
    const next=pages[Math.min(pages.length-1,Math.max(0,i+delta))];
    if(next.id!==activePage)show(next.id,{push:true});
  }
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'){
      if(nav.classList.contains('open')){closeMenu();menu.focus();}
      return;
    }
    if(e.defaultPrevented||e.target.closest('input,textarea,select,button,[contenteditable],dialog,.home-carousel'))return;
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();movePage(e.key==='ArrowRight'?1:-1);}
  });
  let pageTouch=null;
  const main=document.getElementById('pages');
  main.addEventListener('touchstart',e=>{
    if(e.touches.length!==1||e.target.closest('.home-carousel,button,input,select,iframe')){pageTouch=null;return;}
    pageTouch={x:e.touches[0].clientX,y:e.touches[0].clientY};
  },{passive:true});
  main.addEventListener('touchcancel',()=>pageTouch=null,{passive:true});
  main.addEventListener('touchend',e=>{
    if(!pageTouch)return;
    const dx=e.changedTouches[0].clientX-pageTouch.x,dy=e.changedTouches[0].clientY-pageTouch.y;
    pageTouch=null;if(Math.abs(dx)>95&&Math.abs(dx)>Math.abs(dy)*2)movePage(dx<0?1:-1);
  },{passive:true});

  // The homepage has a dedicated carousel and a natural vertical scroll area.
  const hero=document.querySelector('.home-carousel');
  const slides=[...hero.querySelectorAll('.home-carousel-slide')];
  const dots=[...hero.querySelectorAll('[data-hero-slide]')];
  const steps=[...hero.querySelectorAll('[data-hero-step]')];
  const pause=hero.querySelector('[data-hero-pause]');
  let slide=0,timer=null,paused=reduced.matches,visible=true,focused=false,hovered=false;
  const pauseIcon='<svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor"><rect x="4" y="3" width="3" height="10" rx=".5"/><rect x="9" y="3" width="3" height="10" rx=".5"/></svg>';
  const playIcon='<svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor"><path d="M5 3l8 5-8 5z"/></svg>';
  function renderSlide(i){
    slide=(i+slides.length)%slides.length;
    slides.forEach((s,j)=>{const on=j===slide;s.classList.toggle('is-active',on);s.inert=!on;s.setAttribute('aria-hidden',String(!on));});
    dots.forEach((d,j)=>d.setAttribute('aria-pressed',String(j===slide)));
  }
  function syncCarousel(){
    clearInterval(timer);timer=null;
    if(pause.getAttribute('aria-pressed')!==String(paused))pause.innerHTML=paused?playIcon:pauseIcon;
    pause.setAttribute('aria-pressed',String(paused));
    pause.setAttribute('aria-label',paused?'播放自动轮播':'暂停自动轮播');
    if(!paused&&!focused&&!hovered&&visible&&!document.hidden&&activePage==='home')timer=setInterval(()=>renderSlide(slide+1),6500);
  }
  function changeSlide(i){renderSlide(i);syncCarousel();}
  dots.forEach((b,i)=>b.addEventListener('click',()=>changeSlide(i)));
  steps.forEach(b=>b.addEventListener('click',()=>changeSlide(slide+Number(b.dataset.heroStep))));
  pause.addEventListener('click',()=>{paused=!paused;syncCarousel();});
  hero.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch'){hovered=true;syncCarousel();}});
  hero.addEventListener('pointerleave',()=>{hovered=false;syncCarousel();});
  hero.addEventListener('focusin',e=>{focused=e.target.matches(':focus-visible');syncCarousel();});
  hero.addEventListener('focusout',e=>{if(!hero.contains(e.relatedTarget)){focused=false;syncCarousel();}});
  hero.addEventListener('keydown',e=>{
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();e.stopPropagation();changeSlide(slide+(e.key==='ArrowRight'?1:-1));}
  });
  let heroTouch;
  hero.addEventListener('touchstart',e=>{heroTouch=e.touches.length===1?{x:e.touches[0].clientX,y:e.touches[0].clientY}:null;},{passive:true});
  hero.addEventListener('touchcancel',()=>heroTouch=null,{passive:true});
  hero.addEventListener('touchend',e=>{
    if(!heroTouch)return;
    const dx=e.changedTouches[0].clientX-heroTouch.x,dy=e.changedTouches[0].clientY-heroTouch.y;heroTouch=null;
    if(Math.abs(dx)>65&&Math.abs(dx)>Math.abs(dy)*1.7)changeSlide(slide+(dx<0?1:-1));
  },{passive:true});
  document.addEventListener('visibilitychange',syncCarousel);
  document.addEventListener('ambic:pagechange',syncCarousel);
  reduced.addEventListener('change',e=>{if(e.matches)paused=true;syncCarousel();});
  if('IntersectionObserver' in window)new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;syncCarousel();},{root:home,threshold:.25}).observe(hero);

  // Research output categories use accessible tabs and retain the paper filters.
  const outputTabs = document.querySelector('.research-output-nav');
  const outputButtons = [...outputTabs.querySelectorAll('[role="tab"]')];
  const mobileOutputTabs = window.matchMedia('(max-width:850px)');
  function syncOutputOrientation() {
    outputTabs.setAttribute('aria-orientation', mobileOutputTabs.matches ? 'horizontal' : 'vertical');
  }
  function showOutput(button) {
    outputButtons.forEach(tab => {
      const selected = tab === button;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
      document.getElementById(tab.getAttribute('aria-controls')).hidden = !selected;
    });
  }
  outputButtons.forEach(button => button.addEventListener('click', () => showOutput(button)));
  outputTabs.addEventListener('keydown', event => {
    const current = outputButtons.indexOf(event.target);
    if (current < 0) return;
    const horizontal = mobileOutputTabs.matches;
    const previous = horizontal ? 'ArrowLeft' : 'ArrowUp';
    const next = horizontal ? 'ArrowRight' : 'ArrowDown';
    let index = current;
    if (event.key === 'Home') index = 0;
    else if (event.key === 'End') index = outputButtons.length - 1;
    else if (event.key === previous) index = (current - 1 + outputButtons.length) % outputButtons.length;
    else if (event.key === next) index = (current + 1) % outputButtons.length;
    else return;
    event.preventDefault();
    outputButtons[index].focus();
    showOutput(outputButtons[index]);
  });
  syncOutputOrientation();
  mobileOutputTabs.addEventListener('change', syncOutputOrientation);

  // Publications can be searched by author, title, journal, DOI, or year.
  const search=document.getElementById('paper-search'),year=document.getElementById('paper-year');
  const papers=[...document.querySelectorAll('.publication-list .publication')];
  const normalize=v=>v.normalize('NFKC').toLocaleLowerCase().replace(/[–—−]/g,'-');
  function filterPapers(){
    const tokens=normalize(search.value.trim()).split(/\s+/).filter(Boolean);
    let count=0;
    papers.forEach(p=>{
      const matches=(!year.value||p.querySelector('.pub-year').textContent.trim()===year.value)&&tokens.every(t=>normalize(p.textContent).includes(t));
      p.hidden=!matches;if(matches)count++;
    });
    document.getElementById('paper-count').textContent='共 '+count+' 篇';
    document.getElementById('paper-empty').hidden=count!==0;
    document.querySelector('.publication-list').hidden=count===0;
  }
  search.addEventListener('input',filterPapers);year.addEventListener('change',filterPapers);
  document.getElementById('paper-reset').addEventListener('click',()=>{search.value='';year.value='';filterPapers();});

  // Keep portraits available even if an external source temporarily fails.
  const dialog=document.getElementById('portrait-dialog'),preview=dialog.querySelector('img');
  document.querySelectorAll('.roster-avatar img').forEach(img=>{
    img.addEventListener('error',()=>{img.hidden=true;img.parentElement.removeAttribute('data-portrait');});
    if(img.complete&&img.naturalWidth===0){img.hidden=true;img.parentElement.removeAttribute('data-portrait');}
    img.parentElement.addEventListener('dblclick',e=>{
      if(img.hidden||!img.naturalWidth)return;
      e.preventDefault();e.stopPropagation();preview.src=img.currentSrc||img.src;preview.alt=img.alt;dialog.showModal();
    });
  });
  dialog.querySelector('.portrait-close').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});

  document.body.classList.add('initializing');
  renderSlide(0);
  show(location.hash.slice(1)||new URLSearchParams(location.search).get('page')||'home',{initial:true});
  requestAnimationFrame(()=>requestAnimationFrame(()=>document.body.classList.remove('initializing')));
})();
