/* bimdocs AEC map: pan, zoom, semantic zoom, search, journeys, role and stage lenses, layers, switches, share.
   Written for this site. Transform and opacity only; every move 0.3 s or less; Motion off stops the glide. */
(function(){
var $=function(s,r){return (r||document).querySelector(s)},$$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};
var shell=$('#mapshell');if(!shell)return;
var H=document.documentElement,vp=$('#mvp'),w=$('#mw'),D=JSON.parse($('#mapdata').textContent);
var ROOT=H.dataset.root||'../';
var boxes=$$('.mb',w),byId={};boxes.forEach(function(b){byId[b.dataset.id]=b});
var edges=$$('.me',w),labs=$$('.mlab',w),heads=$$('.msh',w);
var S={x:0,y:0,k:1},MINK=.12,MAXK=2.4;
function mo(){return !H.classList.contains('mo-off')}
var hd=$('#mhead');function mhH(){return hd?hd.offsetHeight:0}
function size(){return {w:vp.clientWidth,h:vp.clientHeight}}
/* ---- transform */
var raf=0;
function apply(glide){
  if(glide&&mo()){w.classList.add('glide');clearTimeout(apply.t);apply.t=setTimeout(function(){w.classList.remove('glide')},300)}
  w.style.transform='translate3d('+S.x+'px,'+S.y+'px,0) scale('+S.k+')';
  if(!raf)raf=requestAnimationFrame(function(){raf=0;after()});
}
var zl='';
function after(){
  var z=S.k<.34?'far':S.k<.8?'mid':S.k<1.25?'near':'close';
  if(z!==zl){zl=z;w.dataset.zl=z;if(z==='near'||z==='close')loadDetail()}
  $('#mpct').textContent=Math.round(S.k*100)+'%';
  cull();mini();clearTimeout(after.t);after.t=setTimeout(saveView,400);
}
function clampK(k){return Math.max(MINK,Math.min(MAXK,k))}
function zoomAt(k,cx,cy,glide){fitted=0;k=clampK(k);var wx=(cx-S.x)/S.k,wy=(cy-S.y)/S.k;S.k=k;S.x=cx-wx*k;S.y=cy-wy*k;apply(glide)}
var fitted=0;
function fit(glide){fitted=1;var v=size(),pad=v.w<760?8:24,top=mhH()+(v.w<760?10:20),bot=v.w<760?60:70;var k=clampK(Math.min((v.w-pad*2)/D.W,(v.h-top-bot)/D.H));S.k=k;S.x=(v.w-D.W*k)/2;S.y=top+(v.h-top-bot-D.H*k)/2;apply(glide)}
function flyTo(b,k,glide){fitted=0;var v=size();k=clampK(k||Math.max(S.k,1));var x=parseFloat(b.style.left)+D.bw/2,y=parseFloat(b.style.top)+D.bh/2;S.k=k;S.x=v.w/2-x*k;S.y=(v.h+mhH())/2-y*k;apply(glide!==false)}
/* ---- culling: only what is on screen is painted */
function cull(){var v=size(),m=200,x0=(-S.x-m)/S.k,y0=(-S.y-m)/S.k,x1=(v.w-S.x+m)/S.k,y1=(v.h-S.y+m)/S.k;
  for(var i=0;i<boxes.length;i++){var b=boxes[i],x=b._x,y=b._y;b.classList.toggle('cull',x+D.bw<x0||x>x1||y+D.bh<y0||y>y1)}}
boxes.forEach(function(b){b._x=parseFloat(b.style.left);b._y=parseFloat(b.style.top)});
/* ---- pointer: drag, pinch, wheel */
var P={},moved=0,start=null,pinch=null;
vp.addEventListener('pointerdown',function(e){if(e.button&&e.pointerType==='mouse')return;if(Z.run)Z.tk=S.k;P[e.pointerId]={x:e.clientX,y:e.clientY};
  var ids=Object.keys(P);if(ids.length===1){start={x:e.clientX,y:e.clientY,sx:S.x,sy:S.y};moved=0}
  else if(ids.length===2){var a=P[ids[0]],b=P[ids[1]];pinch={d:Math.hypot(a.x-b.x,a.y-b.y),k:S.k}}
  hint()});
vp.addEventListener('pointermove',function(e){if(!P[e.pointerId])return;P[e.pointerId]={x:e.clientX,y:e.clientY};var ids=Object.keys(P);
  if(ids.length===2&&pinch){var a=P[ids[0]],b=P[ids[1]],r=vp.getBoundingClientRect();zoomAt(pinch.k*Math.hypot(a.x-b.x,a.y-b.y)/pinch.d,(a.x+b.x)/2-r.left,(a.y+b.y)/2-r.top);moved=99;return}
  if(start){var dx=e.clientX-start.x,dy=e.clientY-start.y;if(!moved&&Math.hypot(dx,dy)<6)return;fitted=0;if(!moved){w.classList.remove('glide');vp.classList.add('drag');try{vp.setPointerCapture(e.pointerId)}catch(_){}}moved=1;S.x=start.sx+dx;S.y=start.sy+dy;apply()}});
function up(e){delete P[e.pointerId];if(Object.keys(P).length<2)pinch=null;if(!Object.keys(P).length){start=null;vp.classList.remove('drag')}else{var id=Object.keys(P)[0];start={x:P[id].x,y:P[id].y,sx:S.x,sy:S.y}}}
vp.addEventListener('pointerup',up);vp.addEventListener('pointercancel',up);
vp.addEventListener('click',function(e){if(moved){e.preventDefault();e.stopPropagation();moved=0}},true);
/* ---- smooth zoom: every zoom eases toward its target, and the point under the pointer stays put */
var Z={tk:0,cx:0,cy:0,run:0};
function zoomSmooth(k,cx,cy){fitted=0;k=clampK(k);if(!mo()){zoomAt(k,cx,cy);return}
  Z.tk=k;Z.cx=cx;Z.cy=cy;if(Z.run)return;Z.run=1;
  (function tick(){var a=Math.log(S.k),b=Math.log(Z.tk),d=b-a;
    if(Math.abs(d)<.003){zoomAt(Z.tk,Z.cx,Z.cy);Z.run=0;return}
    zoomAt(Math.exp(a+d*.28),Z.cx,Z.cy);requestAnimationFrame(tick)})()}
function zbase(){return Z.run?Z.tk:S.k}
/* scrolling always moves the map (Shift + scroll moves it sideways); only a pinch, or Ctrl or Cmd + scroll, zooms, toward the pointer */
vp.addEventListener('wheel',function(e){e.preventDefault();var r=vp.getBoundingClientRect(),u=e.deltaMode===1?16:e.deltaMode===2?400:1,dy=e.deltaY*u,dx=e.deltaX*u;
  if(!e.ctrlKey&&!e.metaKey){if(e.shiftKey&&!dx){dx=dy;dy=0}if(Z.run)Z.tk=S.k;fitted=0;S.x-=dx;S.y-=dy;apply();hint();return}
  var cx=e.clientX-r.left,cy=e.clientY-r.top,f;
  if(e.deltaMode===0&&Math.abs(dy)<40){f=Math.exp(Math.max(-.1,Math.min(.1,-dy*.01)));if(Z.run)Z.tk=S.k;fitted=0;zoomAt(S.k*f,cx,cy)}  /* trackpad pinch: follows the fingers */
  else{f=dy<0?1.1:1/1.1;zoomSmooth(zbase()*f,cx,cy)}  /* one Ctrl + wheel notch: 10% */
  hint()},{passive:false});
/* a click or double-click on empty space does nothing but start a drag: no zoom jump */
vp.addEventListener('dblclick',function(e){e.preventDefault()});
/* ---- keyboard */
shell.addEventListener('keydown',function(e){if(e.target.closest('input,textarea')&&e.key!=='Escape')return;var v=size(),st=80;
  if(e.key==='+'||e.key==='='){zoomSmooth(zbase()*1.2,v.w/2,(v.h+mhH())/2)}else if(e.key==='-'||e.key==='_'){zoomSmooth(zbase()/1.2,v.w/2,(v.h+mhH())/2)}
  else if(e.key==='f'||e.key==='F'){fit(1)}else if(e.key==='0'){zoomSmooth(1,v.w/2,(v.h+mhH())/2)}
  else if(e.key==='ArrowLeft'){S.x+=st;apply(1)}else if(e.key==='ArrowRight'){S.x-=st;apply(1)}else if(e.key==='ArrowUp'){S.y+=st;apply(1)}else if(e.key==='ArrowDown'){S.y-=st;apply(1)}
  else if(e.key==='Escape'){closePrev();$$('.mpop[open]').forEach(function(d){d.open=false})}else return;e.preventDefault()});
/* ---- zoom bar */
$$('[data-zoom]').forEach(function(b){b.addEventListener('click',function(){var v=size(),z=b.dataset.zoom;if(z==='fit')fit(1);else if(z==='100')zoomSmooth(1,v.w/2,(v.h+mhH())/2);else zoomSmooth(zbase()*(z>0?1.2:1/1.2),v.w/2,(v.h+mhH())/2)})});
var fsb=$('.mzoom [data-mfs]');  /* not [data-fs]: the page root carries data-fs for text size, which made every click go full screen */fsb&&fsb.addEventListener('click',function(){if(document.fullscreenElement)document.exitFullscreen();else if(shell.requestFullscreen)shell.requestFullscreen()});
document.addEventListener('fullscreenchange',function(){setTimeout(function(){apply()},60)});
var lastW=size().w;addEventListener('resize',function(){clearTimeout(fit.t);fit.t=setTimeout(function(){var v=size(),wc=Math.abs(v.w-lastW)>40;lastW=v.w;if(fitted&&wc&&!start&&!Z.run)fit();else apply()},150)});
/* ---- hint */
function hint(){var h=$('#mhint');if(h&&!h.classList.contains('gone')){h.classList.add('gone')}}
setTimeout(hint,6000);
/* ---- detail, loaded the first time it is needed */
var DET=null,detP=null;
function loadDetail(){if(detP)return detP;detP=fetch(ROOT+'map/detail.json?h='+(w.dataset.det||'')).then(function(r){return r.json()}).then(function(d){DET=d;paintDetail();return d}).catch(function(){});return detP}
function depth(){try{return localStorage.getItem('bd-depth')||'full'}catch(e){return 'full'}}
function paintDetail(){if(!DET)return;var full=depth()!=='plain';boxes.forEach(function(b){var d=DET[b.dataset.id];if(!d)return;var m=$('.md',b),sd=stdTxt(b.dataset.id,d);
  m.innerHTML='';var t=document.createTextNode(full&&!w.classList.contains('std')?d[1]:d[0]);
  if(w.classList.contains('std')&&sd){var em=document.createElement('em');em.textContent=sd;m.appendChild(em);m.appendChild(document.createTextNode(' '))}m.appendChild(t)})}
/* ---- country view: each box shows the document that governs that step in one country (data/countries/<code>.json) */
var CTY='',CT={},CTN={in:'India',uk:'the UK'};
function ctyRow(id){var c=CTY&&CT[CTY];return c&&c.boxes[id]||null}
function stdTxt(id,d){if(CTY){var e=ctyRow(id);return e?e[0]:''}return d&&d[2]||''}
function loadCty(c){if(CT[c])return Promise.resolve(CT[c]);return fetch(ROOT+'data/countries/'+c+'.json',{cache:'no-cache'}).then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(j){CT[c]=j;return j})}
/* ---- preview: hover with a mouse, tap on touch */
var prev=$('#mprev'),cur=null,hoverT=0,lastPT='mouse';
var ZN={};$$('.mzn').forEach(function(z){ZN[z.dataset.z]=z.textContent});
var RN={arch:'Architect',str:'Structural engineer',mep:'MEP engineer',bim:'BIM coordinator',pm:'Project manager',site:'Site team',client:'Client',fm:'Facilities manager'};
function showPrev(b){loadDetail().then(function(){if(!DET)return;cur=b;var d=DET[b.dataset.id],full=depth()!=='plain';
  prev.innerHTML='';var k=document.createElement('div');k.className='k';k.textContent=ZN[b.dataset.z]+' · Stage '+b.dataset.s+' · '+$('.mk',b).textContent.slice(1);
  var h=document.createElement('h2');h.textContent=$('b',b).textContent;var p=document.createElement('p');p.textContent=d[0];prev.appendChild(k);prev.appendChild(h);prev.appendChild(p);
  if(full){var p2=document.createElement('p');p2.className='mut';p2.textContent=d[1];prev.appendChild(p2)}
  if(CTY&&CT[CTY]){var ce=ctyRow(b.dataset.id),cs=document.createElement('div');cs.className='sd sdc';cs.textContent=(ce?'In '+CTN[CTY]+': '+ce[0]:'In '+CTN[CTY]+': no national document of its own for this step');
    var ca=document.createElement('a');ca.href=ROOT+CT[CTY].page+(ce?(ce[1].charAt(0)==='#'?ce[1]:'#t-'+ce[1]):'#subjects');ca.textContent=ce?'How this works in '+CTN[CTY]:'The rules in '+CTN[CTY];cs.appendChild(document.createElement('br'));cs.appendChild(ca);prev.appendChild(cs)}
  else if(d[2]){var sd=document.createElement('div');sd.className='sd';sd.textContent='Standards: '+d[2];prev.appendChild(sd)}
  var cl=(D.calc||{})[b.dataset.id];if(cl&&cl.length){var cd=document.createElement('div');cd.className='mpc';cd.appendChild(document.createTextNode('Calculator: '));cl.forEach(function(c,i){if(i)cd.appendChild(document.createTextNode(' · '));var ca=document.createElement('a');ca.href=ROOT+'tools/'+c[0]+'/';ca.textContent=c[1];cd.appendChild(ca)});prev.appendChild(cd)}
  var ro=document.createElement('div');ro.className='ro';ro.textContent='Who works on it: '+b.dataset.r.split(' ').map(function(x){return RN[x]}).filter(Boolean).join(', ');prev.appendChild(ro);
  var row=document.createElement('div');row.className='row';var a=document.createElement('a');a.className='btn sm';a.href=b.href;a.textContent='Open';row.appendChild(a);
  var ids=(b.dataset.ids||'').split(' ').filter(Boolean),L=learned(),n=ids.filter(function(i){return L[i]}).length;var s=document.createElement('span');s.className='small mut';s.textContent=n+' of '+ids.length+' learned';row.appendChild(s);prev.appendChild(row);
  var x=document.createElement('button');x.type='button';x.className='ibtn x';x.setAttribute('aria-label','Close the preview');x.textContent='×';x.onclick=closePrev;prev.appendChild(x);
  var r=b.getBoundingClientRect(),sr=shell.getBoundingClientRect(),pw=Math.min(360,sr.width-24),left=r.right-sr.left+12;if(left+pw>sr.width-12)left=Math.max(12,r.left-sr.left-pw-12);
  var top=Math.max(mhH()+8,Math.min(r.top-sr.top,sr.height-260));prev.style.left=left+'px';prev.style.top=top+'px';prev.hidden=false;requestAnimationFrame(function(){prev.classList.add('on')});
  boxes.forEach(function(o){o.classList.toggle('sel',o===b)})})}
