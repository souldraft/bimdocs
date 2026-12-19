/* bimdocs sign-in page: Google only, through bimdocs' own Supabase project (eu-west-2).
   Only the public (anon) key is here; it can only do what a signed-out visitor may do. */
(function(){
var SB_URL='https://renpnpzazsxtouxdvxms.supabase.co',
    SB_KEY='sb_publishable_LKNk6Acpon5rze3k5wKAHg_HW16eSKA',
    BACK='/signin/',KEY=(window.bdAcct&&bdAcct.key)||'bd-auth-v2';
var root=document.getElementById('si');if(!root)return;
function $(s){return root.querySelector(s)}
function $$(s){return [].slice.call(root.querySelectorAll(s))}
var msg=$('#si-msg'),busy=false;
function say(t,bad){if(!t){msg.hidden=true;msg.textContent='';return}msg.textContent=t;msg.hidden=false;msg.classList.toggle('bad',!!bad)}
function show(v){$$('[data-v]').forEach(function(s){s.hidden=s.getAttribute('data-v')!==v});
  $('#si-h').textContent=v==='me'?'You are signed in':'Sign in to bimdocs';$('#si-lede').hidden=v!=='start'}
function lock(on){busy=on;$$('button').forEach(function(x){x.disabled=on})}

/* the error Google or Supabase sends back in the address */
var q=new URLSearchParams(location.search),hh=new URLSearchParams(location.hash.slice(1));
var urlErr=q.get('error')||hh.get('error');

if(!window.supabase||!window.supabase.createClient){show('start');say('The sign-in service did not load. Check your connection and reload this page.',true);return}
var sb=window.supabase.createClient(SB_URL,SB_KEY,{auth:{storageKey:KEY,persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,flowType:'implicit'}});

function back(){var b='';try{b=sessionStorage.getItem('bd-back')||''}catch(e){}return /^\/(?!\/)/.test(b)&&!/^\/signin\//.test(b)?b:'/'}
function paintMe(u){var m=u.user_metadata||{},n=(m.full_name||m.name||(u.email||'').split('@')[0]||'Reader').trim();
  var pic=/^https:\/\//.test(m.avatar_url||m.picture||'')?(m.avatar_url||m.picture):'';
  var av=$('#si-av');av.innerHTML='';if(pic){var i=new Image();i.alt='';i.referrerPolicy='no-referrer';i.width=64;i.height=64;i.src=pic;i.onerror=function(){av.textContent=n.charAt(0).toUpperCase()};av.appendChild(i)}else av.textContent=n.charAt(0).toUpperCase();
  $('#si-name').textContent=n;$('#si-mail').textContent=u.email||'';
  $('#si-back').href=back();show('me')}
function signedIn(u){if(window.bdAcct)bdAcct.paint();paintMe(u)}

$('#si-google').addEventListener('click',function(){if(busy)return;lock(true);say('Opening Google…');
  sb.auth.signInWithOAuth({provider:'google',options:{redirectTo:location.origin+BACK}}).then(function(r){if(r.error){lock(false);say('Google sign-in could not start. Please try again.',true)}})});

/* sign out on this device only (other devices stay signed in) */
$('#si-out').addEventListener('click',function(){if(busy)return;lock(true);
  sb.auth.signOut({scope:'local'}).catch(function(){}).then(function(){try{localStorage.removeItem(KEY)}catch(e){}if(window.bdAcct)bdAcct.paint();lock(false);show('start');say('You are signed out.')})});

sb.auth.onAuthStateChange(function(ev){if(ev==='SIGNED_OUT'&&window.bdAcct)bdAcct.paint()});

/* first look: a failed sign-in, an existing session, or the Google button */
sb.auth.getSession().then(function(r){var s=r.data&&r.data.session;
  if(urlErr){history.replaceState(null,'',BACK);show('start');
    say(urlErr==='access_denied'?'Sign-in was cancelled. Try again when you are ready.':'Google sign-in did not finish. Please try again.',true);return}
  if(s&&s.user){sb.auth.getUser().then(function(g){if(g.data&&g.data.user)return signedIn(g.data.user);
      var e=g.error||{},net=e.name==='AuthRetryableFetchError'||/fetch|network|load failed/i.test(e.message||'');
      if(!net){sb.auth.signOut({scope:'local'}).catch(function(){}).then(function(){if(window.bdAcct)bdAcct.paint();show('start');say('Your sign-in has ended. Please sign in again.')})}
      else paintMe(s.user)})}  /* offline: show the saved account */
  else{if(window.bdAcct)bdAcct.paint();show('start')}});
})();
