/* bimdocs site script: search, theme, menu, glossary tips, shortcuts, progress, chapter export, content protection */
(function(){
var d=document,H=d.documentElement,ROOT=H.dataset.root||'';
/* on hosts without folder index pages (the private preview) point links at index.html */
var IX=/claudeusercontent|claude\.ai|^file:/.test(location.href);function U(u){return IX?u.replace(/\/(#|$)/,'/index.html$1'):u}window.bdU=U;
function $(s,e){return (e||d).querySelector(s)}function $$(s,e){return [].slice.call((e||d).querySelectorAll(s))}
function toast(m){var t=$('#toast');if(!t)return;t.textContent=m;t.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(function(){t.classList.remove('on')},2200)}
window.bdToast=toast;

/* ---------- copy protection: copying text is turned off (no screenshot cover, no blur) ---------- */
var EXPORT=d.body.classList.contains('export');
function editable(t){return t&&(t.closest&&t.closest('input,textarea,select,[contenteditable]:not([contenteditable=false])'))}
['copy','cut','dragstart','selectstart','contextmenu'].forEach(function(ev){
  d.addEventListener(ev,function(e){if(editable(e.target))return;e.preventDefault();if(ev==='copy'||ev==='cut'){try{e.clipboardData&&e.clipboardData.setData('text/plain','')}catch(x){}toast('Copying is turned off on bimdocs.')}},true)});
$$('img,svg').forEach(function(i){i.setAttribute('draggable','false')});
d.addEventListener('keydown',function(e){
  var k=(e.key||'').toLowerCase(),mod=e.ctrlKey||e.metaKey;
  if(mod&&!editable(e.target)&&/^[acsux]$/.test(k)){e.preventDefault();return}
  if(mod&&k==='p'&&!EXPORT){e.preventDefault();var x=$('[data-export]');if(x)location.href=x.href;else toast($('.wb')?'Calculators have no PDF. Use Share link or Copy for Revit or an RFI to keep a result.':'This page has no PDF. Cards, series and chapters each have a PDF button.');return}
  if(k==='f12'||(mod&&e.shiftKey&&/^[ijc]$/.test(k))||(mod&&k==='u')){e.preventDefault()}
},true);


if(IX){$$('a[href]').forEach(function(a){var h=a.getAttribute('href');if(h&&!/^(https?:|#|mailto:|javascript:)/.test(h))a.setAttribute('href',U(h===''?'./':h))})}
/* ---------- theme ---------- */
function paintTheme(){var dk=H.dataset.theme==='dark';$$('[data-themebtn]').forEach(function(b){b.setAttribute('aria-label',dk?'Switch to light mode':'Switch to dark mode');b.setAttribute('aria-pressed',dk?'true':'false')});
  var m=$('meta[name=theme-color]');m&&m.setAttribute('content',dk?'#140a05':'#ffffff')}
function setTheme(t,keep){H.classList.add('th-go');H.dataset.theme=t;if(keep)try{localStorage.setItem('bd-theme',t)}catch(e){}paintTheme();clearTimeout(setTheme.t);setTheme.t=setTimeout(function(){H.classList.remove('th-go')},450);if(window.bdThemeChanged)window.bdThemeChanged(t)}
window.bdSetTheme=setTheme;
d.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-themebtn]');if(!b)return;var t=H.dataset.theme==='dark'?'light':'dark';setTheme(t,true);toast(t==='dark'?'Dark mode. Your choice is kept on this device.':'Light mode. Your choice is kept on this device.')});
/* with no saved choice, follow the phone or computer when it switches */
try{matchMedia('(prefers-color-scheme: dark)').addEventListener('change',function(q){var s=null;try{s=localStorage.getItem('bd-theme')}catch(e){}if(!s)setTheme(q.matches?'dark':'light',false)})}catch(e){}
paintTheme();
/* ---------- mobile menu ---------- */
$$('[data-menu]').forEach(function(b){b.addEventListener('click',function(){d.body.classList.toggle('menu-open')})});

/* ---------- search ---------- */
var IDX=null,sm=$('#smodal'),sq=$('#sq'),sr=$('#sres'),sel=0,hits=[];
function loadIdx(cb){if(IDX)return cb();fetch(ROOT+'assets/search-index.json').then(function(r){return r.json()}).then(function(j){IDX=j;cb()}).catch(function(){IDX=[];cb()})}
var FD='',FY='';
function lst(k){try{return JSON.parse(localStorage.getItem(k)||'[]')}catch(e){return []}}
function rows(L){return L.map(function(e){return '<a href="'+U(ROOT+e.u)+'"><span class="k">'+(e.k||'')+'</span><b>'+String(e.t).replace(/</g,'&lt;')+'</b></a>'}).join('')}
var FDN={architecture:'Architecture',structure:'Structure',mep:'MEP',bim:'BIM',fm:'FM',construction:'Construction'},FYN={card:'cards',series:'series',chapter:'chapters',term:'terms',tool:'calculators'};
function pass(e){if(!e)return false;if(FY&&e.y!==FY)return false;if(FD&&e.d!==FD&&!(FY==='term'&&e.y==='term'))return false;return true}
function byU(u){if(!IDX)return null;if(!byU.m){byU.m={};IDX.forEach(function(e){byU.m[e.u]=e})}return byU.m[u]||null}
function fname(){var a=[];if(FD)a.push(FDN[FD]||FD);if(FY)a.push(FYN[FY]||FY);return a.join(' ')}
function idle(){if((FD||FY)&&!IDX){loadIdx(idle);return}
  var f=function(L){return (FD||FY)?L.filter(function(x){return pass(byU(x.u))}):L},S=f(lst('bd-saved')).slice(0,5),R=f(lst('bd-recent')).slice(0,6),h='';
  if(S.length)h+='<h6>Saved</h6>'+rows(S);if(R.length)h+='<h6>Recently viewed</h6>'+rows(R);
  if(!h&&(FD||FY)){var A=IDX.filter(pass),T=A.slice(0,8);h='<p class="hint fl">Nothing you saved or viewed recently is in '+fname()+'. Here are the first of '+A.length+'. Type to narrow them down.</p>'+(T.length?'<h6>'+fname().replace(/^./,function(c){return c.toUpperCase()})+'</h6>'+rows(T):'')}
  else if(h&&(FD||FY))h='<p class="hint fl">Showing only '+fname()+'.</p>'+h;
  sr.innerHTML=h||'<p class="hint">Type to search cards, chapters, glossary terms and formulas. Type a number, like 3.4, F3.1, ch 3 or 19650-2 5.3, to go straight to that card, chapter, section or ISO 19650 clause.</p>'}
function openS(){if(!sm)return;sm.classList.add('on');sq.value='';idle();setTimeout(function(){sq.focus()},30);loadIdx(function(){})}
$$('.sf button').forEach(function(b){b.addEventListener('click',function(){var g=b.parentNode;$$('button',g).forEach(function(x){x.classList.toggle('on',x===b)});if(g.dataset.fg==='d')FD=b.dataset.f;else FY=b.dataset.f;var v=sq.value;if(v.trim())loadIdx(function(){run(v)});else idle();sq.focus()})});
function closeS(){sm&&sm.classList.remove('on')}
function norm(s){return (s||'').toLowerCase()}
/* jump box: a card, chapter, series or section number goes straight there */
function canon(x){return String(x).toLowerCase().replace(/\s+/g,'').replace(/(^|[.\-])0+(\d)/g,'$1$2')}
/* ISO 19650 clause numbers: "19650-2 5.3", "ISO 19650-2:2018 5.3.2" or "19650 2 clause 5.6" go straight to the section that teaches that step.
   Part 2, clause 5: the eight stages of the delivery phase. A sub-clause not listed falls back to its parent clause. */
var ISO2={'5':['BIM 8.1','Delivery phase activities'],
'5.1':['BIM 7.1','Assessment and need'],'5.1.1':['BIM 8.3','Appoint people to the information management function'],'5.1.2':['BIM 7.1',"Establish the project's information requirements"],'5.1.3':['BIM 7.1','Establish the information delivery milestones'],'5.1.4':['BIM 10.2',"Establish the project's information standard"],'5.1.5':['BIM 10.2','Establish production methods and procedures'],'5.1.6':['BIM 9.3','Establish reference information and shared resources'],'5.1.7':['BIM 10.1',"Establish the project's common data environment"],'5.1.8':['BIM 12.1',"Establish the project's information protocol"],
'5.2':['BIM 7.3','Invitation to tender'],'5.2.1':['BIM 7.3',"Establish the appointing party's exchange information requirements"],'5.2.2':['BIM 9.3','Assemble reference information and shared resources'],'5.2.3':['BIM 7.3','Tender response requirements and evaluation criteria'],'5.2.4':['BIM 7.3','Compile the invitation to tender'],
'5.3':['BIM 8.1','Tender response'],'5.3.1':['BIM 8.3','Nominate people to the information management function'],'5.3.2':['BIM 8.1','Pre-appointment BIM execution plan'],'5.3.3':['BIM 8.1',"Assess each task team's capability and capacity"],'5.3.4':['BIM 8.1',"The delivery team's capability and capacity"],'5.3.5':['BIM 9.1','Proposed mobilization plan'],'5.3.6':['BIM 13.1',"The delivery team's risk register"],'5.3.7':['BIM 8.1','Compile the tender response'],
'5.4':['BIM 8.2','Appointment'],'5.4.1':['BIM 8.1','Confirm the BIM execution plan'],'5.4.2':['BIM 8.2','Detailed responsibility matrix'],'5.4.3':['BIM 7.3',"Lead appointed party's exchange information requirements"],'5.4.4':['BIM 8.2','Task information delivery plans (TIDP)'],'5.4.5':['BIM 8.2','Master information delivery plan (MIDP)'],'5.4.6':['BIM 12.1',"Lead appointed party's appointment documents"],'5.4.7':['BIM 12.1',"Appointed party's appointment documents"],
'5.5':['BIM 9.1','Mobilization'],'5.5.1':['BIM 9.1','Mobilize resources'],'5.5.2':['BIM 9.1','Mobilize information technology'],'5.5.3':['BIM 9.1','Test production methods and procedures'],
'5.6':['BIM 10.1','Collaborative production of information'],'5.6.1':['BIM 10.1','Check reference information and shared resources'],'5.6.2':['BIM 10.1','Generate information'],'5.6.3':['BIM 10.1','Quality assurance check'],'5.6.4':['BIM 10.1','Review information and approve for sharing'],'5.6.5':['BIM 10.1','Information model review'],
'5.7':['BIM 10.1','Information model delivery'],'5.7.1':['BIM 10.1','Submit for lead appointed party authorization'],'5.7.2':['BIM 10.1','Review and authorize the information model'],'5.7.3':['BIM 10.1','Submit for appointing party acceptance'],'5.7.4':['BIM 10.1','Review and accept the information model'],
'5.8':['BIM 11.2','Project close-out'],'5.8.1':['BIM 11.2','Archive the project information model'],'5.8.2':['BIM 11.3','Compile lessons learned']};
var ISOP={'1':'Part 1: concepts and principles','2':'Part 2: the delivery phase of assets','3':'Part 3: the operational phase of assets','4':'Part 4: information exchange','5':'Part 5: security-minded information management','6':'Part 6: health and safety information'};
function isoJump(q){var m=String(q).toLowerCase().replace(/bs\s*en|iso|clause|cl\.|§|,/g,' ').trim().match(/^19650\s*[-\s]?\s*([1-6])(?:\s*:\s*\d{4})?(?:\s+(\d+(?:\.\d+){0,2}))?$/);if(!m)return null;
  var byK=function(k){for(var i=0;i<IDX.length;i++)if(IDX[i].k===k)return IDX[i];return null},part=m[1],cl=m[2],out=[];
  if(part==='2'&&cl){var c=cl;while(c&&!ISO2[c])c=c.indexOf('.')>0?c.replace(/\.\d+$/,''):'';
    if(c){var r=ISO2[c],e=byK(r[0]);if(e)out.push({k:'ISO 19650-2 clause '+c,t:r[1],u:e.u,s:(c!==cl?'Nearest listed clause to '+cl+'. ':'')+'Taught in '+e.k+', '+e.t})}}
  var PS={'3':'BIM ch 11','5':'BIM 10.3'};if(PS[part]&&!out.length){var e2=byK(PS[part]);if(e2)out.push({k:'ISO 19650-'+part,t:ISOP[part],u:e2.u,s:'Taught in '+e2.k.replace('BIM ch','BIM chapter')+', '+e2.t})}
  var g=null;for(var i=0;i<IDX.length;i++)if(IDX[i].u==='glossary/#iso-19650-series'){g=IDX[i];break}if(g)out.push({k:'ISO 19650-'+part,t:ISOP[part],u:g.u,s:'All six parts of the series, in the glossary'});
  return out}
function jumps(q){var iso=isoJump(q);if(iso)return iso;var m=q.match(/^(card|cards|chapter|chap|ch|series|sheet|section|sec|clause|bim)?\s*#?\s*([a-z]{0,2}\d+(?:[.\-]\d+)*)$/i);if(!m)return [];
  var kind=(m[1]||'').toLowerCase(),code=canon(m[2]),out=[];
  $$('.art section[id] > h2 .no').forEach(function(n){if(canon(n.textContent)===code&&!/^(card|series|sheet|ch|chap|chapter)$/.test(kind)){var h=n.parentNode;out.push({k:'On this page',t:h.textContent.replace(n.textContent,'').trim(),u:'#'+h.parentNode.id,s:'Jump to section '+n.textContent.trim(),here:1})}});
  IDX.forEach(function(e){var k=String(e.k||''),m2=k.match(/^(card|series|sheet|bim ch|bim)\s+(.+)$/i);if(!m2)return;var ek=m2[1].toLowerCase();
    if(canon(m2[2])!==code)return;
    if(kind&&!((/^cards?$/.test(kind)&&ek==='card')||(/^(chapter|chap|ch)$/.test(kind)&&ek==='bim ch')||(/^(series|sheet)$/.test(kind)&&(ek==='series'||ek==='sheet'))||(/^(section|sec|clause|bim)$/.test(kind)&&(ek==='bim'||ek==='bim ch'))))return;
    out.push(e)});
  return out.slice(0,8)}
function run(q){q=norm(q).trim();if(!q){idle();return}var J=jumps(q),ws=q.split(/\s+/);hits=[];
  for(var i=0;i<IDX.length;i++){var e=IDX[i],tt=norm(e.t),bb=norm(e.b),sc=0,ok=true;if(!pass(e))continue;
    for(var j=0;j<ws.length;j++){var w=ws[j];if(tt.indexOf(w)>=0)sc+=tt.indexOf(w)===0?6:4;else if(bb.indexOf(w)>=0)sc+=1;else{ok=false;break}}
    if(ok){if(tt===q)sc+=10;hits.push([sc,e])}}
  hits.sort(function(a,b){return b[0]-a[0]});hits=hits.slice(0,40).map(function(h){return h[1]}).filter(function(e){return J.indexOf(e)<0});var jh=J.map(function(e,i){return '<a href="'+(e.here?e.u:U(ROOT+e.u))+'" class="jump'+(i?'':' sel')+'"><span class="k">'+(e.here?'On this page':'Go to')+'</span><b>'+String(e.t).replace(/</g,'&lt;')+'</b><small>'+String(e.here?e.s:e.k+' · '+(e.s||'')).replace(/</g,'&lt;')+'</small></a>'}).join('');sel=0;
  sr.innerHTML=(J.length||hits.length)?jh+hits.map(function(e,i){return '<a href="'+U(ROOT+e.u)+'" class="'+(i||J.length?'':'sel')+'"><span class="k">'+e.k+'</span><b>'+e.t.replace(/</g,'&lt;')+'</b><small>'+(e.s||'').replace(/</g,'&lt;')+'</small></a>'}).join(''):'<p class="hint">'+((FD||FY)?'Nothing found in '+fname()+'. Try fewer words, or pick All and Any type.':'Nothing found. Try fewer or simpler words.')+'</p>'}
if(sq){sq.addEventListener('input',function(){var v=sq.value;loadIdx(function(){run(v)})});
  sq.addEventListener('keydown',function(e){var as=$$('a',sr);if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();if(!as.length)return;as[sel].classList.remove('sel');sel=(sel+(e.key==='ArrowDown'?1:-1)+as.length)%as.length;as[sel].classList.add('sel');as[sel].scrollIntoView({block:'nearest'})}else if(e.key==='Enter'&&as[sel]){var h=as[sel].getAttribute('href');if(h.charAt(0)==='#'){closeS();location.hash=h}else location.href=as[sel].href}})}
  if(sr)sr.addEventListener('click',function(e){var a=e.target.closest('a');if(a&&a.getAttribute('href').charAt(0)==='#')closeS()})
$$('[data-search]').forEach(function(b){b.addEventListener('click',openS)});
$$('.modal').forEach(function(m){m.addEventListener('click',function(e){if(e.target===m)m.classList.remove('on')})});

/* ---------- glossary tips ---------- */
var tip=d.createElement('div');tip.className='tip';tip.setAttribute('role','tooltip');d.body.appendChild(tip);var tipFor=null;
function showTip(a){tipFor=a;tip.innerHTML='<b>'+a.dataset.t+'</b><span>'+a.dataset.d+'</span>'+(a.dataset.u?'<a href="'+U(ROOT+a.dataset.u)+'">Open in the glossary</a>':'');tip.classList.add('on');
  var r=a.getBoundingClientRect(),w=Math.min(320,innerWidth-24);tip.style.width=w+'px';var x=Math.max(12,Math.min(innerWidth-w-12,r.left+r.width/2-w/2));tip.style.left=x+'px';
  var th=tip.offsetHeight,y=r.top-th-10;if(y<70)y=r.bottom+10;tip.style.top=y+'px'}
function hideTip(){tip.classList.remove('on');tipFor=null}
d.addEventListener('mouseover',function(e){var a=e.target.closest&&e.target.closest('abbr.g');if(a)showTip(a);else if(tipFor&&!(e.target.closest&&e.target.closest('.tip')))hideTip()});
d.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('abbr.g');if(a){e.preventDefault();tipFor===a?hideTip():showTip(a)}else if(!(e.target.closest&&e.target.closest('.tip')))hideTip()});
d.addEventListener('focusin',function(e){if(e.target.matches&&e.target.matches('abbr.g'))showTip(e.target)});
addEventListener('scroll',hideTip,{passive:true});

/* ---------- learned progress ---------- */
function learned(){try{return JSON.parse(localStorage.getItem('bd-learned')||'{}')}catch(e){return {}}}
function setLearned(id,v){var L=learned();if(v)L[id]=Date.now();else delete L[id];try{localStorage.setItem('bd-learned',JSON.stringify(L))}catch(e){}paintLearned()}
window.bdLearned=learned;
function readMap(){try{return JSON.parse(localStorage.getItem('bd-read')||'{}')}catch(e){return {}}}
function markRead(ids){var R=readMap(),ch=0;ids.forEach(function(i){if(i&&!R[i]){R[i]=Date.now();ch=1}});if(ch){try{localStorage.setItem('bd-read',JSON.stringify(R))}catch(e){}}return ch}
window.bdRead=readMap;window.bdMarkRead=markRead;
function paintLearned(){var L=learned(),RD=readMap();$$('[data-card]').forEach(function(el){el.classList.toggle('done',!!L[el.dataset.card]);el.classList.toggle('rd',!!(RD[el.dataset.card]||L[el.dataset.card]))});
  $$('[data-mark]').forEach(function(b){var on=!!L[b.dataset.mark];b.classList.toggle('on',on);b.textContent=on?'Learned':'Mark as learned'});
  $$('[data-prog]').forEach(function(p){var ids=p.dataset.prog.split(','),n=0;ids.forEach(function(i){if(L[i])n++});p.querySelector('b').textContent=n;var bar=p.querySelector('i');if(bar)bar.style.width=(ids.length?100*n/ids.length:0)+'%'})}
d.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-mark]');if(b){var on=!learned()[b.dataset.mark];setLearned(b.dataset.mark,on);toast(on?'Marked as learned.':'Unmarked.')}});
paintLearned();window.bdPaint=paintLearned;

/* ---------- share link ---------- */
function copyLink(){var u=location.href.split('#')[0];if(navigator.share&&matchMedia('(pointer:coarse)').matches){navigator.share({title:d.title,url:u}).catch(function(){});return}
  try{navigator.clipboard.writeText(u).then(function(){toast('Link copied.')})}catch(e){toast(u)}}
$$('[data-share]').forEach(function(b){b.addEventListener('click',copyLink)});

/* ---------- quiz and recall (works on injected content too) ---------- */
d.addEventListener('click',function(e){var o=e.target.closest&&e.target.closest('.quiz [data-o]');if(o){var q=o.closest('.q');if(q.classList.contains('answered'))return;q.classList.add('answered');
  $$('[data-o]',q).forEach(function(b){if(b.dataset.o===q.dataset.k)b.classList.add('right')});if(o.dataset.o!==q.dataset.k)o.classList.add('wrong')}
  var rc=e.target.closest&&e.target.closest('.recall button');if(rc){rc.parentNode.classList.toggle('open')}});

/* ---------- keyboard shortcuts ---------- */
var km=$('#kmodal'),gk=0;
d.addEventListener('keydown',function(e){
  if(e.key==='Escape'){$$('.modal.on').forEach(function(m){m.classList.remove('on')});hideTip();return}
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();openS();return}
  if(editable(e.target)||e.ctrlKey||e.metaKey||e.altKey)return;
  var k=e.key;
  if(gk&&Date.now()-gk<900){gk=0;if(k==='h')location.href=U(ROOT||'./');if(k==='b')location.href=U(ROOT+'learn/');return}
  if(k==='/'){e.preventDefault();openS()}else if(k==='?'){km&&km.classList.add('on')}else if(k==='t'){var b=$('[data-themebtn]');if(b)b.click();else{var t=H.dataset.theme==='dark'?'light':'dark';setTheme(t,true);toast(t==='dark'?'Dark mode.':'Light mode.')}}
  else if(k==='g'){gk=Date.now()}else if(k==='c'){copyLink()}else if(k==='m'){var m=$('[data-mark]');m&&m.click()}
  else if(k==='e'){var x=$('[data-export]');x&&(location.href=x.href)}
  else if(k==='ArrowLeft'){var p=$('a[rel=prev]');p&&(location.href=p.href)}else if(k==='ArrowRight'){var n=$('a[rel=next]');n&&(location.href=n.href)}
});

/* ---------- export page: Save as PDF builds an image-only PDF in the browser.
   The PDF tools (pdf.js and two vendor files) load only when a PDF is asked for, never on page load. ---------- */
if(EXPORT){var go=$('[data-print]'),pmsg=$('[data-pdfmsg]');
  var one=/^#card-/.test(location.hash)&&d.getElementById(location.hash.slice(1));
  if(one){d.body.classList.add('one-card');one.classList.add('only');var t=$('h1',one);if(t)d.title=t.textContent+' (PDF) · bimdocs';var xf=$('.xfoot');if(xf&&t)xf.textContent='bimdocs.in · '+t.textContent}
  var pdfLoad=null;
  function pdfTools(){if(pdfLoad)return pdfLoad;
    var me=$('script[src*="assets/js/site.js"]'),v=(me&&(me.getAttribute('src').match(/[?&]v=([^&]+)/)||[])[1])||'';
    pdfLoad=Promise.all(['assets/vendor/html2canvas.min.js','assets/vendor/jspdf.umd.min.js','assets/js/pdf.js'].map(function(f){return new Promise(function(ok,no){
      var s=d.createElement('script');s.src=ROOT+f+(v?'?v='+v:'');s.async=false;s.onload=ok;s.onerror=function(){no(new Error('load'))};d.head.appendChild(s)})}));
    pdfLoad.catch(function(){pdfLoad=null});return pdfLoad}
  function makePdf(){if(!go||go.getAttribute('aria-busy')==='true')return;go.setAttribute('aria-busy','true');go.disabled=true;go.textContent='Loading the PDF tools…';
    if(pmsg)pmsg.classList.remove('err');
    pdfTools().then(function(){return window.bdPdf.make({button:go,msg:pmsg,one:one||null})})
      .catch(function(e){if(pmsg){pmsg.classList.add('err');pmsg.textContent=e&&e.message==='load'?'The PDF tools did not load. Check the connection, then press Save as PDF again.':'The PDF could not be made. Reload the page, then press Save as PDF again.'}})
      .then(function(){go.removeAttribute('aria-busy');go.disabled=false;go.textContent='Save as PDF'})}
  go&&go.addEventListener('click',makePdf);
  if(one||location.hash==='#print')setTimeout(makePdf,300)}

/* ---------- card of the day ---------- */
var cd=$('#cotd');if(cd){fetch(ROOT+'assets/cotd.json').then(function(r){return r.json()}).then(function(L){var day=Math.floor((Date.now()+19800000)/864e5),c=L[day%L.length];
  cd.innerHTML='<div class="fig">'+c.s+'</div><div class="txt"><span class="eyebrow">'+c.k+'</span><h3>'+c.t+'</h3><p>'+c.p+'</p><div><a class="btn" href="'+ROOT+c.u+'">Read the card</a></div></div>'}).catch(function(){})}

/* ---------- saved cards and recently viewed, kept on this device ---------- */
(function(){
  function get(k){try{return JSON.parse(localStorage.getItem(k)||'[]')}catch(e){return []}}
  function put(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
  var path=location.pathname,rel=path;try{var base=new URL(ROOT||'./',location.href).pathname;if(path.indexOf(base)===0)rel=path.slice(base.length)}catch(e){}
  var art=$('article.art'),h1=$('main h1');
  if(art&&h1&&!EXPORT){var eb=$('.eyebrow',art);var R=get('bd-recent').filter(function(x){return x.u!==rel});R.unshift({u:rel,t:h1.textContent.trim(),k:eb?eb.textContent.split('·').pop().trim():'',at:Date.now()});put('bd-recent',R.slice(0,30))}
  function paint(){var S=get('bd-saved');$$('[data-save]').forEach(function(b){var on=S.some(function(x){return x.id===b.dataset.save});b.classList.toggle('on',on);b.textContent=on?'Saved':'Save'})}
  d.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-save]');if(!b)return;var S=get('bd-saved'),id=b.dataset.save,i=-1;S.forEach(function(x,j){if(x.id===id)i=j});
    if(i>=0){S.splice(i,1);toast('Removed from saved.')}else{var eb=$('.eyebrow');S.unshift({id:id,u:rel,t:b.dataset.t||document.title,k:eb?eb.textContent.split('·').pop().trim():'',at:Date.now()});toast('Saved on this device. Find it in My learning.')}
    put('bd-saved',S.slice(0,200));paint()});
  /* spaced review: a card you mark as learned comes back after 1, 3, 7 and 21 days */
  var STEP=[1,3,7,21],DAY=864e5;
  function revs(){try{return JSON.parse(localStorage.getItem('bd-rev')||'{}')}catch(e){return {}}}
  function putRev(R){try{localStorage.setItem('bd-rev',JSON.stringify(R))}catch(e){}}
  d.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-mark]');if(!b||!h1)return;var id=b.dataset.mark;
    setTimeout(function(){var on=!!(window.bdLearned&&window.bdLearned()[id]),R=revs();
      if(on){var eb=$('.eyebrow');R[id]={t:h1.textContent.trim(),u:rel,k:eb?eb.textContent.split('·').pop().trim():'',s:0,at:Date.now()}}else delete R[id];putRev(R)},0)});
  paint();
  /* the My learning page */
  var ms=$('#me-saved');if(!ms)return;
  /* review today */
  var mr=$('#me-rev');
  function drawRev(){if(!mr)return;var R=revs(),now=Date.now(),due=[],soon=0;
    Object.keys(R).forEach(function(id){var x=R[id];if(x.s>=STEP.length)return;if(x.at+STEP[x.s]*DAY<=now)due.push([id,x]);else soon++});
    due.sort(function(a,b){return a[1].at-b[1].at});
    mr.innerHTML=due.length?due.map(function(p){var x=p[1];return '<div class="rv"><a href="'+U(ROOT+x.u)+'"><b>'+String(x.t).replace(/</g,'&lt;')+'</b><small>'+(x.k?x.k+' · ':'')+'review '+(x.s+1)+' of '+STEP.length+'</small></a><button class="btn ghost sm" type="button" data-rev="'+p[0]+'">Still clear</button></div>'}).join('')
      :'<p class="mut">Nothing to review today.'+(soon?' '+soon+' card'+(soon>1?'s':'')+' will come back on '+(soon>1?'their':'its')+' day.':' Mark a card as learned and it comes back after 1, 3, 7 and 21 days.')+'</p>'}
  drawRev();
  d.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-rev]');if(!b)return;var R=revs(),x=R[b.dataset.rev];if(!x)return;x.s++;x.at=Date.now();putRev(R);
    toast(x.s>=STEP.length?'Done: this card has had all four reviews.':'Next review in '+STEP[x.s]+' days.');drawRev()});

  function when(t){var m=Math.round((Date.now()-t)/6e4);return m<60?(m<1?'just now':m+' min ago'):m<1440?Math.round(m/60)+' h ago':Math.round(m/1440)+' d ago'}
  function list(el,L){if(!L.length)return;el.innerHTML=L.map(function(x){return '<a href="'+U(ROOT+x.u)+'"><b>'+String(x.t).replace(/</g,'&lt;')+'</b><small>'+(x.k?x.k+' · ':'')+when(x.at)+'</small></a>'}).join('')}
  list(ms,get('bd-saved'));list($('#me-recent'),get('bd-recent'));
  fetch(U(ROOT+'assets/stats.json')).then(function(r){return r.json()}).then(function(st){var L={};try{L=JSON.parse(localStorage.getItem('bd-learned')||'{}')}catch(e){}
    $('#me-prog').innerHTML=Object.keys(st.tracks).map(function(k){var n=Object.keys(L).filter(function(id){return id.indexOf(k+':')===0}).length,t=st.tracks[k],p=t?Math.round(n/t*100):0;
      return '<div class="row"><span>'+st.track_names[k]+'</span><span class="bar"><i style="width:'+p+'%"></i></span><span>'+n+' of '+t+'</span></div>'}).join('')}).catch(function(){});
  var c=$('[data-me-clear]');c&&c.addEventListener('click',function(){if(!confirm('Clear saved cards, recently viewed, progress and reviews on this device?'))return;['bd-saved','bd-recent','bd-learned','bd-rev','bd-read'].forEach(function(k){try{localStorage.setItem(k,k==='bd-learned'||k==='bd-rev'||k==='bd-read'?'{}':'[]')}catch(e){}});location.reload()});
})();