function closePrev(){cur=null;prev.classList.remove('on');boxes.forEach(function(o){o.classList.remove('sel')});setTimeout(function(){if(!cur)prev.hidden=true},200)}
vp.addEventListener('pointerdown',function(e){lastPT=e.pointerType},true);
boxes.forEach(function(b){
  b.addEventListener('pointerenter',function(e){if(e.pointerType!=='mouse')return;clearTimeout(hoverT);hoverT=setTimeout(function(){if(!moved)showPrev(b)},380)});
  b.addEventListener('pointerleave',function(e){if(e.pointerType!=='mouse')return;clearTimeout(hoverT);hoverT=setTimeout(function(){if(!prev.matches(':hover'))closePrev()},250)});
  b.addEventListener('focus',function(){if(lastPT==='mouse')return;var r=b.getBoundingClientRect(),sr=shell.getBoundingClientRect();if(r.left<sr.left||r.right>sr.right||r.top<sr.top+mhH()||r.bottom>sr.bottom)flyTo(b,S.k)})});
prev.addEventListener('pointerleave',function(e){if(e.pointerType==='mouse'){clearTimeout(hoverT);hoverT=setTimeout(closePrev,250)}});
prev.addEventListener('pointerenter',function(){clearTimeout(hoverT)});
vp.addEventListener('click',function(e){if(!e.target.closest('.mb')&&cur)closePrev()});
/* ---- progress ticks */
function learned(){try{return JSON.parse(localStorage.getItem('bd-learned')||'{}')}catch(e){return {}}}
function ticks(){var L=learned();boxes.forEach(function(b){var ids=(b.dataset.ids||'').split(' ').filter(Boolean),n=ids.filter(function(i){return L[i]}).length;
  b.classList.toggle('done',ids.length>0&&n===ids.length);b.classList.toggle('part',n>0&&n<ids.length);b.style.setProperty('--p',ids.length?Math.round(n/ids.length*100):0)})}
