/* Start here: pick a path, see its six stops with ticks, and come back to it next time */
(function(){var d=document,H=d.documentElement,K='bd-path';
var T=[].slice.call(d.querySelectorAll('.stp-t[data-path]')),P=[].slice.call(d.querySelectorAll('.stp-p'));if(!P.length)return;
H.classList.add('stp-js');
var R=d.querySelector('[data-resume]');
function learned(){try{return JSON.parse(localStorage.getItem('bd-learned')||'{}')}catch(e){return {}}}
function saved(){try{return localStorage.getItem(K)||''}catch(e){return ''}}
function still(){return H.classList.contains('mo-off')||matchMedia('(prefers-reduced-motion: reduce)').matches}
var state={};
function paint(){var l=learned();P.forEach(function(p){var li=[].slice.call(p.querySelectorAll('.stp-steps>li')),done=0,next=-1,any=0;
  li.forEach(function(x,i){var ids=x.dataset.ids.split(','),n=0;ids.forEach(function(k){if(l[k])n++});var full=n===ids.length;
    x.classList.toggle('done',full);x.classList.remove('cur');if(full)done++;if(n)any=1;
    var st=x.querySelector('[data-st]');st.textContent=full?'Learned':n?n+' of '+ids.length+' learned':'';if(!full&&next<0)next=i});
  if(next>=0)li[next].classList.add('cur');
  p.querySelector('[data-sn]').textContent=done;p.querySelector('.stp-bar i').style.width=(100*done/li.length)+'%';
  var g=p.querySelector('[data-go]'),lab;
  if(next<0){lab='Review stop 1';g.href=li[0].dataset.u}else{lab=(any?'Continue at stop ':'Start stop ')+(next+1);g.href=li[next].dataset.u}
  g.textContent=lab;state[p.dataset.path]={lab:next<0?'All 6 stops learned':lab,href:g.href,any:any,title:p.querySelector('h2').textContent};
  var t=d.querySelector('.stp-t[data-path="'+p.dataset.path+'"] [data-pl]');if(t)t.textContent=any?state[p.dataset.path].lab:'See the 6 stops'});
 resume()}
function resume(){var k=saved(),s=state[k];if(!R)return;if(!s){R.hidden=true;return}
  R.innerHTML='';var b=d.createElement('span');b.innerHTML='Your path: <b></b>';b.querySelector('b').textContent=s.title;
  var a=d.createElement('a');a.href=s.href;a.textContent=(s.lab==='All 6 stops learned'?'Review stop 1':s.lab)+' →';R.appendChild(b);R.appendChild(a);R.hidden=false}
function sel(k,scroll){var p=d.getElementById('path-'+k);if(!p)return;
  P.forEach(function(x){x.classList.toggle('on',x===p)});T.forEach(function(t){t.setAttribute('aria-current',t.dataset.path===k?'true':'false')});
  try{localStorage.setItem(K,k)}catch(e){}resume();
  if(scroll){p.scrollIntoView({behavior:still()?'auto':'smooth',block:'start'});try{p.focus({preventScroll:true})}catch(e){}}}
T.forEach(function(t){t.addEventListener('click',function(e){e.preventDefault();sel(t.dataset.path,1);try{history.replaceState(null,'','#path-'+t.dataset.path)}catch(e){}})});
[].forEach.call(d.querySelectorAll('[data-change]'),function(b){b.addEventListener('click',function(e){e.preventDefault();var g=d.getElementById('paths');g.scrollIntoView({behavior:still()?'auto':'smooth',block:'start'});
  var t=d.querySelector('.stp-t[aria-current=true]');if(t)try{t.focus({preventScroll:true})}catch(e){}})});
paint();
var m=/^#path-([a-z]+)$/.exec(location.hash);
if(m&&d.getElementById('path-'+m[1]))sel(m[1],1);else if(saved()&&d.getElementById('path-'+saved()))sel(saved(),0);
addEventListener('hashchange',function(){var h=/^#path-([a-z]+)$/.exec(location.hash);if(h&&d.getElementById('path-'+h[1]))sel(h[1],1)});
addEventListener('pageshow',function(e){if(e.persisted)paint()});
addEventListener('storage',function(e){if(e.key==='bd-learned')paint()})})();
