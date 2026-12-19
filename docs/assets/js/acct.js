/* bimdocs: optional account.
   Shows "Sign in", or the reader's picture once signed in, in the top bar and in the phone menu.
   It only reads what the sign-in page saved on this device; it loads nothing from the network.
   Every page stays readable without an account. */
(function(){
var K='bd-auth',H=document.documentElement;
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
document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('[data-acct],[data-acctrow]');
  if(a&&!/\/signin\//.test(location.pathname)){try{sessionStorage.setItem('bd-back',location.pathname+location.search+location.hash)}catch(x){}}});
addEventListener('storage',function(e){if(e.key===K)paint()});
window.bdAcct={me:me,paint:paint,key:K};
paint();
})();