/* ---- two views of one map: Delivery (how it is designed and built) and FM (how it is run) */
var view='d',VT={d:'How the building is designed and built.',fm:'How it is run and kept safe, from the brief to years of use.'};
function isFm(b){return b.dataset.l==='fm'}
function inView(b){return isFm(b)===(view==='fm')}
function setView(v,quiet){v=v==='fm'?'fm':'d';$$('[data-mview]').forEach(function(x){x.setAttribute('aria-pressed',x.dataset.mview===v)});if(v===view)return;view=v;
  w.classList.toggle('fm',v==='fm');shell.classList.toggle('fmv',v==='fm');closePrev();
  if(v==='d'&&lens.r.indexOf('fm')>-1){lens.r.splice(lens.r.indexOf('fm'),1);var c=$('[data-role="fm"]');c&&c.setAttribute('aria-pressed','false')}
  if(lens.j&&(D.journeys[lens.j].l==='fm')!==(v==='fm'))journey('');else paintLens();
  var tc=$('[data-layer="trail"]');if(tc&&tc.checked)trail(true);
  if(!quiet)toast((v==='fm'?'FM: ':'Delivery: ')+VT[v])}
$$('[data-mview]').forEach(function(x){x.addEventListener('click',function(){setView(x.dataset.mview)})});
/* ---- lenses: journey, role, stage */
var lens={j:'',r:[],s:[]};
function paintLens(){var on={},any=false,jn=lens.j&&D.journeys[lens.j];
  boxes.forEach(function(b){var ok=true;if(lens.r.length){ok=lens.r.some(function(r){return (' '+b.dataset.r+' ').indexOf(' '+r+' ')>-1})}if(ok&&lens.s.length){ok=lens.s.indexOf(b.dataset.s)>-1}on[b.dataset.id]=ok});
  if(jn){var J={};jn.steps.forEach(function(s){J[s[0]]=1});boxes.forEach(function(b){on[b.dataset.id]=!!J[b.dataset.id]})}
  any=!!(jn||lens.r.length||lens.s.length);w.classList.toggle('dim',any);
  boxes.forEach(function(b){b.classList.toggle('on',!!on[b.dataset.id])});
  var JE={};if(jn){for(var i=1;i<jn.steps.length;i++){JE[jn.steps[i-1][0]+'>'+jn.steps[i][0]]=1}}
  edges.concat(labs).forEach(function(e){var a=e.dataset.a,b=e.dataset.b;e.classList.toggle('on',jn?!!JE[a+'>'+b]:!!(on[a]&&on[b]))});
  heads.forEach(function(h){h.classList.toggle('on',!lens.s.length||lens.s.indexOf(h.dataset.s)>-1)});
  $$('.mpop').forEach(function(d){var s=$('summary',d).textContent;d.classList.toggle('act',(s==='Journeys'&&!!lens.j)||(s==='Role'&&lens.r.length>0)||(s==='Stage'&&lens.s.length>0)||(s==='Country'&&!!CTY))});
  saveView()}
