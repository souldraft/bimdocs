/* course page: welcome back to the card you were reading. Searching the course is done by the site search, which opens filtered to it. */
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
})();
