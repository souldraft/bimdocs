/* bimdocs navigation, written for this site:
   contents drawer that pushes the page down, phone bar, reading pill, shrinking breadcrumb,
   next-chapter card, flip cards for Check yourself, focus mode, quick text size, and early loading of the next page.
   Every movement is transform or opacity, 0.3 s or less, and none of it moves when motion is off. */
(function(){
var d=document,H=d.documentElement,B=d.body,ROOT=H.dataset.root||'';
var BOARD=B.classList.contains('board'),placeP=null;
function $(s,e){return (e||d).querySelector(s)}
function $$(s,e){return [].slice.call((e||d).querySelectorAll(s))}
function el(t,c,h){var x=d.createElement(t);if(c)x.className=c;if(h!=null)x.innerHTML=h;return x}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function get(k){try{return localStorage.getItem(k)}catch(e){return null}}
function put(k,v){try{localStorage.setItem(k,v)}catch(e){}}
function still(){return H.classList.contains('mo-off')}
function toast(m){if(window.bdToast)window.bdToast(m)}
function editable(t){return t&&(t.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))}
var ICO={
  home:'<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 9.8V20h13V9.8"/>',
  list:'<path d="M8 6h13M8 12h13M8 18h13"/><path d="M3.5 6h.01M3.5 12h.01M3.5 18h.01"/>',
  search:'<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  board:'<rect x="3" y="3" width="7.5" height="7.5" rx="1.5"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="1.5"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="1.5"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.5"/>',
  up:'<path d="m6 15 6-6 6 6"/>',
  x:'<path d="M6 6l12 12M18 6 6 18"/>',
  arrow:'<path d="M5 12h14M13 6l6 6-6 6"/>',
  start:'<path d="M5 21V4"/><path d="M5 4h11l-2 4 2 4H5"/>',
  learn:'<path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H11v16H5.5A1.5 1.5 0 0 1 4 18.5z"/><path d="M20 5.5A1.5 1.5 0 0 0 18.5 4H13v16h5.5a1.5 1.5 0 0 0 1.5-1.5z"/>',
  map:'<path d="M9 4 3 6.5v13.5l6-2.5 6 2.5 6-2.5V4l-6 2.5z"/><path d="M9 4v13.5M15 6.5V20"/>',
  bim:'<path d="M12 3 3.5 7.5 12 12l8.5-4.5z"/><path d="M3.5 12 12 16.5 20.5 12M3.5 16.5 12 21l8.5-4.5"/>',
  openbim:'<path d="M12 3 4 7.5v9L12 21l8-4.5v-9z"/><path d="M4 7.5 12 12l8-4.5M12 12v9"/>',
  lookup:'<circle cx="10.5" cy="10.5" r="6"/><path d="m20 20-5-5"/><path d="M8 10.5h5"/>',
  tools:'<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8.5 12h.01M12 12h.01M15.5 12h.01M8.5 16h.01M12 16h.01M15.5 16h.01"/>',
  glossary:'<path d="M6 4h12v16H6z"/><path d="M9.5 15 12 8l2.5 7M10.3 13h3.4"/>',
  me:'<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5a7.5 7.5 0 0 1 15 0"/>',
  dot:'<circle cx="12" cy="12" r="2.5"/>'
};
function svg(n){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+ICO[n]+'</svg>'}
var PATH=location.pathname.replace(/index\.html$/,'');
function here(u){var a=d.createElement('a');a.href=ROOT+u;return a.pathname.replace(/index\.html$/,'')===PATH}

/* ---------- scroll direction: the phone bar and the breadcrumb pill step aside while you read down ---------- */
var lastY=scrollY,sdT=0;
addEventListener('scroll',function(){if(sdT)return;sdT=requestAnimationFrame(function(){sdT=0;var y=scrollY,end=y+innerHeight>=d.documentElement.scrollHeight-8;
  if(y>lastY+6&&y>140&&!end)H.classList.add('sd');else if(y<lastY-6||y<140||end)H.classList.remove('sd');lastY=y})},{passive:true});

/* ---------- contents drawer: pushes the page down and lists every series and chapter ---------- */
var top=$('.top')||$('#top'),dbtn=$('[data-drawer]'),drw=null,veil=null,C=null,tab=null;
var DN=[['architecture','Architecture'],['structure','Structure'],['mep','MEP'],['bim','BIM'],['fm','FM'],['construction','Construction']];
function loadC(cb){if(C)return cb();fetch(ROOT+'assets/contents.json').then(function(r){return r.json()}).then(function(j){C=j;cb()}).catch(function(){C={};cb()})}
function curTab(){var t='architecture';DN.forEach(function(x){(C[x[0]]||[]).forEach(function(e){if(PATH.indexOf(new URL(ROOT+e[2],location.href).pathname)===0)t=x[0]})});
  if(/\/bim\//.test(PATH))t='bim';return t}
function rowsFor(k,q){var L=C[k]||[];q=(q||'').toLowerCase().trim();
  return L.filter(function(e){return !q||(e[0]+' '+e[1]).toLowerCase().indexOf(q)>-1}).map(function(e){
    var cur=PATH.indexOf(new URL(ROOT+e[2],location.href).pathname)===0;
    return '<li><a href="'+esc(ROOT+e[2])+'"'+(cur?' aria-current="page"':'')+'><span class="dk">'+esc(e[0])+'</span><span class="dt">'+esc(e[1])+'</span></a></li>'}).join('')}
function drawC(){if(!drw)return;var q=$('#drq',drw).value,box=$('.drw-list',drw);
  if(q.trim()){var h='';DN.forEach(function(x){var r=rowsFor(x[0],q);if(r)h+='<h3 class="drh">'+x[1]+'</h3><ol>'+r+'</ol>'});box.innerHTML=h||'<p class="mut small">No series or chapter has that in its name. Search looks inside the cards too.</p>';$$('.drw-tabs button',drw).forEach(function(b){b.setAttribute('aria-selected','false')});return}
  $$('.drw-tabs button',drw).forEach(function(b){b.setAttribute('aria-selected',b.dataset.k===tab?'true':'false')});
  box.innerHTML='<ol>'+rowsFor(tab,'')+'</ol>'}
function makeDrawer(){
  drw=el('div','drw');drw.id='drw';drw.hidden=true;drw.setAttribute('role','dialog');drw.setAttribute('aria-label','Contents');
  var main=$$('.top .nav a').map(function(a){var h=a.getAttribute('href')||'',k=h.replace(/\/?(index\.html)?$/,'').split('/').pop();
    return '<a href="'+esc(h)+'"'+(a.hasAttribute('aria-current')?' aria-current="page"':'')+(a.target?' target="_blank" rel="noopener"':'')+'>'+svg(ICO[k]?k:'dot')+'<span>'+esc(a.textContent)+'</span></a>'}).join('');
  var xs=$$('.top .soc-i').map(function(a){return '<a href="'+esc(a.getAttribute('href'))+'" target="_blank" rel="noopener">'+a.innerHTML+'<span>'+esc(a.getAttribute('aria-label')||'')+'</span></a>'}).join('');
  var xa=$('.top [data-adjust]')?'<button type="button" data-xadj><span class="aa">Aa</span><span class="xl">Text size and motion</span><span class="xs">Text size</span></button>':'';
  var ac=$('.top [data-acct]'),xu=ac?'<a href="'+esc(ac.getAttribute('href'))+'" data-acctrow><span>Sign in</span></a>':'';
  drw.innerHTML='<div class="drw-in">'+(main?'<nav class="drw-main" aria-label="Main">'+main+'</nav>':'')+((xs||xa||xu)?'<div class="drw-x">'+xu+xa+xs+'</div>':'')+
    '<div class="drw-head"><h2 class="drw-t">Contents</h2><input id="drq" type="search" placeholder="Filter series and chapters" aria-label="Filter series and chapters" autocomplete="off"></div>'+
    '<div class="drw-tabs" role="tablist">'+DN.map(function(x){return '<button type="button" role="tab" data-k="'+x[0]+'">'+x[1]+' <i></i></button>'}).join('')+'</div>'+
    '<div class="drw-list" role="tabpanel"><p class="mut small">Loading the contents…</p></div></div>';
  veil=el('div','drw-veil');veil.setAttribute('aria-hidden','true');
  B.appendChild(veil);B.appendChild(drw);if(window.bdAcct)bdAcct.paint();$$('[data-drawer],[data-bb=drawer],[data-mmenu]').forEach(function(b){b.setAttribute('aria-controls','drw')});
  drw.addEventListener('click',function(e){if(e.target.closest('[data-xadj]')){closeD(true);var ab=$('.top [data-adjust]');if(ab)setTimeout(function(){ab.click()},30);return}
    var b=e.target.closest('.drw-tabs button');if(b){tab=b.dataset.k;$('#drq',drw).value='';drawC();return}
    if(e.target.closest('a'))closeD(true)});
  $('#drq',drw).addEventListener('input',drawC);
  var tbs=$('.drw-tabs',drw),fade=function(){var m=tbs.scrollWidth-tbs.clientWidth;tbs.classList.toggle('more-r',m>2&&tbs.scrollLeft<m-2);tbs.classList.toggle('more-l',tbs.scrollLeft>2)};
  tbs.addEventListener('scroll',fade,{passive:true});addEventListener('resize',fade,{passive:true});drw._fade=fade;
  veil.addEventListener('click',function(){closeD()});
}
function markExp(m){$$('[data-drawer],[data-bb=drawer],[data-mmenu]').forEach(function(b){var mine=m==='menu'?!b.matches('[data-bb]'):b.matches('[data-bb]');b.setAttribute('aria-expanded',mine?'true':'false')})}
function setMode(m){drw.classList.toggle('m-menu',m==='menu');drw.classList.toggle('m-contents',m!=='menu');drw.setAttribute('aria-label',m==='menu'?'Menu':'Contents')}
function openD(m){if(!drw)makeDrawer();setMode(m);var tb=top&&top.offsetHeight?top:$('#mhead');var hb=tb?Math.max(0,tb.getBoundingClientRect().bottom):0;
  drw.style.top=hb+'px';drw.style.maxHeight='calc(100dvh - '+(hb+(H.classList.contains('has-bbar')?64:0))+'px)';veil.style.top=hb+'px';
  if(tb&&tb.id==='mhead'&&tb.parentNode&&drw.parentNode!==tb.parentNode){var sh=tb.parentNode;sh.appendChild(veil);sh.appendChild(drw);drw.style.zIndex='20';veil.style.zIndex='19';[drw,veil].forEach(function(x){['pointerdown','wheel','dblclick','touchstart'].forEach(function(t){x.addEventListener(t,function(e){e.stopPropagation()},{passive:true})});x.addEventListener('keydown',function(e){if(e.key!=='Escape')e.stopPropagation()})})}
  drw.hidden=false;loadC(function(){if(!tab)tab=curTab();$$('.drw-tabs button',drw).forEach(function(b){$('i',b).textContent=(C[b.dataset.k]||[]).length||''});drawC();drw._fade();
    var a=$('.drw-list [aria-current]',drw);if(a)a.scrollIntoView({block:'center'});H.style.setProperty('--dh',drw.offsetHeight+'px')});
  H.style.setProperty('--dh',drw.offsetHeight+'px');
  requestAnimationFrame(function(){H.classList.add('drw-open')});
  markExp(m);
  var f=$('.drw-tabs [aria-selected=true]',drw)||$('.drw-tabs button',drw);f&&f.focus({preventScroll:true})}
function closeD(nav){if(!drw||drw.hidden)return;H.classList.remove('drw-open');$$('[data-drawer],[data-bb=drawer],[data-mmenu]').forEach(function(b){b.setAttribute('aria-expanded','false')});
  var done=function(){if(!H.classList.contains('drw-open'))drw.hidden=true};if(still()||nav)done();else setTimeout(done,260);if(!nav&&dbtn)dbtn.focus({preventScroll:true})}
function toggleD(m){m=m||'contents';var on=drw&&!drw.hidden&&H.classList.contains('drw-open');
  if(on&&matchMedia('(max-width:760px)').matches&&!drw.classList.contains(m==='menu'?'m-menu':'m-contents')){setMode(m);markExp(m);drw.scrollTop=0;if(m!=='menu')drw._fade();H.style.setProperty('--dh',drw.offsetHeight+'px');return}
  on?closeD():openD(m)}
if(dbtn){dbtn.setAttribute('aria-expanded','false');dbtn.addEventListener('click',function(){toggleD('menu')})}
d.addEventListener('keydown',function(e){if(e.key==='Escape'&&drw&&!drw.hidden){closeD()}});
addEventListener('pageshow',function(){if(drw){H.classList.remove('drw-open');drw.hidden=true}});

/* ---------- phone bar: Home, Chapters, Search, Courses ---------- */
var bb=el('nav','bbar');bb.setAttribute('aria-label','Quick links');
bb.innerHTML='<a href="'+esc(ROOT||'./')+'"'+(here('')?' aria-current="page"':'')+'>'+svg('home')+'<span>Home</span></a>'+
  '<button type="button" data-bb="drawer" aria-expanded="false">'+svg('list')+'<span>Chapters</span></button>'+
  '<button type="button" data-bb="search">'+svg('search')+'<span>Search</span></button>'+
  '<a href="'+esc(ROOT+'learn/')+'"'+(PATH.indexOf(new URL(ROOT+'learn/',location.href).pathname)===0?' aria-current="page"':'')+'>'+svg('board')+'<span>Courses</span></a>';
B.appendChild(bb);H.classList.add('has-bbar');
bb.addEventListener('click',function(e){var b=e.target.closest('[data-bb]');if(!b)return;
  if(b.dataset.bb==='drawer')toggleD('contents');else{var s=$('[data-search]'),bq=$('#q');closeD(true);if(s)s.click();else if(BOARD&&bq){if(window.bdListLeave)window.bdListLeave();bq.focus()}else location.href=ROOT+'search/'}});

/* ---------- reading pages ---------- */
var art=$('article.art'),LAB=false;
/* openBIM lessons are long reading pages without the article frame: on phones they get the Sections bar and nothing else */
if(!art){var lm=$('main.lab:not(.lab-ix)');if(lm&&$$('section[id] > h2',lm).length>2){art=lm;LAB=true;H.classList.add('lab-read')}}
var secs=art?$$('section[id]',art).filter(function(s){return $(':scope > h2',s)&&s.id!=='refs'&&s.id!=='references'&&s.id!=='learn'}):[];
var curSec=-1;
function secName(s,num){var h=$(':scope > h2',s),n=$('.no',h),t=h.textContent.replace(n?n.textContent:'','').trim();return num?[n?n.textContent.trim():'',t]:t}
function pct(){if(!art)return 0;var r=art.getBoundingClientRect(),h=r.height-innerHeight*.6;return h>0?Math.min(1,Math.max(0,-r.top/h)):1}
function which(){var y=innerHeight*.32,c=-1;secs.forEach(function(s,i){if(s.getBoundingClientRect().top<y&&s.offsetParent!==null)c=i});return c}
function jump(s){var smooth=!still();s.scrollIntoView({behavior:smooth?'smooth':'auto',block:'start'});try{history.replaceState(null,'','#'+s.id)}catch(e){}}
var depthBtns=$$('[data-depth]:not(html)');
var FS=['s','m','l','xl'];
function readS(){try{return JSON.parse(get('bd-read')||'{}')||{}}catch(e){return {}}}
function size(step){var S=readS(),i=FS.indexOf(S.fs||'m');i=Math.max(0,Math.min(FS.length-1,i+step));S.fs=FS[i];put('bd-read',JSON.stringify(S));H.dataset.fs=S.fs;
  toast(['Small text','Normal text','Large text','Extra large text'][i]+'.');paintPill()}
function focusMode(on){if(on===undefined)on=!H.classList.contains('focus');H.classList.toggle('focus',on);put('bd-focus',on?'1':'0');
  toast(on?'Focus mode. Menus are hidden. Press F or Esc to leave.':'Menus are back.');paintPill();if(placeP)placeP()}
function depth(){if(!depthBtns.length)return;var v=H.dataset.depth==='plain'?'full':'plain',b=depthBtns.filter(function(x){return x.dataset.depth===v})[0];b&&b.click();paintPill()}

if(art){
  B.classList.add('has-art');
  /* expanding pill: where you are and how far, opens to the section list and the reading switches */
  var label=(($('.eyebrow',art)||{}).textContent||'').split('·').pop().trim()||'This page';
  var pw=el('div','rpw'),pill=el('div','rpill');
  pill.innerHTML='<div class="rp-panel" id="rp-panel" hidden><p class="rp-h">On this page</p><ol class="rp-toc">'+secs.map(function(s,i){var n=secName(s,1);return '<li><a href="#'+s.id+'" data-i="'+i+'"><span class="no">'+esc(n[0])+'</span><span>'+esc(n[1])+'</span></a></li>'}).join('')+'</ol>'+
    '<div class="rp-tools">'+(depthBtns.length?'<div class="rp-seg" role="group" aria-label="How much detail"><button type="button" data-rp="plain">Simple terms</button><button type="button" data-rp="full">Technical</button></div>':'')+
    '<div class="rp-seg" role="group" aria-label="Text size"><button type="button" data-rp="a-" aria-label="Smaller text">A</button><button type="button" data-rp="a+" aria-label="Larger text" class="big">A+</button></div>'+
    '<button type="button" class="rp-f" data-rp="focus" aria-pressed="false">Focus</button></div></div>'+
    '<button type="button" class="rp-b" aria-expanded="false" aria-controls="rp-panel"><span class="rp-l">'+esc(label)+'</span><span class="rp-dot" aria-hidden="true">·</span><span class="rp-p">0%</span><span class="rp-c">'+svg('up')+'</span></button>';
  pw.appendChild(pill);B.appendChild(pw);
  var rpb=$('.rp-b',pill),rpp=$('.rp-panel',pill),rpPct=$('.rp-p',pill),sbar=null,sbB=null,sbOn=false,sbLast=-2;
  var paintPill=function(){$$('[data-rp=plain],[data-rp=full]',rpp).forEach(function(b){b.setAttribute('aria-pressed',(H.dataset.depth||'full')===b.dataset.rp?'true':'false')});
    var fb=$('[data-rp=focus]',rpp);if(fb)fb.setAttribute('aria-pressed',H.classList.contains('focus')?'true':'false');
    var S=readS(),i=FS.indexOf(S.fs||'m');$('[data-rp="a-"]',rpp).disabled=i<=0;$('[data-rp="a+"]',rpp).disabled=i>=FS.length-1;
    $$('.rp-toc a',rpp).forEach(function(a,i){a.toggleAttribute('aria-current',i===curSec);a.classList.toggle('past',i<curSec)})};
  var openP=function(o){rpp.hidden=!o;rpb.setAttribute('aria-expanded',o?'true':'false');pill.classList.toggle('open',o);if(sbB){sbB.setAttribute('aria-expanded',o?'true':'false');sbar.classList.toggle('open',o)}if(o){paintPill();var c=$('.rp-toc [aria-current]',rpp);c&&c.scrollIntoView({block:'nearest'})}};
  rpb.addEventListener('click',function(){openP(rpp.hidden)});
  rpp.addEventListener('click',function(e){var a=e.target.closest('.rp-toc a');if(a){e.preventDefault();openP(false);jump(secs[+a.dataset.i]);return}
    var b=e.target.closest('[data-rp]');if(!b)return;var k=b.dataset.rp;
    if(k==='a-')size(-1);else if(k==='a+')size(1);else if(k==='focus')focusMode();else if(H.dataset.depth!==k&&(k!=='full'||H.dataset.depth==='plain'))depth()});
  d.addEventListener('pointerdown',function(e){if(!rpp.hidden&&!pill.contains(e.target)&&!(sbar&&sbar.contains(e.target)))openP(false)});
  d.addEventListener('keydown',function(e){if(e.key==='Escape'&&!rpp.hidden){openP(false);(sbOn?sbB:rpb).focus()}});

  /* no clause rail: its unlabelled ticks on the page edge repeated the section list that the side panel and the reading pill already show */
  var rail=null;
  /* card pages number the sections you can see, so Plain mode reads 01, 02, 03 with no gaps where Technical sections are hidden */
  var cardP=B.classList.contains('card-page')||/\/delivery\/./.test(location.pathname);
  function renum(){if(!cardP)return;var k=0;$$('section[id]',art).forEach(function(s){var i=secs.indexOf(s);var n=$(':scope > h2 .no',s);if(!n||getComputedStyle(s).display==='none')return;k++;var t=(k<10?'0':'')+k,nm=secName(s,1)[1];n.textContent=t;
    if(i<0)return;var ra=rail&&$('a[data-i="'+i+'"]',rail);if(ra){ra.setAttribute('aria-label',t+' '+nm);var sp=$('span',ra);if(sp)sp.textContent=t+' '+nm}
    var ta=$('.rp-toc a[data-i="'+i+'"] .no',pill);if(ta)ta.textContent=t})}
  /* in-page contents lists drop the links to sections that Plain mode hides */
  function syncToc(){$$('.side a[href^="#"],.oncard a').forEach(function(a){var t=document.getElementById(a.getAttribute('href').slice(1));if(!t)return;(a.closest('li')||a).hidden=getComputedStyle(t).display==='none'})}
  renum();syncToc();try{new MutationObserver(function(){renum();syncToc();if(placeP){placeP();sbLast=-2}}).observe(H,{attributes:true,attributeFilter:['data-depth']})}catch(e){}
  /* section strip: the same rail for phones and tablets, a thin bar under the header with one segment per section that fills as you read.
     A tap opens the section list. */
  var strip=null,segs=[];
  if(secs.length>1&&top){strip=el('button','srail');strip.type='button';strip.setAttribute('aria-label','Sections on this page: open the list');strip.setAttribute('aria-controls','rp-panel');
    strip.innerHTML=secs.map(function(s){return '<span data-h="'+esc(s.id)+'"><i></i></span>'}).join('');
    top.appendChild(strip);segs=$$('i',strip);H.classList.add('has-srail');strip.addEventListener('click',function(){openP(true);var c=$('.rp-toc [aria-current]',rpp)||$('.rp-toc a',rpp);c&&c.focus({preventScroll:true})})}

  /* Sections bar (phones, long pages): a labelled bar that stays under the header. It names the section you are in, counts it
     (3 of 9), shows how far through the page you are, and opens the section list, with the reading switches under it.
     On phones it takes the place of the unlabelled strip and the floating pill; tablets and laptops keep those. */
  var PH=matchMedia('(max-width:760px)');
  if(secs.length>2&&top){sbar=el('div','sbar');
    sbar.innerHTML='<button type="button" class="sb-b" aria-expanded="false" aria-controls="rp-panel"><span class="sb-k">'+svg('list')+'<span>Sections</span></span><span class="sb-t"><span class="sb-n"></span><span class="sb-x"></span></span><span class="sb-c"></span><span class="sb-v">'+svg('up')+'</span><span class="sb-p" aria-hidden="true"><i></i></span></button>';
    top.appendChild(sbar);sbB=$('.sb-b',sbar);sbB.addEventListener('click',function(){openP(rpp.hidden);if(!rpp.hidden){var c=$('.rp-toc [aria-current]',rpp)||$('.rp-toc a',rpp);c&&c.focus({preventScroll:true})}})}
  /* long means more than two and a half screens of reading; short pages keep the floating pill */
  placeP=function(){var on=!!sbar&&PH.matches&&!H.classList.contains('focus')&&art.offsetHeight>innerHeight*2.5;
    if(on===sbOn&&rpp.parentNode===(on?sbar:pill))return;if(!rpp.hidden)openP(false);sbOn=on;H.classList.toggle('has-sbar',on);
    if(on)sbar.appendChild(rpp);else pill.insertBefore(rpp,rpb);sbLast=-2};
  placeP();if(PH.addEventListener)PH.addEventListener('change',placeP);addEventListener('load',placeP);


  /* next chapter card: peeks up from the bottom near the end of the page */
  var nxa=LAB?null:$('.pnav a[rel=next]',art),nxc=null,nxGone=false,pnavIn=false;
  if(nxa){var sm=$('small',nxa),k=sm?sm.textContent.replace(/[→←]/g,'').trim():'Next',t=nxa.textContent.replace(sm?sm.textContent:'','').trim();
    nxc=el('div','nxc');nxc.innerHTML='<a href="'+esc(nxa.getAttribute('href'))+'" rel="next"><small>Next · '+esc(k)+'</small><b>'+esc(t)+'</b><span class="nx-go">'+svg('arrow')+'</span></a><button type="button" class="nx-x" aria-label="Hide the next chapter card">'+svg('x')+'</button>';
    B.appendChild(nxc);$('.nx-x',nxc).addEventListener('click',function(){nxGone=true;nxc.classList.remove('on')});
    if('IntersectionObserver' in window)new IntersectionObserver(function(es){pnavIn=es[0].isIntersecting;tick()}).observe(nxa.parentNode)}

  var tk=0,tick=function(){tk=0;var p=pct();rpPct.textContent=Math.round(p*100)+'%';pw.classList.toggle('on',scrollY>220);
    if(strip){strip.classList.toggle('on',scrollY>220);var ry=innerHeight*.32;secs.forEach(function(s,i){var r=s.getBoundingClientRect(),f=r.height>0?Math.min(1,Math.max(0,(ry-r.top)/r.height)):0;segs[i].style.transform='scaleX('+f.toFixed(3)+')'})}
    if(sbOn){sbar.classList.toggle('on',scrollY>220);$('.sb-p i',sbar).style.transform='scaleX('+p.toFixed(3)+')';
      var k=Math.max(0,which());if(k!==sbLast){sbLast=k;var vis=secs.filter(function(s){return s.offsetParent!==null}),cs=secs[k],at=Math.max(0,vis.indexOf(cs)),nm=secName(cs,1);
        $('.sb-n',sbar).textContent=nm[0];$('.sb-x',sbar).textContent=nm[1];$('.sb-c',sbar).textContent=(at+1)+' of '+vis.length;
        sbB.setAttribute('aria-label','Sections: '+nm[1]+', '+(at+1)+' of '+vis.length+'. Open the list')}}
    var c=which();if(c!==curSec){curSec=c;rail&&$$('a',rail).forEach(function(a,i){a.classList.toggle('on',i===c)});strip&&$$('span',strip).forEach(function(a,i){a.classList.toggle('on',i===c)});if(!rpp.hidden)paintPill()}
    if(nxc){var show=!nxGone&&!pnavIn&&p>.82;nxc.classList.toggle('on',show);H.classList.toggle('nx-on',show)}};
  addEventListener('scroll',function(){if(!tk)tk=requestAnimationFrame(tick)},{passive:true});addEventListener('resize',function(){placeP();tick()});tick();paintPill();
  depthBtns.forEach(function(b){b.addEventListener('click',function(){setTimeout(function(){paintPill();tick()},0)})});

  /* the focus switch: a way back when the menus are hidden */
  var fx=el('button','fexit',svg('x')+'<span>Leave focus</span>');fx.type='button';B.appendChild(fx);fx.addEventListener('click',function(){focusMode(false)});
  if(LAB){var rf=$('[data-rp=focus]',rpp);rf.parentNode.removeChild(rf)}
  if(!LAB)d.addEventListener('keydown',function(e){
    if(e.key==='Escape'&&H.classList.contains('focus')&&!$('.modal.on')&&(!drw||drw.hidden)&&rpp.hidden){focusMode(false);return}
    if(editable(e.target)||e.ctrlKey||e.metaKey||e.altKey||$('.modal.on'))return;
    if(e.key==='f'){e.preventDefault();focusMode()}else if(e.key==='-'){size(-1)}else if(e.key==='='||e.key==='+'){size(1)}else if(e.key==='p'&&depthBtns.length){depth()}});
}else{H.classList.remove('focus')}

/* the breadcrumb no longer turns into a floating pill: it covered the text, and the card bar at the foot plus the series list already say where you are */

/* ---------- flip cards: Check yourself questions turn over to show the answer ---------- */
function back(q,picked){var k=q.dataset.k,r=$('[data-o="'+k+'"]',q),ok=picked===r,w=$('.why',q);
  var b=el('div','qback','<p class="qv">'+(ok?'Right.':'Not quite.')+'</p><p class="qa"><span>Answer</span>'+esc(r?r.textContent:'')+'</p>'+(w?'<div class="qw">'+w.innerHTML+'</div>':'')+'<button type="button" class="qturn">See the question again</button>');
  q.appendChild(b);var f=el('button','qturn qfront','Turn the card over');f.type='button';q.appendChild(f);return b}
function turn(q,to){if(still()){q.classList.toggle('flipped',to);return}
  q.classList.add('fl-a');setTimeout(function(){q.classList.remove('fl-a');q.classList.toggle('flipped',to);q.classList.add('fl-b');setTimeout(function(){q.classList.remove('fl-b')},170)},130)}
d.addEventListener('click',function(e){
  var o=e.target.closest&&e.target.closest('.quiz [data-o]');
  if(o){var q=o.closest('.q');if(!q||$('.qback',q)||!q.classList.contains('answered'))return;back(q,o);setTimeout(function(){turn(q,true)},380);return}
  var t=e.target.closest&&e.target.closest('.qturn');if(t){var q2=t.closest('.q');turn(q2,!q2.classList.contains('flipped'));return}
  if(e.target.closest&&e.target.closest('[data-squiz-reset]'))$$('.quiz .q').forEach(function(q){q.classList.remove('flipped');$$('.qback,.qfront',q).forEach(function(x){x.remove()})})});

/* ---------- page drop where the browser has no view transitions (Firefox, older Safari): the page fades in on arrival
   (CSS, html.pd) and fades out quickly when you follow a link on this site. Skipped when motion is off. ---------- */
if(H.classList.contains('pd')){
  addEventListener('click',function(e){var a=e.target&&e.target.closest&&e.target.closest('a[href]');
    if(!a||e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||still())return;
    if((a.target&&a.target!=='_self')||a.hasAttribute('download'))return;
    if(a.origin!==location.origin||(a.pathname===location.pathname&&a.search===location.search)||!/^https?:$/.test(a.protocol))return;
    e.preventDefault();H.classList.add('pd-out');var go=a.href;setTimeout(function(){location.href=go},130)});
  addEventListener('pageshow',function(){H.classList.remove('pd-out')})}

/* ---------- load the next page early: speculation rules where the browser has them, a prefetch hint otherwise ---------- */
var save=navigator.connection&&(navigator.connection.saveData||/2g/.test(navigator.connection.effectiveType||''));
if(!save){var nx=$('a[rel=next]');
  if(window.HTMLScriptElement&&HTMLScriptElement.supports&&HTMLScriptElement.supports('speculationrules')){var sr=el('script');sr.type='speculationrules';
    sr.textContent=JSON.stringify({prefetch:[{source:'document',where:{selector_matches:'a[rel=next], a[rel=prev]'},eagerness:'eager'},{source:'document',where:{and:[{href_matches:'/*'},{not:{selector_matches:'[target=_blank]'}}]},eagerness:'moderate'}]});
    d.head.appendChild(sr)}
  else if(nx){var pl=el('link');pl.rel='prefetch';pl.href=nx.href;d.head.appendChild(pl)}}
})();
