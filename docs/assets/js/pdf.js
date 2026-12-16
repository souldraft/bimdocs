/* bimdocs PDF maker: written for this site. Loaded only when a reader asks for a PDF on an export page.
   Each A4 page is one picture (about 200 dpi): the page text is drawn into an image, so the file has no text layer.
   Pages break only between blocks (paragraphs, headings, figures, table rows, list items), never through a line,
   unless one block is taller than a page. Every page carries a light diagonal bimdocs.in mark and a footer.
   Uses html2canvas 1.4.1 and jsPDF 4.2.1 (both MIT), from assets/vendor/. */
(function(){
var d=document;
/* page geometry: millimetres on paper, CSS pixels in the layout */
var A4W=210,A4H=297,ML=14,MR=14,MT=16,MB=20,DPI=200;
var CW=720;                                  /* layout width of the text block, CSS px */
var K=(A4W-ML-MR)/CW;                         /* mm per layout px */
var PH=Math.floor((A4H-MT-MB)/K);             /* layout px that fit on one page */
var DPM=DPI/25.4;                             /* device px per mm */
var PX=Math.round(A4W*DPM),PY=Math.round(A4H*DPM);
var SC=DPM*K;                                 /* device px per layout px, about 2 */
var GAP=28;                                   /* space between two blocks that share a page */

/* blocks that must never be cut by a page break */
var ATOM='p,li,tr,h1,h2,h3,h4,h5,h6,figure,figcaption,img,svg,pre,dt,dd,blockquote,button,label,.eq,.sheet';
var HEAD=/^H[1-6]$/;

function hasText(e){for(var n=e.firstChild;n;n=n.nextSibling)if(n.nodeType===3&&/\S/.test(n.nodeValue))return true;return false}

/* a working copy of one block of the document, laid out at the PDF width, out of sight */
var CSS='.pdfstage{position:absolute!important;left:-30000px!important;top:0!important;width:'+CW+'px!important;max-width:none!important;margin:0!important;padding:0!important;background:#fff!important;color:#111}'+
  '.pdfstage>*{margin:0!important;border:0!important;border-radius:0!important;padding:0!important;max-width:none!important;width:auto!important;background:#fff!important;box-shadow:none!important;display:block!important}'+
  '.pdfstage .quiz .why{display:block}.pdfstage .quiz button.o{border:0;padding:2px 0;margin:0}'+
  '.pdfstage .tbl{overflow:visible}.pdfstage .tbl table{min-width:0!important;width:100%;table-layout:auto}'+
  '.pdfstage :is(p,li,h1,h2,h3,h4,dd,dt,td,th,a,figcaption){overflow-wrap:anywhere}'+
  '.pdfstage pre,.pdfstage code{white-space:pre-wrap;overflow-wrap:anywhere}'+
  '.pdfstage .glow,.pdfstage .noprint,.pdfstage [data-tip]::after{display:none!important}';
function addCss(){if(d.getElementById('pdfcss'))return;var s=d.createElement('style');s.id='pdfcss';s.textContent=CSS;d.head.appendChild(s)}

/* inline SVG keeps its look only if the styles from the site's CSS are written onto it */
var SVGP=['fill','stroke','stroke-width','stroke-dasharray','stroke-dashoffset','stroke-linecap','stroke-linejoin','stroke-opacity','fill-opacity','opacity','color','font-family','font-size','font-weight','font-style','text-anchor','dominant-baseline','letter-spacing','visibility','display','marker-start','marker-end'];
function fixSvg(root){[].slice.call(root.querySelectorAll('svg')).forEach(function(svg){
  var r=svg.getBoundingClientRect();if(r.width&&r.height){svg.setAttribute('width',r.width);svg.setAttribute('height',r.height)}
  [svg].concat([].slice.call(svg.querySelectorAll('*'))).forEach(function(el){var cs=getComputedStyle(el),st='';
    SVGP.forEach(function(p){var v=cs.getPropertyValue(p);if(v)st+=p+':'+v+';'});el.setAttribute('style',st+(el.getAttribute('style')||''))});
  svg.style.filter='none';svg.style.transition='none'})}

function stage(unit){var w=d.createElement('div');w.className='xdoc pdfstage';var c=unit.cloneNode(true);
  c.classList.add('only');c.removeAttribute('id');  /* inner ids stay: diagrams use them for clip paths */
  w.appendChild(c);d.body.appendChild(w);fixSvg(c);return w}

/* the places where a page may end: the top or bottom of a block, never inside one */
function measure(w){var top0=w.getBoundingClientRect().top,H=Math.ceil(w.getBoundingClientRect().height),spans=[],cand={};
  [].slice.call(w.querySelectorAll('*')).forEach(function(e){
    if(e.closest('svg')&&e.tagName.toLowerCase()!=='svg')return;
    if(!(e.matches(ATOM)||hasText(e)))return;
    var r=e.getBoundingClientRect();if(r.height<1||r.width<1)return;
    var a=r.top-top0,b=r.bottom-top0;spans.push([a,b]);cand[Math.round(a)]=1;if(!HEAD.test(e.tagName))cand[Math.round(b)]=1});
  spans.sort(function(x,y){return x[0]-y[0]});
  /* sweep: a cut at y is safe when no block that starts above y reaches below it */
  var C=[],all=Object.keys(cand).map(Number).filter(function(y){return y>0&&y<H}).sort(function(x,y){return x-y}),j=0,reach=-1;
  all.forEach(function(y){while(j<spans.length&&spans[j][0]<y-.5){if(spans[j][1]>reach)reach=spans[j][1];j++}if(reach<=y+.5)C.push(y)});
  var tops=spans.map(function(s){return s[0]});
  return {H:H,C:C,next:function(y){var best=null;for(var i=0;i<tops.length;i++){var t=tops[i];if(t>=y-.5&&(best===null||t<best))best=t}return best}}}

/* plan every page first, so each footer can say page n of N */
function plan(units){var pages=[[]],used=0,prevCover=false;
  function newPage(){pages.push([]);used=0}
  units.forEach(function(u,ui){var w=stage(u),m=measure(w);w.remove();
    var hard=prevCover||u.classList.contains('xcover')||u.classList.contains('xcard');prevCover=u.classList.contains('xcover');
    if(used>0){if(hard)newPage();else if(used+GAP<PH)used+=GAP;else newPage()}
    var s=0,guard=0;
    while(s<m.H-1&&guard++<500){var room=PH-used;
      if(m.H-s<=room){pages[pages.length-1].push({u:ui,y0:s,y1:m.H,at:used});used+=m.H-s;break}
      var lim=s+room,c=null,minFill=used>0?0:.3*PH,i;
      for(i=m.C.length-1;i>=0;i--){var y=m.C[i];if(y<=lim&&y>s+minFill){c=y;break}}
      if(c===null)for(i=m.C.length-1;i>=0;i--){var y2=m.C[i];if(y2<=lim&&y2>s+40){c=y2;break}}
      if(c===null){if(used>0){newPage();continue}c=lim}  /* one block taller than a page: cut it */
      pages[pages.length-1].push({u:ui,y0:s,y1:c,at:used});newPage();
      var n=m.next(c);s=(n!==null&&n>c&&n-c<120)?n:c}
    if(prevCover&&used>0)newPage()});
  return pages.filter(function(p){return p.length})}

/* the light diagonal mark and the footer, drawn into the page picture */
function stamp(ctx,n,N,title){ctx.save();
  var fs=Math.round(PX*.065);ctx.font='400 '+fs+'px "Instrument Serif", Georgia, "Times New Roman", serif';ctx.fillStyle='rgba(60,60,60,.07)';ctx.textBaseline='middle';ctx.textAlign='left';
  var tw=ctx.measureText('bimdocs.in').width,sx=tw+fs*1.6,sy=fs*2.7,R=Math.sqrt(PX*PX+PY*PY);
  ctx.translate(PX/2,PY/2);ctx.rotate(-32*Math.PI/180);
  for(var y=-R,row=0;y<R;y+=sy,row++)for(var x=-R+(row%2?sx/2:0);x<R;x+=sx)ctx.fillText('bimdocs.in',x,y);
  ctx.restore();ctx.save();
  var f2=Math.round(8/72*DPI);ctx.font='400 '+f2+'px Inter, Arial, sans-serif';ctx.fillStyle='#777';ctx.textAlign='center';ctx.textBaseline='middle';
  var tail=' · page '+n+' of '+N,t=title,maxW=PX-(ML+MR)*DPM;
  while(t.length>8&&ctx.measureText('bimdocs.in · '+t+tail).width>maxW)t=t.slice(0,-2);
  if(t!==title)t=t.replace(/\s+\S*$/,'')+'…';
  ctx.fillText('bimdocs.in · '+t+tail,PX/2,PY-MB*DPM/2);ctx.restore()}

function tick(){return new Promise(function(ok){setTimeout(ok,0)})}

function make(o){var btn=o.button,msg=o.msg;
  if(!window.html2canvas||!window.jspdf)return Promise.reject(new Error('load'));
  addCss();
  var main=d.querySelector('main.xdoc');
  var units=[].slice.call(main.children).filter(function(e){return e.offsetHeight>0&&!e.classList.contains('noprint')});
  if(o.one)units=[o.one];
  var title=o.one?((o.one.querySelector('h1')||{}).textContent||d.title):((d.querySelector('.xfoot')||{}).textContent||d.title).replace(/^bimdocs\.in · /,'');
  title=title.replace(/\s+/g,' ').trim();
  var parts=location.pathname.split('/').filter(function(x){return x&&x!=='index.html'}),pi=parts.lastIndexOf('print');
  var slug=(pi>0?parts[pi-1]:parts[parts.length-1]||'export');
  if(pi>1&&/^\d+$/.test(slug))slug=parts[pi-2]+'-'+slug;
  var name='bimdocs-'+slug+(o.one?'-'+o.one.id:'')+'.pdf';
  function say(t){if(btn)btn.textContent=t}
  var fonts=d.fonts?Promise.all([d.fonts.load('400 40px "Instrument Serif"'),d.fonts.load('400 16px Inter'),d.fonts.load('600 16px Inter')]).catch(function(){}).then(function(){return d.fonts.ready}):Promise.resolve();
  return fonts.then(function(){
    say('Making PDF, planning pages…');
    var pages=plan(units),N=pages.length;
    var pdf=new window.jspdf.jsPDF({orientation:'portrait',unit:'mm',format:'a4',compress:true,putOnlyUsedFonts:true});
    pdf.setProperties({title:title+' · bimdocs.in',subject:'Study notes from bimdocs.in',creator:'bimdocs.in',author:'bimdocs.in'});
    var cur=-1,w=null;
    function shot(sl){
      if(sl.u!==cur){if(w)w.remove();w=stage(units[sl.u]);cur=sl.u}
      var h=Math.max(1,Math.round(sl.y1-sl.y0));
      return window.html2canvas(w,{scale:SC,x:0,y:sl.y0,width:CW,height:h,scrollX:0,scrollY:0,backgroundColor:'#ffffff',logging:false,useCORS:true,
        ignoreElements:function(e){return e.tagName==='MAIN'||e.tagName==='SCRIPT'||(e.classList&&(e.classList.contains('xbar')||e.classList.contains('wmk')||e.classList.contains('xfoot')||e.classList.contains('toast')||e.classList.contains('modal')||e.classList.contains('noprint')||e.classList.contains('tip')))},
        onclone:function(cd){var s=cd.querySelector('.pdfstage');if(s)s.style.setProperty('left','0px','important')}})}
    var p=0;
    function page(){if(p>=N)return Promise.resolve();
      say('Making PDF, page '+(p+1)+' of '+N+'…');
      var cv=d.createElement('canvas');cv.width=PX;cv.height=PY;var ctx=cv.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,PX,PY);
      var L=pages[p],k=0;
      function next(){if(k>=L.length)return Promise.resolve();var sl=L[k++];
        return shot(sl).then(function(c){ctx.drawImage(c,Math.round(ML*DPM),Math.round(MT*DPM+sl.at*SC),c.width,c.height);c.width=c.height=0}).then(next)}
      return next().then(function(){stamp(ctx,p+1,N,title);if(p>0)pdf.addPage('a4','portrait');
        pdf.addImage(cv.toDataURL('image/jpeg',.82),'JPEG',0,0,A4W,A4H,undefined,'FAST');cv.width=cv.height=0;p++;return tick()}).then(page)}
    return page().then(function(){if(w)w.remove();say('Saving the PDF…');return pdf.save(name,{returnPromise:true})})
      .then(function(){if(msg){msg.classList.remove('err');msg.textContent='Saved '+name+', '+N+' page'+(N>1?'s':'')+' of page images.'}},
        function(e){if(w)w.remove();throw e})})}

window.bdPdf={make:make};
})();
