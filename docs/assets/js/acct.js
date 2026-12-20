/* bimdocs: optional account.
   Shows "Sign in", or the reader's picture once signed in, in the top bar and in the phone menu.
   It only reads what the sign-in page saved on this device; it loads nothing from the network.
   Every page stays readable without an account. */
(function(){
var K='bd-auth-v2',H=document.documentElement;
try{localStorage.removeItem('bd-auth')}catch(e){} /* sign-ins from the first, shared project (Dec 19) no longer apply */
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function me(){try{var s=JSON.parse(localStorage.getItem(K)||'null');if(!s||!s.refresh_token)return null;
  var u=s.user||(s.currentSession&&s.currentSession.user);if(!u)return null;var m=u.user_metadata||{};
  var n=(m.full_name||m.name||m.display_name||m.user_name||(u.email||'').split('@')[0]||'Reader').trim();
  return{name:n,email:u.email||'',pic:/^https:\/\//.test(m.avatar_url||m.picture||'')?(m.avatar_url||m.picture):''}}catch(e){return null}}
function ini(u,cls){return '<span class="'+cls+' ini" aria-hidden="true">'+esc((u.name||'?').charAt(0).toUpperCase())+'</span>'}
function face(u,cls){return u.pic?'<img class="'+cls+'" src="'+esc(u.pic)+'" alt="" referrerpolicy="no-referrer" width="28" height="28" decoding="async">':ini(u,cls)}
function fix(box,u){var i=box.querySelector('img.av');if(i)i.addEventListener('error',function(){i.outerHTML=ini(u,'av')})}
var PERSON='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>';
function paint(){var u=me();
  [].forEach.call(document.querySelectorAll('[data-acct]'),function(a){
    if(u){a.innerHTML=face(u,'av');a.classList.add('in');a.setAttribute('aria-label','Your account: '+u.name);a.title=u.name;fix(a,u)}
    else{a.textContent='Sign in';a.classList.remove('in');a.setAttribute('aria-label','Sign in');a.title='Sign in'}});
  [].forEach.call(document.querySelectorAll('[data-acctrow]'),function(a){
    a.innerHTML=u?face(u,'av')+'<span>'+esc(u.name)+'</span>':PERSON+'<span>Sign in</span>';if(u)fix(a,u)});
  H.classList.toggle('acct-on',!!u)}
/* remember the page the reader came from, so the sign-in page can take them back to it */
document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('[data-acct],[data-acctrow],[data-acctgo]');
  if(a&&!/\/signin\//.test(location.pathname)){try{sessionStorage.setItem('bd-back',location.pathname+location.search+location.hash)}catch(x){}}});
/* Buy me a chai: the QR code and UPI ID show only after the reader ticks the voluntary box */
document.addEventListener('change',function(e){var c=e.target;if(!c.matches||!c.matches('[data-chaiok]'))return;
  var box=c.closest('.chai'),img=box.querySelector('.chai-qr'),ph=box.querySelector('.chai-ph'),code=box.querySelector('[data-upi]'),btn=box.querySelector('[data-copyupi]');
  if(c.checked){if(!img.getAttribute('src'))img.setAttribute('src',img.getAttribute('data-src'));img.hidden=false;ph.hidden=true;code.textContent=code.getAttribute('data-upi');code.classList.add('on');btn.disabled=false}
  else{img.hidden=true;ph.hidden=false;code.textContent='Shown after you tick the box';code.classList.remove('on');btn.disabled=true}});
/* Buy me a chai: copy the UPI ID */
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-copyupi]');if(!b)return;
  var c=b.parentNode.querySelector('[data-upi]'),t=c&&c.classList.contains('on')?c.getAttribute('data-upi'):'';if(!t)return;
  function done(){b.textContent='Copied';setTimeout(function(){b.textContent='Copy'},1800)}
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(t).then(done,function(){});});
addEventListener('storage',function(e){if(e.key===K)paint()});
/* Sign-in lock for signed-out readers (GATE): cards allow 3 free; the map, BIM book, openBIM and calculators share one 15-second allowance on this device; the PDF and print pages need a sign-in, because each one holds a whole series or chapter. */
var GATE=true,FREE=3,WAIT=15000,TIMED=/^(map|bim|openbim|tools)\//,TK='bd-timed';
function wall(msg){var b=document.body;if(!b||me()||document.querySelector('.gate'))return;
  var R=H.getAttribute('data-root')||'/';H.classList.add('gated');
  var w=document.createElement('div');w.className='gate';w.setAttribute('role','dialog');w.setAttribute('aria-modal','true');w.setAttribute('aria-labelledby','gate-t');
  w.innerHTML='<div class="gate-box"><h2 id="gate-t">Sign in to keep reading</h2><p>'+msg+' It is free.</p>'+
    '<a class="btn" href="'+esc(R)+'signin/" data-acctgo>Sign in to continue</a><a class="gate-l" href="'+esc(R)+'">Back to home</a></div>';
  b.appendChild(w);[].forEach.call(b.children,function(c){if(c!==w&&c.tagName!=='SCRIPT')c.setAttribute('inert','')});var g=w.querySelector('.btn');if(g)g.focus()}
function used(){var n=0;try{n=parseInt(localStorage.getItem(TK)||'0',10)}catch(e){}return isFinite(n)&&n>0?n:0}
function timed(){var msg='Sign in with Google or your email to keep using the map, the BIM book, openBIM and the calculators.';
  var u=used(),saved=true;try{localStorage.setItem(TK,String(u))}catch(e){saved=false}
  if(!saved){setTimeout(function(){wall(msg)},WAIT);return}   /* no storage: 15 seconds on this page */
  if(u>=WAIT){wall(msg);return}                                 /* allowance already used: lock at once */
  var last=Date.now(),t=setInterval(function(){var now=Date.now(),d=now-last;last=now;
    if(document.visibilityState!=='visible'||me())return;       /* only time the reader can see the page counts */
    u=Math.max(u,used())+Math.min(d,2000);try{localStorage.setItem(TK,String(u))}catch(e){}
    if(u>=WAIT){clearInterval(t);wall(msg)}},1000);
  document.addEventListener('visibilitychange',function(){last=Date.now()})}
function gate(){var b=document.body;if(!GATE||me()||!b)return;
  /* PDF and print pages: a whole series or chapter on one page, so sign in first */
  if(/\/print\//.test(location.pathname)){wall('Card and series PDFs are for signed-in readers. Sign in with Google or your email to open, print or save them.');return}
  var base='';try{base=new URL(H.getAttribute('data-root')||'/',location.href).pathname}catch(e){}
  var rel=base&&location.pathname.indexOf(base)===0?location.pathname.slice(base.length):location.pathname.replace(/^\//,'');
  if(TIMED.test(rel)){timed();return}
  /* cards: 3 different cards free, then sign in; cards already read stay open */
  if(!b.classList.contains('card-page'))return;
  var p=location.pathname.replace(/index\.html$/,''),L=[];try{L=JSON.parse(localStorage.getItem('bd-free')||'[]')}catch(e){}
  if(!Array.isArray(L))L=[];if(L.indexOf(p)>-1)return;
  if(L.length<FREE){L.push(p);try{localStorage.setItem('bd-free',JSON.stringify(L))}catch(e){}return}
  wall('You have read your '+FREE+' free cards. Sign in with Google or your email to read every card on bimdocs.')}
window.bdAcct={me:me,paint:paint,key:K};
paint();gate();
})();
