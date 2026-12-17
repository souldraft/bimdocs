/* course page: welcome back, search inside this course, and the tile you came back from */
(function(){
  var d=document,main=d.querySelector('main.crs');if(!main)return;
  var key=main.dataset.course,ROOT=d.documentElement.dataset.root||'';
  var tiles=[].slice.call(main.querySelectorAll('.tile[data-u]'));
  /* welcome back: the last card or chapter you opened that belongs to this course */
  try{
    var bar=main.querySelector('.crs-resume'),R=JSON.parse(localStorage.getItem('bd-recent')||'[]');
    if(bar&&!sessionStorage.getItem('bd-crs-x-'+key)){
      var hit=null,tile=null;
      for(var i=0;i<R.length&&!hit;i++){for(var j=0;j<tiles.length;j++){if(R[i].u&&R[i].u.indexOf(tiles[j].dataset.u)===0){hit=R[i];tile=tiles[j];break}}}
      if(hit){
        var t=bar.querySelector('.crs-rt'),a=bar.querySelector('a');
        t.textContent='You were reading '+hit.t+(hit.k?' ('+hit.k+')':'');
        a.href=ROOT+hit.u;a.setAttribute('aria-label','Continue with '+hit.t);
        bar.hidden=false;
        bar.querySelector('.crs-x').addEventListener('click',function(){bar.hidden=true;try{sessionStorage.setItem('bd-crs-x-'+key,'1')}catch(e){}});
      }
    }
  }catch(e){}
  /* search this course: every word must appear in the series title, its label or one of its card titles */
  var q=d.getElementById('crs-q'),none=main.querySelector('.crs-none'),ph=[].slice.call(main.querySelectorAll('.crs-ph')),all=[].slice.call(main.querySelectorAll('.crs .tile'));
  function run(){
    var w=(q.value||'').toLowerCase().split(/\s+/).filter(Boolean),shown=0;
    all.forEach(function(t){var s=t.dataset.w||'',ok=w.every(function(x){return s.indexOf(x)>-1});t.hidden=!ok;if(ok){shown++;if(w.length)t.classList.add('in')}});
    ph.forEach(function(p){var any=0;[].forEach.call(p.querySelectorAll('.crs-ss'),function(ss){var n=ss.querySelectorAll('.tile:not([hidden])').length;ss.hidden=!n;any+=n});p.hidden=!any});
    if(none)none.hidden=!!shown||!w.length;
  }
  if(q){q.addEventListener('input',run);q.addEventListener('keydown',function(e){if(e.key==='Escape'){q.value='';run()}})}
})();
