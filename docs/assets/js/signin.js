/* bimdocs sign-in page: Google, GitHub, or email and password, through Supabase.
   It uses the same Supabase project as bimprompts.com, so one account works on both sites.
   Only the public (publishable) key is here; it can only do what a signed-out visitor may do.
   Signing in is optional: nothing on bimdocs is locked behind it. */
(function(){
var SB_URL='https://xyxcxwnaocyokupfswty.supabase.co',
    SB_KEY='sb_publishable_HhKnLozAxkiaJ0-LTwmgHw_U-hTdMFy',
    BACK='/signin/';
var root=document.getElementById('si');if(!root)return;
function $(s){return root.querySelector(s)}
function $$(s){return [].slice.call(root.querySelectorAll(s))}
var msg=$('#si-msg'),view='start',mode='in',busy=false,resendAt=0,lastEmail='';
function say(t,bad){if(!t){msg.hidden=true;msg.textContent='';return}msg.textContent=t;msg.hidden=false;msg.classList.toggle('bad',!!bad)}
function show(v){view=v;$$('[data-v]').forEach(function(s){s.hidden=s.getAttribute('data-v')!==v});
  var h={start:mode==='up'?'Create your bimdocs account':'Sign in to bimdocs',forgot:'Reset your password',verify:'Check your email',newpw:'Choose a new password',me:'You are signed in'}[v];
  $('#si-h').textContent=h;$('#si-lede').hidden=v!=='start'}
function setMode(m){mode=m;$$('[data-mode]').forEach(function(b){b.setAttribute('aria-selected',b.getAttribute('data-mode')===m?'true':'false')});
  $$('.si-up').forEach(function(x){x.hidden=m!=='up'});$('#si-pw').autocomplete=m==='up'?'new-password':'current-password';
  $('#si-pw').minLength=m==='up'?12:1;$('#si-go').textContent=m==='up'?'Create account':'Sign in';$('#si-forgot').hidden=m==='up';
  if(view==='start')show('start');say('')}
function lock(on){busy=on;$$('button,input').forEach(function(x){if(!x.hasAttribute('data-keep'))x.disabled=on})}

/* the error a provider or an email link sends back in the address */
var q=new URLSearchParams(location.search),hh=new URLSearchParams(location.hash.slice(1));
var urlErr=q.get('error')||hh.get('error'),urlCode=q.get('error_code')||hh.get('error_code');
var recovery=hh.get('type')==='recovery';

if(!window.supabase||!window.supabase.createClient){show('start');say('The sign-in service did not load. Check your connection and reload this page.',true);return}
var sb=window.supabase.createClient(SB_URL,SB_KEY,{auth:{storageKey:(window.bdAcct&&bdAcct.key)||'bd-auth',persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,flowType:'implicit'}});

function back(){var b='';try{b=sessionStorage.getItem('bd-back')||''}catch(e){}return /^\/(?!\/)/.test(b)&&!/^\/signin\//.test(b)?b:'/'}
function provName(u){var p=(u.app_metadata&&u.app_metadata.provider)||'email';return {google:'Google',github:'GitHub',email:'email and password'}[p]||p}
function paintMe(u){var m=u.user_metadata||{},n=(m.full_name||m.name||m.display_name||m.user_name||(u.email||'').split('@')[0]||'Reader').trim();
  var pic=/^https:\/\//.test(m.avatar_url||m.picture||'')?(m.avatar_url||m.picture):'';
  var av=$('#si-av');av.innerHTML='';if(pic){var i=new Image();i.alt='';i.referrerPolicy='no-referrer';i.width=64;i.height=64;i.src=pic;i.onerror=function(){av.textContent=n.charAt(0).toUpperCase()};av.appendChild(i)}else av.textContent=n.charAt(0).toUpperCase();
  $('#si-name').textContent=n;$('#si-mail').textContent=u.email||'';$('#si-prov').textContent='Signed in with '+provName(u)+'.';
  $('#si-back').href=back();show('me')}
/* count bimdocs readers: mark the account the first time it signs in here (kept in the account's own profile data) */
function tag(u){var m=u.user_metadata||{};if(m.bimdocs_joined)return;sb.auth.updateUser({data:{bimdocs_joined:new Date().toISOString()}}).catch(function(){})}
function signedIn(u){if(window.bdAcct)bdAcct.paint();tag(u);paintMe(u)}

function feedback(e){var t=(e&&(e.message||e.error_description))||'';var c=e&&e.code;
  if(c==='invalid_credentials'||/invalid login credentials/i.test(t))return 'That email and password do not match an account. Check them, or use Forgot password.';
  if(c==='email_not_confirmed'||/email not confirmed/i.test(t))return 'This email is not confirmed yet. Open the link we sent you, or send it again below.';
  if(c==='user_already_exists'||/already registered/i.test(t))return 'An account with this email already exists. Sign in instead.';
  if(c==='weak_password'||/password/i.test(t)&&/weak|short|least/i.test(t))return 'Choose a longer password: at least 12 characters.';
  if(c==='over_email_send_rate_limit'||/rate limit|too many/i.test(t))return 'Too many tries. Wait a minute, then try again.';
  if(/fetch|network/i.test(t))return 'Could not reach the sign-in service. Check your connection and try again.';
  return 'Something went wrong. Please try again.'}

/* Google and GitHub */
$$('[data-prov]').forEach(function(b){b.addEventListener('click',function(){if(busy)return;var p=b.getAttribute('data-prov');lock(true);
  say('Opening '+(p==='google'?'Google':'GitHub')+'…');
  sb.auth.signInWithOAuth({provider:p,options:{redirectTo:location.origin+BACK}}).then(function(r){if(r.error){lock(false);say((p==='google'?'Google':'GitHub')+' sign-in could not start. Please try again.',true)}})})});

/* Sign in / Create account tabs */
$$('[data-mode]').forEach(function(b){b.addEventListener('click',function(){setMode(b.getAttribute('data-mode'))})});
$('#si-eye').addEventListener('click',function(){var p=$('#si-pw'),on=p.type==='password';p.type=on?'text':'password';this.setAttribute('aria-pressed',on?'true':'false');this.textContent=on?'Hide':'Show'});

$('#si-form').addEventListener('submit',function(e){e.preventDefault();if(busy)return;
  var email=$('#si-email').value.trim(),pw=$('#si-pw').value,name=$('#si-name-in').value.trim();lastEmail=email;
  if(mode==='up'&&pw.length<12){say('Choose a longer password: at least 12 characters.',true);return}
  if(mode==='up'&&!name){say('Add your name, so we know what to call you.',true);return}
  lock(true);say('');
  var job=mode==='up'
    ?sb.auth.signUp({email:email,password:pw,options:{data:{display_name:name.slice(0,80),bimdocs_joined:new Date().toISOString()},emailRedirectTo:location.origin+BACK}}).then(function(r){
        if(r.error)throw r.error;
        if(r.data.session&&r.data.user)return signedIn(r.data.user);
        if(r.data.user&&r.data.user.identities&&r.data.user.identities.length===0){setMode('in');say('An account with this email already exists. Sign in instead.',true);return}
        resendAt=Date.now()+60000;$('#si-vmail').textContent=email;show('verify')})
    :sb.auth.signInWithPassword({email:email,password:pw}).then(function(r){if(r.error)throw r.error;signedIn(r.data.user)});
  job.catch(function(err){var t=feedback(err);say(t,true);if(/not confirmed/.test(t)){$('#si-vmail').textContent=email;show('verify');say(t,true)}}).then(function(){lock(false)})});

/* resend the confirmation email */
$('#si-resend').addEventListener('click',function(){if(busy)return;if(Date.now()<resendAt){say('Please wait a minute before asking for another email.',true);return}
  lock(true);sb.auth.resend({type:'signup',email:lastEmail,options:{emailRedirectTo:location.origin+BACK}}).then(function(r){if(r.error)throw r.error;resendAt=Date.now()+60000;say('Sent again. Check your inbox and spam folder.')}).catch(function(e){say(feedback(e),true)}).then(function(){lock(false)})});

/* forgot password */
$('#si-forgot').addEventListener('click',function(){$('#si-femail').value=$('#si-email').value;show('forgot');say('')});
$$('[data-tostart]').forEach(function(b){b.addEventListener('click',function(){setMode('in');show('start');say('')})});
$('#si-fform').addEventListener('submit',function(e){e.preventDefault();if(busy)return;var email=$('#si-femail').value.trim();lock(true);
  sb.auth.resetPasswordForEmail(email,{redirectTo:location.origin+BACK}).then(function(r){if(r.error)throw r.error;say('If an account uses that email, a reset link is on its way. Open it on this device.')}).catch(function(e){say(feedback(e),true)}).then(function(){lock(false)})});

/* set a new password after opening the reset link */
$('#si-nform').addEventListener('submit',function(e){e.preventDefault();if(busy)return;var a=$('#si-np').value,b=$('#si-np2').value;
  if(a.length<12){say('Choose a longer password: at least 12 characters.',true);return}
  if(a!==b){say('The two passwords are different. Type the same one twice.',true);return}
  lock(true);sb.auth.updateUser({password:a}).then(function(r){if(r.error)throw r.error;recovery=false;say('Your new password is saved.');signedIn(r.data.user)}).catch(function(e){say(feedback(e),true)}).then(function(){lock(false)})});

/* sign out on this device only (bimprompts.com and other devices stay as they are) */
$('#si-out').addEventListener('click',function(){if(busy)return;lock(true);
  sb.auth.signOut({scope:'local'}).catch(function(){}).then(function(){try{localStorage.removeItem((window.bdAcct&&bdAcct.key)||'bd-auth')}catch(e){}if(window.bdAcct)bdAcct.paint();lock(false);setMode('in');show('start');say('You are signed out. Everything on bimdocs stays free to read.')})});

sb.auth.onAuthStateChange(function(ev,s){if(ev==='PASSWORD_RECOVERY'){recovery=true;show('newpw');say('')}
  else if(ev==='SIGNED_OUT'&&window.bdAcct)bdAcct.paint()});

/* first look: a link that failed, a reset link, an existing session, or the sign-in form */
setMode('in');
sb.auth.getSession().then(function(r){var s=r.data&&r.data.session;
  if(urlErr||urlCode){history.replaceState(null,'',BACK);show('start');
    say(urlErr==='access_denied'&&!/otp_expired/.test(urlCode||'')?'Sign-in was cancelled. Try again when you are ready.':'That link has expired or was already used. If you were confirming your email, try signing in. Otherwise ask for a new link.',true);return}
  if(s&&recovery){show('newpw');return}
  if(s&&s.user){sb.auth.getUser().then(function(g){if(g.data&&g.data.user)return signedIn(g.data.user);
      var e=g.error||{},net=e.name==='AuthRetryableFetchError'||/fetch|network|load failed/i.test(e.message||'');
      if(!net){sb.auth.signOut({scope:'local'}).catch(function(){}).then(function(){if(window.bdAcct)bdAcct.paint();show('start');say('Your sign-in has ended. Please sign in again.')})}
      else paintMe(s.user)})}  /* offline: show the saved account */
  else{if(window.bdAcct)bdAcct.paint();show('start')}});
})();