/* ---------- section stepping: J, K or the arrow keys move from section to section (no blur) ---------- */
(function(){
  if(EXPORT||H.classList.contains('nospot')||matchMedia('(hover: none), (pointer: coarse), (max-width: 760px)').matches)return;
  var touch=false,groups=[],cur=-1,gid=0;
  var HEAD=/^(H1|H2|H3|NAV)$/,SKIP='.eyebrow,.meta,.crumbs,.actions,.pnav,.related,.pk,nav,script,style';
  /* a unit is everything under one heading: a section's content (its heading stays sharp), the opening block of a page, or one tile on a series page */
  function add(els,owner){els=els.filter(function(e){return e&&e.nodeType===1&&!HEAD.test(e.tagName)&&!(e.matches&&e.matches(SKIP))});if(!els.length)return;
    var g=gid++;groups[g]={els:els,owner:owner||els[0]};(owner||els[0]).setAttribute('data-g',g);els.forEach(function(e){e.classList.add('spb');e.setAttribute('data-g',g)})}
  function scan(root){
    var secs=$$('section',root).filter(function(s){var up=s.parentElement&&s.parentElement.closest('section');return !(up&&root.contains(up))&&!s.hasAttribute('data-g')});
    if(secs.length){
      var first=secs[0],intro=[],n=first.parentElement.firstElementChild;
      if(!first.parentElement.hasAttribute('data-gi')){first.parentElement.setAttribute('data-gi','1');for(;n&&n!==first;n=n.nextElementSibling)if(!n.querySelector('.tile'))intro.push(n);add(intro)}
      secs.forEach(function(s){add([].slice.call(s.children),s)});
    }
    $$('.tile',root).forEach(function(t){if(!t.hasAttribute('data-g')&&!t.closest('.spb'))add([t])});
    var ph=$('.page-h',root);if(ph&&!ph.hasAttribute('data-gi')&&!ph.classList.contains('spb')){ph.setAttribute('data-gi','1');add($$(':scope > p',ph))}
  }
  function lit(g){if(g===cur)return;if(cur>=0&&groups[cur])groups[cur].els.forEach(function(e){e.classList.remove('lit')});cur=g;if(g>=0&&groups[g])groups[g].els.forEach(function(e){e.classList.add('lit')})}
  function roots(){return $$('article.art,main[data-spot],#pbody')}
  function live(){return groups.map(function(g,i){return i}).filter(function(i){var o=groups[i].owner;return o.isConnected&&!o.closest('[hidden]')})}
  var r=roots();if(!r.length)return;r.forEach(scan);
  var pb=$('#pbody');if(pb&&window.MutationObserver)new MutationObserver(function(){scan(pb);cur=-1}).observe(pb,{childList:true,subtree:true});
  function gOf(t){var e=t&&t.closest&&t.closest('[data-g]');return e?+e.getAttribute('data-g'):-1}
  d.addEventListener('pointermove',function(e){if(e.pointerType==='touch')return;var g=gOf(e.target);if(g>=0)lit(g)},{passive:true});
  d.addEventListener('focusin',function(e){var g=gOf(e.target);if(g>=0)lit(g)});
  /* on a phone, the section crossing the middle of the screen is sharp as you scroll */
  function span(g){var els=groups[g].els,a=els[0].getBoundingClientRect(),b=els[els.length-1].getBoundingClientRect(),o=groups[g].owner.getBoundingClientRect();return {top:Math.min(a.top,o.top),bottom:Math.max(b.bottom,o.bottom)}}
  function mid(){var y=innerHeight/2,best=-1,bd=1e9;live().forEach(function(g){var s=span(g);if(s.bottom<0||s.top>innerHeight)return;var dd=s.top<=y&&s.bottom>=y?0:Math.min(Math.abs(s.top-y),Math.abs(s.bottom-y));if(dd<bd){bd=dd;best=g}});lit(best)}
  if(touch){var t=0;var on=function(){if(!t)t=requestAnimationFrame(function(){t=0;mid()})};addEventListener('scroll',on,{passive:true});d.addEventListener('scroll',on,{passive:true,capture:true});setTimeout(mid,300)}
  /* keyboard: J or arrow down, K or arrow up, step from section to section */
  d.addEventListener('keydown',function(e){
    if(editable(e.target)||e.ctrlKey||e.metaKey||e.altKey)return;
    var k=e.key;if(!/^(ArrowDown|ArrowUp|j|k)$/.test(k))return;
    if(d.body.classList.contains('board')&&!(e.target.closest&&e.target.closest('#page')))return;
    var L=live();if(!L.length)return;
    var i=L.indexOf(cur),n=k==='ArrowDown'||k==='j'?i+1:i-1;if(i<0)n=0;n=Math.max(0,Math.min(L.length-1,n));
    e.preventDefault();lit(L[n]);groups[L[n]].owner.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
  });
})();