$$('[data-role]').forEach(function(c){c.addEventListener('click',function(){var r=c.dataset.role,i=lens.r.indexOf(r);if(i>-1)lens.r.splice(i,1);else lens.r.push(r);c.setAttribute('aria-pressed',i<0);if(lens.j)journey('');paintLens();if(r==='fm'&&i<0)setView('fm')})});
$$('[data-stage]').forEach(function(c){c.addEventListener('click',function(){var s=c.dataset.stage,i=lens.s.indexOf(s);if(i>-1)lens.s.splice(i,1);else lens.s.push(s);c.setAttribute('aria-pressed',i<0);if(lens.j)journey('');slideLab();paintLens()})});
/* stage slider: grow the project from stage 0 up to the one picked */
var ss=$('#mss'),ssl=$('#mssl');
function slideLab(){if(!ss)return;var a=lens.s.map(Number).sort(),run=a.length&&a[0]===0&&a.every(function(x,i){return x===i});if(!a.length){ss.value=7;ssl.textContent='All stages'}else if(run){ss.value=a[a.length-1];ssl.textContent=a.length===1?'Stage 0 only':'Stages 0 to '+a[a.length-1]}else ssl.textContent='Stages '+a.join(', ')}
ss&&ss.addEventListener('input',function(){var n=+ss.value;lens.s=[];if(n<7)for(var i=0;i<=n;i++)lens.s.push(String(i));$$('[data-stage]').forEach(function(c){c.setAttribute('aria-pressed',lens.s.indexOf(c.dataset.stage)>-1)});if(lens.j)journey('');slideLab();paintLens()});
/* ---- journeys: the path draws itself, the view glides from box to box */
var jp=$('#mjp'),jb=$('#mjbar'),js=0;
function journey(id){lens.j=id;closePrev();$$('[data-journey]').forEach(function(b){b.setAttribute('aria-pressed',b.dataset.journey===id&&!!id)});
  if(!id){w.classList.remove('journey');jb.hidden=true;jp.setAttribute('d','');paintLens();return}
  lens.r=[];lens.s=[];$$('[data-role],[data-stage]').forEach(function(c){c.setAttribute('aria-pressed','false')});slideLab();
  setView(D.journeys[id].l==='fm'?'fm':'d');lens.j=id;
  jp.setAttribute('d',D.journeys[id].d);var L=jp.getTotalLength();jp.style.strokeDasharray=L;jp.style.strokeDashoffset=L;w.classList.add('journey');jb.hidden=false;paintLens();step(0);
  $$('.mpop[open]').forEach(function(x){x.open=false})}
