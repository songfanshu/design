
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

  const research = document.getElementById('home-research');
  const directions = [...research.querySelectorAll('.home-direction')];
  const directionLinks = [...research.querySelectorAll('.research-intro a')];
  function chooseDirection(direction) {
    directions.forEach((panel,index) => {
      panel.hidden = panel !== direction;
      if (panel === direction) directionLinks[index].setAttribute('aria-current','location');
      else directionLinks[index].removeAttribute('aria-current');
    });
  }
  function highlightNav(id) {
    nav.querySelectorAll('a').forEach(link => {
      if (link.hash === '#' + id) link.setAttribute('aria-current','page');
      else link.removeAttribute('aria-current');
    });
  }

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
  function positionRoute(page, target, smooth) {
    if (target === page || target.matches('[role="tabpanel"]')) {
      page.scrollTop = 0;
      return;
    }
    if (target.matches('details.roster-person')) target.open = true;
    const inset = page === team ? rosterNav.offsetHeight + 8 : 0;
    const destination = research.contains(target) ? research : target;
    const offset = destination.getBoundingClientRect().top - page.getBoundingClientRect().top + page.scrollTop;
    page.scrollTo({top:Math.max(0,offset-inset),behavior:smooth ? 'smooth' : 'auto'});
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
      if (active) p.classList.remove('unvisited');
      p.classList.toggle('active',active);
      p.classList.toggle('before',i<index);
      p.classList.toggle('leaving',!initial && p === oldPage && oldPage !== page);
      p.inert = !active;
      p.setAttribute('aria-hidden',String(!active));
    });
    highlightNav(page.id);
    if (page === home) chooseDirection(target.closest('.home-direction') || directions[0]);
    if (page.id === 'publications') {
      const tab = outputButtons.find(button => button.getAttribute('aria-controls') === id);
      showOutput(tab || outputButtons[0]);
    }
    closeMenu();
    const title = research.contains(target) ? '研究方向' : page.getAttribute('aria-label');
    document.title = title + ' | AMBIC · 中山大学先进集成电路材料与类脑芯片课题组';
    if(push && location.hash !== '#'+id) history.pushState({page:id},'', '#'+id);
    positionRoute(page, target, push && !reduced.matches && oldPage === page);
    // Initial fragment scrolling runs after deferred scripts and can hide the section controls.
    if (initial && target !== page) {
      window.addEventListener('load', () => requestAnimationFrame(() => {
        if (id === lastRoute) positionRoute(page, target, false);
      }), {once:true});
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
    if(e.altKey||e.metaKey||e.ctrlKey||e.defaultPrevented||e.target.closest('input,textarea,select,button,[contenteditable],dialog,.home-carousel'))return;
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
    if(!paused&&!finder.open&&!focused&&!hovered&&visible&&!document.hidden&&activePage==='home')timer=setInterval(()=>renderSlide(slide+1),6500);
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
  function navigateOutput(button) {
    show(button.getAttribute('aria-controls'), {push:true});
  }
  outputButtons.forEach(button => button.addEventListener('click', () => navigateOutput(button)));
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
    navigateOutput(outputButtons[index]);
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
      const matches=(!year.value||p.querySelector('.pub-year').textContent.trim()===year.value)&&tokens.every(t=>p.dataset.search.includes(t));
      p.hidden=!matches;if(matches)count++;
    });
    document.getElementById('paper-count').textContent='共 '+count+' 篇';
    document.getElementById('paper-empty').hidden=count!==0;
    document.querySelector('.publication-list').hidden=count===0;
  }
  search.addEventListener('input',filterPapers);year.addEventListener('change',filterPapers);
  document.getElementById('paper-reset').addEventListener('click',()=>{search.value='';year.value='';filterPapers();});

  const dialog = document.getElementById('portrait-dialog');
  const preview = dialog.querySelector('img');
  const caption = dialog.querySelector('p');
  document.querySelectorAll('.roster-avatar img').forEach(img => {
    const avatar = img.parentElement;
    const person = avatar.closest('.roster-person, .roster-student');
    const name = person.querySelector('strong, .roster-student-name').textContent;
    const zoom = document.createElement('button');
    zoom.className = 'portrait-zoom';
    zoom.type = 'button';
    zoom.setAttribute('aria-label','查看' + name + '的照片');
    avatar.append(zoom);
    const unavailable = () => {
      img.hidden = true;
      avatar.removeAttribute('data-portrait');
      zoom.remove();
    };
    img.addEventListener('error',unavailable);
    if (img.complete && !img.naturalWidth) unavailable();
    zoom.addEventListener('click',event => {
      event.preventDefault();
      event.stopPropagation();
      if (!img.naturalWidth) return;
      preview.src = img.currentSrc || img.src;
      preview.alt = img.alt;
      caption.textContent = name;
      dialog.showModal();
    });
  });
  dialog.querySelector('.portrait-close').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});

  const team = document.getElementById('team');
  const rosterNav = team.querySelector('.team-roster-nav');
  const groups = [...rosterNav.querySelectorAll('a')].map(link => ({
    link, row: document.getElementById(link.hash.slice(1))
  }));
  const backTop = document.querySelector('.back-top');
  function updateScrollControls() {
    const current = document.getElementById(activePage);
    backTop.hidden = current.scrollTop < current.clientHeight * .75;
    if (current === home) {
      const inResearch = home.scrollTop >= research.offsetTop - home.clientHeight * .28;
      const activeLink = inResearch ? 'home-research' : 'home';
      if (nav.querySelector('[aria-current]')?.hash !== '#' + activeLink) highlightNav(activeLink);
    }
    if (current !== team) return;
    const edge = rosterNav.getBoundingClientRect().bottom + 12;
    const group = groups.filter(item => item.row.getBoundingClientRect().top <= edge).pop() || groups[0];
    groups.forEach(item => {
      if (item === group) item.link.setAttribute('aria-current', 'location');
      else item.link.removeAttribute('aria-current');
    });
  }
  pages.forEach(page => page.addEventListener('scroll', updateScrollControls, {passive:true}));
  document.addEventListener('ambic:pagechange', updateScrollControls);
  window.addEventListener('resize', updateScrollControls);
  backTop.addEventListener('click', () => {
    const current = document.getElementById(activePage);
    current.tabIndex = -1;
    current.focus({preventScroll:true});
    if (current === home && lastRoute !== 'home') {
      history.replaceState({page:'home'}, '', '#home');
      lastRoute = 'home';
    }
    current.scrollTo({top:0, behavior:reduced.matches ? 'auto' : 'smooth'});
  });

  const finder = document.getElementById('site-search');
  const query = finder.querySelector('input');
  const results = finder.querySelector('.search-results');
  const entries = [];
  function addEntry(category, label, href, extra = '') {
    entries.push({category, label, href, keywords:normalize([category,label,extra].join(' '))});
  }
  nav.querySelectorAll('a[href^="#"]').forEach(link => addEntry('栏目', link.textContent, link.hash));
  outputButtons.forEach(button => {
    addEntry('科研成果', button.textContent, '#' + button.getAttribute('aria-controls'));
  });
  document.querySelectorAll('.team-culture-panel').forEach(section => {
    addEntry('团队建设', section.querySelector('h3').textContent, section.querySelector('a').getAttribute('href'), section.textContent);
  });
  addEntry('研究亮点','让仿视网膜在弱光下看清数字','#research-highlight','钙钛矿 科研进展 暗光成像');
  addEntry('联系我们','校园位置 · 中山大学深圳校区','#map','地图 地址 交通 公常路 66 号');
  addEntry('联系我们','电话与教师邮箱','#contact',document.querySelector('.contact-info').textContent);
  addEntry('论文解读','协同创新 · 论文解读','team-culture/collaboration.html','论文讲解');
  const explainers = [
    { slug:'jiao-lipon', title:'高温 LiPON 突触晶体管：从离子动态到储备池计算', doi:'10.1109/TED.2026.3709783', year:'2026', authors:"焦培城 Peicheng Jiao Zhiyuan Luo 江政东 Zhengdong Jiang 熊宇涛 Yutao Xiong 何志豪 Zhihao He 杨松松 Songsong Yang 曾建敏 曾剑敏 Jianmin Zeng 刘阳辉 Yanghui Liu 刘钢 Gang Liu" },
    { slug:'jiao-oxide', title:'合金能带调控：面向日盲紫外的自供能探测', doi:'10.3390/technologies14010023', year:'2026', authors:"Lu Gan 焦培城 Peicheng Jiao 江政东 Zhengdong Jiang 熊宇涛 Yutao Xiong 刘阳辉 Yanghui Liu" },
    { slug:'jiao-scin', title:'退火与缺陷调控：Sc–In–O 日盲紫外自供能探测', doi:'10.1039/d5tc01232e', year:'2025', authors:"江政东 焦培城 熊宇涛 刘阳辉 Zhengdong Jiang, Peicheng Jiao, Yutao Xiong, Zhiyuan Luo, Dan Zhang, Yanghui Liu, Wei Zheng" },
    { slug:'jiao-yox', title:'线性可调光电突触：在传感器内实现储备池计算', doi:'10.1109/TED.2024.3421912', year:'2024', authors:"江政东 焦培城 刘阳辉 Zhengdong Jiang, Zhiyuan Luo, Kekang Liu, Peicheng Jiao, Wei Liu, Yanghui Liu" },
    { slug:'luox-mof', title:'界面工程驱动的光突触：从光记忆到感内储备池计算', doi:'10.1016/j.cej.2026.174194', year:'2026', authors:"熊宇涛 Yutao Xiong 江政东 Zhengdong Jiang 焦培城 Peicheng Jiao 于明珂 Mingke Yu Xiang Zhang 汪宏 Hong Wang Zhiqun Lin Mengye Wang 刘阳辉 Yanghui Liu" },
    { slug:'mercury-saw', title:'分子识别与声表面波：高灵敏汞离子检测', doi:'10.1039/d3ay01188g', year:'2023', authors:"汪宏 Huimin Sun, Chunzhen Yang, Hong Wang" },
    { slug:'organic-array', title:'有机单微晶的可寻址光感知阵列', doi:'10.1002/admt.202101457', year:'2022', authors:"汪宏 Zhenyu Fang, Hong Wang, Junfeng Liang, Zhifang Wang, Wenchong Wang, Feng Huang" },
    { slug:'organic-synapse', title:'突触阵列与 FPGA 构建混合信号类脑硬件', doi:'10.1038/s41467-023-43542-2', year:'2023', authors:"曾建敏 Shuzhi Liu, Jianmin Zeng, Zhixin Wu, Han Hu, Ao Xu, Xiaohe Huang, Weilin Chen, Qilai Chen, Zhe Yu, Yinyu Zhao, Rong Wang, Tingting Han, Chao Li, Pingqi Gao, Hyunwoo Kim, Seung Jae Baik" },
    { slug:'perovskite-retina', title:'仿视网膜前端连接感知与运动决策', doi:'10.1126/sciadv.ads2834', year:'2025', authors:"刘钢 曾建敏 Zhilong He, Hongxiao Duan, Jianmin Zeng, Jie Zhou, Xiaolong Zhong, Zhixin Wu, Shenzhou Ni, Ze Jiang, Guangjun Xie, Jung-Yong Lee, Yi Lu, Yonghong Zeng, Biao Zhang, Wu Bin Ying, Zhibin Yang, Zhang Zhang, Gang Liu" },
    { slug:'porous-gas', title:'多孔有机单晶：兼顾电荷输运与气体接触', doi:'10.26599/NR.2025.94907299', year:'2025', authors:"汪宏 于明珂 Zhangjin Chen, Suhui Wang, Mingke Yu, Peng Li, Xu Zhang, Hong Wang, Tengxiao Guo, Chuan Liu" },
    { slug:'vp-anisotropy', title:'低对称紫磷：从晶体结构到偏振感知', doi:'10.1021/acs.nanolett.3c02951', year:'2023', authors:"刘钢 曾建敏 Weilin Chen, An Chen, Ruan Zhang, Jianmin Zeng, Lihui Zhang, Mengyue Gu, Chaofan Wang, Mingyuan Huang, Yanbo Guo, Hongxiao Duan, Chunguang Hu, Wanfu Shen, Baoxin Niu, Kenji Watanabe, Takashi Taniguchi, Jinying Zhang, Jinjin Li, Xinghan Cai, Gang Liu" },
    { slug:'vp-contrast', title:'高质量范德华界面：低暗电流与高对比度成像', doi:'10.1002/adom.202301399', year:'2024', authors:"刘钢 Weilin Chen, Ruan Zhang, Mengyue Gu, Lihui Zhang, Binghe Xie, Zhe Yu, An Chen, Jinjin Li, Shuzhi Liu, Pingqi Gao, Jinying Zhang, Xinghan Cai, Gang Liu" },
    { slug:'vp-molecular-heterojunction', title:'二维原子—分子异质结：可调电荷转移与能带结构', doi:'10.1002/adma.202410097', year:'2024', authors:"刘钢 曾剑敏 Weilin Chen, An Chen, Xue Liu, Fan Shu, Jianmin Zeng, Jinying Zhang, Hongbo Xu, Gaoliang Peng, Zhi Yang, Jinjin Li, Gang Liu" },
    { slug:'vp-tunnel', title:'垂直紫磷隧穿结：缩短输运路径与增强光探测', doi:'10.1364/OL.561784', year:'2025', authors:"刘钢 Ying Liu, Weilin Chen, Jiaxin Wu, Shuangxing Zhu, Ruan Zhang, Junning Mei, Yu Chen, Qi Sun, Hanchen Liu, Kenji Watanabe, Takashi Taniguchi, Jinying Zhang, Gang Liu, Xinghan Cai" },
    { slug:'xu-calcium', title:'石墨–PDMS 固态离子选择电极：连续监测血液游离钙', doi:'10.1016/j.microc.2025.114827', year:'2025', authors:"徐烨松 汪洪 李永春 Yesong Xu Ye-Song Xu Xu Yesong Yongchun Li Hongrui Liu Hao Duan Hong Wang" },
    { slug:'xu-thrombin', title:'单晶 ZnO 光电化学晶体管：高灵敏凝血酶检测', doi:'10.1021/acs.jpclett.5c03358', year:'2025', authors:"徐烨松 汪洪 Yu-Xuan Chen Ye-Song Xu Yesong Xu Zi-Wen Dai Hui-Yan Zheng Ting Cai Ya-Li Sun Ming Chen Hong Wang Hui Mei Sheng-Hua Liu" },
    { slug:'yu-mof', title:'MOF/有机异质结：从宽谱吸收到自供能探测', doi:'10.1088/1674-4926/25110031', year:'2026', authors:"于明珂 Mingke Yu 郑惠燕 Huiyan Zheng 熊宇涛 Yutao Xiong 汪宏 Hong Wang 刘阳辉 Yanghui Liu 刘钢 Gang Liu" }
  ];
  explainers.forEach(article => {
    addEntry('论文解读', article.title, 'team-culture/' + article.slug + '-paper.html',
      [article.year, article.authors, article.doi, '论文讲解'].join(' '));
  });
  document.querySelectorAll('.home-direction').forEach(section => {
    addEntry('研究方向', section.querySelector('h2').textContent, section.querySelector('a').getAttribute('href'), section.textContent);
  });
  document.querySelectorAll('.roster-person,.roster-student').forEach((person,index) => {
    if (!person.id) person.id = 'member-' + (index + 1);
    const name = person.querySelector('.roster-person-name strong,.roster-student-name').textContent;
    const role = person.closest('.roster-row').querySelector('h3').textContent;
    addEntry('团队成员', name + ' · ' + role, '#' + person.id, person.textContent);
  });
  document.querySelectorAll('.updates-feature,.update-item').forEach(link => {
    addEntry('动态新闻', link.querySelector('h3').textContent, link.getAttribute('href'), link.textContent);
  });
  papers.forEach(paper => {
    const reference = paper.querySelector('.pub-reference');
    addEntry('论文', paper.querySelector('.pub-title').textContent, reference.href, reference.textContent);
    const video = paper.querySelector('.pub-video-link');
    if (video) addEntry('实验视频', '钙钛矿仿视网膜 · ' + video.textContent, video.getAttribute('href'), reference.textContent);

    const explainer = explainers.find(article => reference.href.endsWith('/' + article.doi));
    paper.dataset.search = normalize(reference.textContent + ' ' + (explainer?.title || ''));
    const copy = document.createElement('button');
    copy.className = 'copy-reference';
    copy.textContent = '复制引用';
    copy.setAttribute('aria-live','polite');
    let reset;
    copy.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(reference.textContent.trim());
        copy.textContent = '已复制';
      } catch {
        const selection = window.getSelection();
        selection.selectAllChildren(reference);
        copy.textContent = '请手动复制';
      }
      clearTimeout(reset);
      reset = setTimeout(() => { copy.textContent = '复制引用'; }, 2200);
    });
    paper.append(copy);
  });

  function searchSite() {
    const tokens = normalize(query.value.trim()).split(/\s+/).filter(Boolean);
    const matches = tokens.length
      ? entries.filter(entry => tokens.every(token => entry.keywords.includes(token)))
          .sort((a,b) => Number(normalize(b.label).includes(tokens[0])) - Number(normalize(a.label).includes(tokens[0])))
      : entries.filter(entry => entry.category === '栏目');
    finder.querySelector('[role="status"]').textContent = !tokens.length ? '快速访问'
      : matches.length ? '找到 ' + matches.length + ' 条结果' : '未找到相关内容，请尝试其他关键词。';
    results.replaceChildren(...matches.map(entry => {
      const link = document.createElement('a');
      link.href = entry.href;
      if (entry.href.startsWith('https:')) {
        link.target = '_blank';
        link.rel = 'noopener';
      }
      const category = document.createElement('span');
      category.textContent = entry.category;
      link.append(category, entry.label);
      return link;
    }));
    results.scrollTop = 0;
  }
  function openSearch() {
    closeMenu();
    query.value = '';
    searchSite();
    finder.showModal();
    syncCarousel();
    query.focus();
  }
  document.querySelector('.search-open').addEventListener('click', openSearch);
  finder.addEventListener('close', syncCarousel);
  finder.querySelector('button').addEventListener('click', () => finder.close());
  finder.addEventListener('click', event => {
    if (event.target === finder || event.target.closest('a')) finder.close();
  });
  query.addEventListener('input', searchSite);
  query.addEventListener('keydown', event => {
    if (event.isComposing) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      finder.close();
    }
    if (event.key === 'Enter') results.firstElementChild?.click();
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      results.firstElementChild?.focus();
    }
  });
  results.addEventListener('keydown', event => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    if (event.key === 'ArrowUp') (event.target.previousElementSibling || query).focus();
    else event.target.nextElementSibling?.focus();
  });
  document.addEventListener('keydown', event => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k' && !dialog.open) {
      event.preventDefault();
      openSearch();
    }
  });


  // Defer layout and lazy images until each section is first opened.
  pages.forEach(page => page.classList.add('unvisited'));
  document.body.classList.add('initializing');
  renderSlide(0);
  show(location.hash.slice(1)||new URLSearchParams(location.search).get('page')||'home',{initial:true});
  requestAnimationFrame(()=>requestAnimationFrame(()=>document.body.classList.remove('initializing')));
})();