/* ---------- offline ---------- */
if('serviceWorker' in navigator&&location.protocol==='https:'&&!/claudeusercontent|claude\.ai/.test(location.host)){navigator.serviceWorker.register(ROOT+'sw.js').catch(function(){})}

/* ---------- read marks: a card counts as read once its page is opened; a BIM book section once you reach its end ---------- */
(function(){if(EXPORT)return;var a=$('article.art[data-card]');if(a&&markRead([a.dataset.card]))paintLearned();
  var secs=$$('section[data-card]');if(!secs.length||!a&&!/\/bim\//.test(location.pathname))return;
  var tk=0;function chk(){tk=0;var h=innerHeight,got=[];secs.forEach(function(x){var r=x.getBoundingClientRect();if(r.bottom<h&&r.bottom>-2*h)got.push(x.dataset.card)});if(got.length&&markRead(got))paintLearned()}
  addEventListener('scroll',function(){if(!tk)tk=setTimeout(chk,400)},{passive:true});chk()})();
/* ---------- home: read so far on each board ---------- */
(function(){var els=$$('[data-read]');if(!els.length)return;fetch(U(ROOT+'assets/boardids.json')).then(function(r){return r.json()}).then(function(B){var R=readMap(),L=learned();
  els.forEach(function(el){var ids=B[el.dataset.read]||[],n=0,l=0;ids.forEach(function(i){if(R[i]||L[i])n++;if(L[i])l++});
    el.innerHTML=n?'<b>'+n+'</b> of '+ids.length+' cards read'+(l?' · '+l+' learned':''):'Not started yet · '+ids.length+' cards'})}).catch(function(){})})();

/* ---------- explain simpler: simple terms only, or the full detail ---------- */
(function(){var bs=$$('[data-depth]:not(html)');if(!bs.length)return;function set(v,keep){H.dataset.depth=v;bs.forEach(function(b){b.setAttribute('aria-pressed',b.dataset.depth===v?'true':'false')});if(keep)try{localStorage.setItem('bd-depth',v)}catch(e){}}
  var v0='full';try{v0=localStorage.getItem('bd-depth')||'full'}catch(e){}set(v0);
  bs.forEach(function(b){b.addEventListener('click',function(){set(b.dataset.depth,1);toast(b.dataset.depth==='plain'?'Simple terms only. The technical sections are folded away.':'Full detail.')})})})();
/* ---------- series quiz score ---------- */
(function(){var Z=$('[data-squiz]');if(!Z)return;var out=$('.sq-score',Z),rb=$('[data-squiz-reset]',Z);
  function score(){var qs=$$('.q',Z),a=0,r=0;qs.forEach(function(q){if(q.classList.contains('answered')){a++;if($('.right.picked',q)||($('.right',q)&&!$('.wrong',q)))r++}});
    if(!a){out.textContent='';rb.hidden=true;return}out.textContent=a<qs.length?r+' of '+a+' right so far.':r+' of '+qs.length+' right. '+(r===qs.length?'All of it stuck.':r>=qs.length-1?'Nearly all of it stuck.':'Worth a second read of the cards linked under the answers you missed.');rb.hidden=a<qs.length}
  Z.addEventListener('click',function(e){if(e.target.closest('[data-o]'))setTimeout(score,0)});
  rb.addEventListener('click',function(){$$('.q',Z).forEach(function(q){q.classList.remove('answered');$$('[data-o]',q).forEach(function(b){b.classList.remove('right','wrong')})});score()})})();
})();
/* top bar: fade strip under the floating bar once the page scrolls, except over the dark home scene */
(function(){var H=document.documentElement,sc=document.getElementById('scene'),t=0;
  function chk(){t=0;var on=scrollY>4;if(on&&sc){var b=sc.getBoundingClientRect();if(b.top<70&&b.bottom>70)on=false}H.classList.toggle('tb-s',on)}
  addEventListener('scroll',function(){if(!t)t=requestAnimationFrame(chk)},{passive:true});chk()})();
