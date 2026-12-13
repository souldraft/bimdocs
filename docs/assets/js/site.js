/* bimdocs site script: search, theme, menu, glossary tips, shortcuts, progress, chapter export, content protection */
(function(){
var d=document,H=d.documentElement,ROOT=H.dataset.root||'';
/* on hosts without folder index pages (the private preview) point links at index.html */
var IX=/claudeusercontent|claude\.ai|^file:/.test(location.href);function U(u){return IX?u.replace(/\/(#|$)/,'/index.html$1'):u}window.bdU=U;
function $(s,e){return (e||d).querySelector(s)}function $$(s,e){return [].slice.call((e||d).querySelectorAll(s))}
function toast(m){var t=$('#toast');if(!t)return;t.textContent=m;t.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(function(){t.classList.remove('on')},2200)}
window.bdToast=toast;

/* ---------- protection: deterrence against copying and screenshots ---------- */
var EXPORT=d.body.classList.contains('export');
var sh=d.createElement('div');sh.id='shield';sh.textContent='bimdocs';d.body.appendChild(sh);
var shT;function shield(ms){H.classList.add('shielded');clearTimeout(shT);if(ms)shT=setTimeout(unshield,ms)}
function unshield(){H.classList.remove('shielded')}
function editable(t){return t&&(t.closest&&t.closest('input,textarea,[contenteditable]'))}
['copy','cut','dragstart','selectstart','contextmenu'].forEach(function(ev){
  d.addEventListener(ev,function(e){if(editable(e.target))return;e.preventDefault();if(ev==='copy'||ev==='cut'){try{e.clipboardData&&e.clipboardData.setData('text/plain','')}catch(x){}toast('Copying is turned off on bimdocs.')}},true)});
$$('img,svg').forEach(function(i){i.setAttribute('draggable','false')});
d.addEventListener('keydown',function(e){
  var k=(e.key||'').toLowerCase(),mod=e.ctrlKey||e.metaKey;
  if(k==='printscreen'||e.keyCode===44){shield(1500);try{navigator.clipboard.writeText('')}catch(x){}e.preventDefault();return}
  if(e.metaKey&&e.shiftKey&&/^[3456s]$/.test(k)){shield(2500);e.preventDefault();return}          /* macOS screenshot keys, Windows snip */
  if(e.metaKey&&e.shiftKey){shield(1200)}
  if(mod&&!editable(e.target)&&/^[acsux]$/.test(k)){e.preventDefault();return}
  if(mod&&k==='p'&&!EXPORT){e.preventDefault();var x=$('[data-export]');if(x)location.href=x.href;else toast('Open a chapter and use Export PDF to save it.');return}
  if(k==='f12'||(mod&&e.shiftKey&&/^[ijc]$/.test(k))||(mod&&k==='u')){e.preventDefault()}
},true);
d.addEventListener('keyup',function(e){if(e.key==='PrintScreen'||e.keyCode===44){shield(1500);try{navigator.clipboard.writeText('')}catch(x){}}},true);
if(!EXPORT){
  window.addEventListener('blur',function(){shield()});
  window.addEventListener('focus',unshield);
  d.addEventListener('visibilitychange',function(){if(d.hidden)shield();else unshield()});
  window.addEventListener('beforeprint',function(){shield()});window.addEventListener('afterprint',unshield);
}
sh.addEventListener('click',unshield);

if(IX){$$('a[href]').forEach(function(a){var h=a.getAttribute('href');if(h&&!/^(https?:|#|mailto:|javascript:)/.test(h))a.setAttribute('href',U(h===''?'./':h))})}
/* ---------- theme ---------- */
$$('[data-themebtn]').forEach(function(b){b.addEventListener('click',function(){var t=H.dataset.theme==='dark'?'light':'dark';H.dataset.theme=t;try{localStorage.setItem('bd-theme',t)}catch(e){}})});
/* ---------- mobile menu ---------- */
$$('[data-menu]').forEach(function(b){b.addEventListener('click',function(){d.body.classList.toggle('menu-open')})});

/* ---------- search ---------- */
var IDX=null,sm=$('#smodal'),sq=$('#sq'),sr=$('#sres'),sel=0,hits=[];
function loadIdx(cb){if(IDX)return cb();fetch(ROOT+'assets/search-index.json').then(function(r){return r.json()}).then(function(j){IDX=j;cb()}).catch(function(){IDX=[];cb()})}
function openS(){if(!sm)return;sm.classList.add('on');sq.value='';sr.innerHTML='<p class="hint">Type to search cards, chapters, glossary terms and formulas.</p>';setTimeout(function(){sq.focus()},30);loadIdx(function(){})}
function closeS(){sm&&sm.classList.remove('on')}
function norm(s){return (s||'').toLowerCase()}
function run(q){q=norm(q).trim();if(!q){sr.innerHTML='';return}var ws=q.split(/\s+/);hits=[];
  for(var i=0;i<IDX.length;i++){var e=IDX[i],tt=norm(e.t),bb=norm(e.b),sc=0,ok=true;
    for(var j=0;j<ws.length;j++){var w=ws[j];if(tt.indexOf(w)>=0)sc+=tt.indexOf(w)===0?6:4;else if(bb.indexOf(w)>=0)sc+=1;else{ok=false;break}}
    if(ok){if(tt===q)sc+=10;hits.push([sc,e])}}
  hits.sort(function(a,b){return b[0]-a[0]});hits=hits.slice(0,40).map(function(h){return h[1]});sel=0;
  sr.innerHTML=hits.length?hits.map(function(e,i){return '<a href="'+U(ROOT+e.u)+'" class="'+(i?'':'sel')+'"><span class="k">'+e.k+'</span><b>'+e.t.replace(/</g,'&lt;')+'</b><small>'+(e.s||'').replace(/</g,'&lt;')+'</small></a>'}).join(''):'<p class="hint">Nothing found. Try fewer or simpler words.</p>'}
if(sq){sq.addEventListener('input',function(){var v=sq.value;loadIdx(function(){run(v)})});
  sq.addEventListener('keydown',function(e){var as=$$('a',sr);if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();if(!as.length)return;as[sel].classList.remove('sel');sel=(sel+(e.key==='ArrowDown'?1:-1)+as.length)%as.length;as[sel].classList.add('sel');as[sel].scrollIntoView({block:'nearest'})}else if(e.key==='Enter'&&as[sel]){location.href=as[sel].href}})}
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
function paintLearned(){var L=learned();$$('[data-card]').forEach(function(el){el.classList.toggle('done',!!L[el.dataset.card])});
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
  if(gk&&Date.now()-gk<900){gk=0;if(k==='h')location.href=U(ROOT||'./');if(k==='b')location.href=U(ROOT+'board/');return}
  if(k==='/'){e.preventDefault();openS()}else if(k==='?'){km&&km.classList.add('on')}else if(k==='t'){var b=$('[data-themebtn]');b&&b.click()}
  else if(k==='g'){gk=Date.now()}else if(k==='c'){copyLink()}else if(k==='m'){var m=$('[data-mark]');m&&m.click()}
  else if(k==='e'){var x=$('[data-export]');x&&(location.href=x.href)}
  else if(k==='ArrowLeft'){var p=$('a[rel=prev]');p&&(location.href=p.href)}else if(k==='ArrowRight'){var n=$('a[rel=next]');n&&(location.href=n.href)}
});

/* ---------- export page: watermark and print ---------- */
if(EXPORT){var go=$('[data-print]');go&&go.addEventListener('click',function(){window.print()});if(location.hash==='#print')setTimeout(function(){window.print()},700)}

/* ---------- card of the day ---------- */
var cd=$('#cotd');if(cd){fetch(ROOT+'assets/cotd.json').then(function(r){return r.json()}).then(function(L){var day=Math.floor((Date.now()+19800000)/864e5),c=L[day%L.length];
  cd.innerHTML='<div class="fig">'+c.s+'</div><div class="txt"><span class="eyebrow">'+c.k+'</span><h3>'+c.t+'</h3><p>'+c.p+'</p><div><a class="btn" href="'+ROOT+c.u+'">Read the card</a></div></div>'}).catch(function(){})}

/* ---------- offline ---------- */
if('serviceWorker' in navigator&&location.protocol==='https:'&&!/claudeusercontent|claude\.ai/.test(location.host)){navigator.serviceWorker.register(ROOT+'sw.js').catch(function(){})}
})();