function step(i){var st=D.journeys[lens.j].steps;js=Math.max(0,Math.min(st.length-1,i));var b=byId[st[js][0]];
  $('#mjn').textContent=D.journeys[lens.j].t+' · step '+(js+1)+' of '+st.length;$('#mjt').textContent=$('b',b).textContent;$('#mjc').textContent=st[js][1];
  var L=jp.getTotalLength(),cl=D.journeys[lens.j].cl,part=L*cl[js]/(cl[cl.length-1]||1);
  jp.style.strokeDashoffset=Math.max(0,L-part);boxes.forEach(function(o){o.classList.toggle('sel',o===b)});flyTo(b,Math.max(.8,Math.min(S.k,1.1)));setTimeout(saveView,350)}
$$('[data-journey]').forEach(function(b){b.addEventListener('click',function(){journey(b.dataset.journey)})});
$$('[data-jstep]').forEach(function(b){b.addEventListener('click',function(){step(js+(+b.dataset.jstep))})});
var jc=$('[data-jclose]');jc&&jc.addEventListener('click',function(){journey('')});
var cn=$('#mctyn'),stdBefore=null;
function setCty(c,quiet){c=c==='in'||c==='uk'?c:'';$$('[data-cty]').forEach(function(x){x.setAttribute('aria-pressed',x.dataset.cty===c)});
  if(!c){CTY='';delete w.dataset.cty;boxes.forEach(function(b){b.classList.remove('cty')});
    var sc=$('[data-layer="std"]');if(sc&&stdBefore!==null){sc.checked=stdBefore;layer('std',stdBefore)}stdBefore=null;if(cn)cn.textContent='';paintDetail();if(cur)showPrev(cur);paintLens();return}
  loadCty(c).then(function(j){CTY=c;w.dataset.cty=c;var n=0;
    boxes.forEach(function(b){var on=!!j.boxes[b.dataset.id];b.classList.toggle('cty',on);if(on)n++;var k=$('.mcty',b);if(!k){k=document.createElement('span');k.className='mcty';k.setAttribute('aria-hidden','true');b.appendChild(k)}k.textContent=c.toUpperCase()});
    var sc=$('[data-layer="std"]');if(sc){if(stdBefore===null)stdBefore=sc.checked;sc.checked=true;layer('std',true)}
    if(cn)cn.textContent=j.name+': '+n+' boxes name a document of their own. '+j.about;
    loadDetail().then(paintDetail);if(cur)showPrev(cur);paintLens();
    if(!quiet)toast(j.name+' view: each box shows the rule for that step')},
  function(){toast('The country view could not load. Check your connection and try again.')})}
$$('[data-cty]').forEach(function(x){x.addEventListener('click',function(){setCty(x.dataset.cty)})});
/* ---- layers */
function layer(n,v){if(n==='std'){w.classList.toggle('std',v);if(v)loadDetail().then(paintDetail);else paintDetail()}else if(n==='ticks'){w.classList.toggle('ticks',v);if(v)ticks()}else if(n==='keys')w.classList.toggle('nokeys',!v);else if(n==='calc')w.classList.toggle('nocalc',!v);else if(n==='trail')trail(v);else if(n==='flow')w.classList.toggle('noflow',!v)}
$$('[data-layer]').forEach(function(c){c.addEventListener('change',function(){layer(c.dataset.layer,c.checked);saveView()});layer(c.dataset.layer,c.checked)});
/* ---- my reading trail: the boxes behind the pages you opened, oldest to newest */
var tp=$('#mtrail'),tdg=$('#mtrd'),NS='http://www.w3.org/2000/svg';
function rel(h){return String(h||'').replace(/^(\.\.\/)+/,'').replace(/[?#].*$/,'')}
function trailBoxes(){var R=[];try{R=JSON.parse(localStorage.getItem('bd-recent')||'[]')}catch(e){}
  var hs=boxes.filter(inView).map(function(b){return [b,rel(b.getAttribute('href'))]}).sort(function(a,b){return b[1].length-a[1].length}),out=[];
  R.slice().reverse().forEach(function(x){var u=rel(x.u);for(var i=0;i<hs.length;i++){if(hs[i][1]&&u.indexOf(hs[i][1])===0){if(out[out.length-1]!==hs[i][0])out.push(hs[i][0]);break}}});
  return out.slice(-12)}
function trail(on){if(!tp)return;tdg.innerHTML='';$$('.mtnum',w).forEach(function(n){n.remove()});boxes.forEach(function(b){b.classList.remove('seen')});w.classList.toggle('trail',!!on);
  if(!on){tp.setAttribute('d','');return}var T=trailBoxes();
  if(!T.length){tp.setAttribute('d','');toast('Open a few cards and your trail shows up here');return}
  var d='';T.forEach(function(b,i){var x=b._x+D.bw/2,y=b._y+D.bh/2;d+=(i?'L':'M')+x+' '+y;b.classList.add('seen');
    var n=document.createElement('span');n.className='mtnum';n.setAttribute('aria-hidden','true');n.style.left=(b._x+4)+'px';n.style.top=(b._y+4)+'px';n.textContent=i+1;w.appendChild(n)});
  tp.setAttribute('d',d)}
var tcb=$('[data-layer="trail"]');if(tcb&&tcb.checked)trail(true);
/* ---- switches */
function setDepth(v){try{localStorage.setItem('bd-depth',v)}catch(e){}$$('[data-mdepth]').forEach(function(b){b.setAttribute('aria-pressed',b.dataset.mdepth===v)});paintDetail();if(cur)showPrev(cur)}
$$('[data-mdepth]').forEach(function(b){b.addEventListener('click',function(){setDepth(b.dataset.mdepth)})});setDepth(depth());
var sw={big:function(v){w.classList.toggle('big',v);try{localStorage.setItem('bd-mapbig',v?'1':'')}catch(e){}},
  focus:function(v){H.classList.toggle('mapfocus',v);try{localStorage.setItem('bd-mapfocus',v?'1':'')}catch(e){}setTimeout(function(){apply()},50)},
  dark:function(v){var t=v?'dark':'light';H.dataset.theme=t;try{localStorage.setItem('bd-theme',t)}catch(e){}mini(1)},
  motion:function(v){H.classList.toggle('mo-off',!v);try{localStorage.setItem('bd-motion',v?'on':'off')}catch(e){}}};
$$('[data-sw]').forEach(function(c){var n=c.dataset.sw,g;try{g=n==='big'?localStorage.getItem('bd-mapbig')==='1':n==='focus'?localStorage.getItem('bd-mapfocus')==='1':n==='dark'?H.dataset.theme==='dark':!H.classList.contains('mo-off')}catch(e){}
  c.checked=!!g;if(n==='big'||n==='focus')sw[n](!!g);c.addEventListener('change',function(){sw[n](c.checked)})});
/* the header's light/dark button: redraw the mini-map and keep the menu switch in step */
window.bdThemeChanged=function(t){mini(1);$$('[data-sw=dark]').forEach(function(c){c.checked=t==='dark'})};
/* only one menu open at a time */
$$('.mpop').forEach(function(d){d.addEventListener('toggle',function(){if(d.open){$$('.mpop').forEach(function(o){if(o!==d)o.open=false});closePrev()}})});
document.addEventListener('pointerdown',function(e){if(!e.target.closest('.mpop'))$$('.mpop[open]').forEach(function(d){d.open=false})});
/* ---- search that flies to a box */
var q=$('#mq'),res=$('#mres'),hits=[],sel=0;
function norm(s){return s.toLowerCase().replace(/[^a-z0-9 ]+/g,' ')}
var IDX=boxes.map(function(b){return {b:b,t:norm($('b',b).textContent+' '+$('.mk',b).textContent+' '+ZN[b.dataset.z])}});
function search(){var v=norm(q.value).trim();res.innerHTML='';hits=[];sel=0;if(!v){res.hidden=true;return}
  var words=v.split(/\s+/);hits=IDX.filter(function(o){return words.every(function(x){return o.t.indexOf(x)>-1})}).slice(0,8);
  if(DET&&hits.length<8){IDX.forEach(function(o){if(hits.length<8&&hits.indexOf(o)<0){var d=DET[o.b.dataset.id];if(d&&words.every(function(x){return norm(d.join(' ')).indexOf(x)>-1}))hits.push(o)}})}
  if(!hits.length){var p=document.createElement('button');p.type='button';p.disabled=true;p.textContent='Nothing on the map matches that yet';res.appendChild(p)}
  hits.forEach(function(o,i){var bt=document.createElement('button');bt.type='button';bt.setAttribute('role','option');bt.textContent=$('b',o.b).textContent;var sm=document.createElement('small');sm.textContent=(isFm(o.b)?'FM view':'Delivery view')+' · '+ZN[o.b.dataset.z]+' · Stage '+o.b.dataset.s;bt.appendChild(sm);if(!i)bt.classList.add('sel');bt.addEventListener('click',function(){go(o.b)});res.appendChild(bt)});res.hidden=false}
function go(b){res.hidden=true;q.blur();if(!inView(b)){if(lens.j)journey('');setView(isFm(b)?'fm':'d')}flyTo(b,Math.max(S.k,1));b.classList.remove('hit');void b.offsetWidth;b.classList.add('hit');setTimeout(function(){showPrev(b)},320)}
q.addEventListener('focus',loadDetail);
q.addEventListener('input',search);
q.addEventListener('keydown',function(e){var bs=$$('button',res);if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();sel=(sel+(e.key==='ArrowDown'?1:bs.length-1))%Math.max(1,bs.length);bs.forEach(function(b,i){b.classList.toggle('sel',i===sel)})}else if(e.key==='Enter'&&hits[sel]){e.preventDefault();go(hits[sel].b)}else if(e.key==='Escape'){res.hidden=true}});
/* ---- mini map */
var mc=$('#mminic'),mv=$('#mminiv'),mbox=$('#mmini'),mk=0,mdirty=1;
function mini(force){if(!mc||!mbox.offsetWidth)return;var cw=mbox.clientWidth,ch=mbox.clientHeight;mk=Math.min(cw/D.W,ch/D.H);var ox=(cw-D.W*mk)/2,oy=(ch-D.H*mk)/2;
  if(mdirty||force){mdirty=0;var dpr=Math.min(2,devicePixelRatio||1);mc.width=cw*dpr;mc.height=ch*dpr;var c=mc.getContext('2d');c.setTransform(dpr,0,0,dpr,0,0);var cs=getComputedStyle(H);
    c.fillStyle=cs.getPropertyValue('--bg');c.fillRect(0,0,cw,ch);c.strokeStyle=cs.getPropertyValue('--line2');c.lineWidth=1;
    Object.keys(D.zones).forEach(function(z){var y=oy+D.zones[z][0]*mk;c.beginPath();c.moveTo(ox,y);c.lineTo(ox+D.W*mk,y);c.stroke()});
    c.fillStyle=cs.getPropertyValue('--fg');boxes.forEach(function(b){if(!inView(b))return;c.globalAlpha=w.classList.contains('dim')&&!b.classList.contains('on')?.2:1;c.fillRect(ox+b._x*mk,oy+b._y*mk,D.bw*mk,D.bh*mk)});c.globalAlpha=1}
  var v=size();mv.style.left=ox+(-S.x/S.k)*mk+'px';mv.style.top=oy+(-S.y/S.k)*mk+'px';mv.style.width=v.w/S.k*mk+'px';mv.style.height=v.h/S.k*mk+'px';mini.o=[ox,oy]}
if(mbox){var md=0;function mpos(e){var r=mbox.getBoundingClientRect(),v=size();var wx=(e.clientX-r.left-mini.o[0])/mk,wy=(e.clientY-r.top-mini.o[1])/mk;S.x=v.w/2-wx*S.k;S.y=v.h/2-wy*S.k;apply()}
  mbox.addEventListener('pointerdown',function(e){md=1;try{mbox.setPointerCapture(e.pointerId)}catch(_){}mpos(e)});mbox.addEventListener('pointermove',function(e){if(md)mpos(e)});mbox.addEventListener('pointerup',function(){md=0})}
var _pl=paintLens;paintLens=function(){_pl();mdirty=1;mini()};
/* ---- share a view, and restore it */
function viewStr(){var v=size(),cx=(v.w/2-S.x)/S.k,cy=(v.h/2-S.y)/S.k,p=['v='+Math.round(cx)+','+Math.round(cy)+','+S.k.toFixed(2)];if(view==='fm')p.push('l=fm');
  if(lens.j)p.push('j='+lens.j);if(lens.r.length)p.push('r='+lens.r.join('.'));if(lens.s.length)p.push('s='+lens.s.join('.'));if(lens.j)p.push('st='+js);if(CTY)p.push('c='+CTY);return p.join('&')}
function saveView(){try{history.replaceState(null,'','#'+viewStr())}catch(e){}}
var sh=$('[data-share]');sh&&sh.addEventListener('click',function(){var u=location.href.split('#')[0]+'#'+viewStr();(navigator.clipboard?navigator.clipboard.writeText(u):Promise.reject()).then(function(){toast('Link to this view copied')},function(){prompt('Copy this link',u)})});
function toast(t){var el=$('.toast')||document.createElement('div');el.className='toast on';el.setAttribute('role','status');el.textContent=t;if(el.parentNode!==shell)shell.appendChild(el);el.style.zIndex='25';clearTimeout(toast.t);toast.t=setTimeout(function(){el.classList.remove('on')},2200)}
function restore(){var h=location.hash.slice(1),o={};h.split('&').forEach(function(p){var i=p.indexOf('=');if(i>0)o[p.slice(0,i)]=decodeURIComponent(p.slice(i+1))});
  if(o.l==='fm'||(o.r&&o.r.split('.').indexOf('fm')>-1))setView('fm');
  if(o.c==='in'||o.c==='uk')setCty(o.c,1);
  if(o.r){lens.r=o.r.split('.');lens.r.forEach(function(r){var c=$('[data-role="'+r+'"]');c&&c.setAttribute('aria-pressed','true')})}
  if(o.s){lens.s=o.s.split('.');lens.s.forEach(function(s){var c=$('[data-stage="'+s+'"]');c&&c.setAttribute('aria-pressed','true')});slideLab()}
  paintLens();
  if(o.j&&D.journeys[o.j]){journey(o.j);if(o.st)step(+o.st);return true}
  if(o.f){var b=byId[o.f]||$('.mb[data-ids~="'+o.f.replace(/"/g,'')+'"]',w);if(b){if(!inView(b))setView(isFm(b)?'fm':'d',1);flyTo(b,1,false);setTimeout(function(){showPrev(b)},300);return true}}
  if(o.v){var a=o.v.split(',').map(Number);if(a.length===3&&a.every(isFinite)){var v=size();S.k=clampK(a[2]);S.x=v.w/2-a[0]*S.k;S.y=v.h/2-a[1]*S.k;apply();return true}}
  return false}
var lb=$('[data-list]'),ml=$('#mlist');lb&&ml&&lb.addEventListener('click',function(){ml.showModal?ml.showModal():ml.setAttribute('open','')});
ml&&ml.addEventListener('click',function(e){if(e.target===ml||e.target.closest('[data-close]'))ml.close()});
/* ---- top bar: close goes back where you came from, or home */
var xcl=$('[data-mclose]');xcl&&xcl.addEventListener('click',function(){var ref='';try{ref=document.referrer?new URL(document.referrer):''}catch(e){}
  if(ref&&ref.host===location.host&&ref.pathname!==location.pathname&&history.length>1)history.back();else location.href=ROOT});
var xad=$('[data-madjust]');xad&&xad.addEventListener('pointerdown',function(e){e.stopPropagation()});xad&&xad.addEventListener('click',function(e){e.stopPropagation();var b=$('.top [data-adjust]');b&&b.click();var p=$('#adj');if(p){if(p.parentNode!==shell){shell.appendChild(p);['pointerdown','wheel','dblclick','touchstart','keydown'].forEach(function(t){p.addEventListener(t,function(e){e.stopPropagation()},{passive:true})})}p.style.top=(mhH()+6)+'px';p.style.right='12px';p.style.zIndex='20'}});
var xmn=$('[data-mmenu]');xmn&&xmn.addEventListener('click',function(e){e.stopPropagation();var b=$('.top [data-drawer]');b&&b.click()});
/* ---- start */
addEventListener('storage',function(e){if(e.key==='bd-learned')ticks()});
ticks();if(!restore()){var v0=size();if(v0.w<760){var k0=clampK(.5);S.k=k0;S.x=6;S.y=mhH()+8;fitted=0;apply()}else fit()}
(function(){var h=$('#mhint');if(!h)return;if(matchMedia('(pointer:coarse)').matches)h.textContent='Drag to move \u00b7 pinch to zoom \u00b7 tap a box to open it'})();
document.addEventListener('visibilitychange',function(){if(!document.hidden)ticks()});
})();
