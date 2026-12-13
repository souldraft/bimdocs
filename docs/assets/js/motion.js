/* bimdocs motion: written for this site. Transform and opacity only, off for reduced motion and on export pages. */
(function(){
var d=document,H=d.documentElement;
if(d.body.classList.contains('export'))return;
var RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
function $$(s,e){return [].slice.call((e||d).querySelectorAll(s))}
/* reading progress bar on pages with an article */
var art=d.querySelector('.art');
if(art){var pb=d.createElement('div');pb.className='rprog';pb.innerHTML='<i></i>';d.body.appendChild(pb);var pi=pb.firstChild,tk=0;
  var prog=function(){tk=0;var r=art.getBoundingClientRect(),h=r.height-innerHeight*.6,p=h>0?Math.min(1,Math.max(0,-r.top/h)):1;pi.style.transform='scaleX('+p.toFixed(4)+')'};
  addEventListener('scroll',function(){if(!tk){tk=1;requestAnimationFrame(prog)}},{passive:true});prog()}
if(RM||!('IntersectionObserver' in window))return;
H.classList.add('mo');
/* line rise: split big titles into words that rise in a stagger */
$$('.page-h h1,.art > h1,.sec-h h2,.four-h h2,.prose h2').forEach(function(h){
  if([].some.call(h.children,function(c){return !/^(EM|I|B|STRONG)$/.test(c.tagName)}))return;
  var i=0;h.innerHTML=h.innerHTML.split(/(\s+)/).map(function(w){if(!w.trim())return w;return '<span class="lr"><span style="--i:'+(i++)+'">'+w+'</span></span>'}).join('');
  h.classList.add('rise')});
/* blur focus on ledes and section intros */
$$('.page-h > p,.art > .lede,.sec-h p,.four-h p').forEach(function(p){p.classList.add('bf')});
/* stagger rows: tiles, discipline cards, roadmap, news */
['.grid','.dcs','.road','.news','.steps','.flist'].forEach(function(s){$$(s).forEach(function(g){[].slice.call(g.children).forEach(function(c,i){c.classList.add('st');c.style.setProperty('--i',i%8)})})});
$$('.art > section,.chap-body > section,.art > .fig,.art > .keylines').forEach(function(s){s.classList.add('st')});
/* diagrams draw their lines as they come into view */
function prepDraw(svg){$$('path,line,polyline,polygon,rect,circle,ellipse',svg).forEach(function(el){
  try{var cs=getComputedStyle(el);if(cs.stroke==='none'&&!el.getAttribute('stroke'))return;var L=el.getTotalLength?el.getTotalLength():0;if(!L||L>4000)return;
    el.style.strokeDasharray=L;el.style.strokeDashoffset=L;el.classList.add('dl')}catch(e){}});svg.classList.add('drawing')}
var io=new IntersectionObserver(function(es){es.forEach(function(e){if(!e.isIntersecting)return;var t=e.target;io.unobserve(t);
  if(t.tagName.toLowerCase()==='svg'){prepDraw(t);requestAnimationFrame(function(){requestAnimationFrame(function(){t.classList.add('drawn');setTimeout(function(){$$('.dl',t).forEach(function(el){el.style.strokeDasharray='';el.style.strokeDashoffset='';el.classList.remove('dl')})},1700)})})}
  else t.classList.add('in')})},{rootMargin:'0px 0px -6% 0px',threshold:.06});
$$('.rise,.bf,.st').forEach(function(el){io.observe(el)});
$$('.fig .sheet svg,.tile .thumb svg').forEach(function(s){io.observe(s)});
/* diagrams injected later (card of the day) */
var cd=d.getElementById('cotd');if(cd&&window.MutationObserver)new MutationObserver(function(){$$('svg',cd).forEach(function(s){if(!s.classList.contains('drawing'))io.observe(s)})}).observe(cd,{childList:true,subtree:true});
/* safety: anything still hidden after 2.5 s is shown */
setTimeout(function(){$$('.rise,.bf,.st').forEach(function(el){var r=el.getBoundingClientRect();if(r.top<innerHeight&&r.bottom>0)el.classList.add('in')})},2500);
/* backdrop word behind page headers, drifting with scroll */
var bw=$$('[data-backdrop]').map(function(h){var s=d.createElement('span');s.className='bdw';s.setAttribute('aria-hidden','true');s.textContent=h.dataset.backdrop;h.insertBefore(s,h.firstChild);return [h,s]});
if(bw.length){var bt=0;var drift=function(){bt=0;bw.forEach(function(x){var r=x[0].getBoundingClientRect();if(r.bottom<0||r.top>innerHeight)return;x[1].style.transform='translate3d('+(-(r.top-innerHeight/2)*.18).toFixed(1)+'px,0,0)'})};
  addEventListener('scroll',function(){if(!bt){bt=1;requestAnimationFrame(drift)}},{passive:true});drift()}
/* drag to scroll a horizontal strip with the mouse (the discipline cards on narrow screens) */
$$('[data-drag]').forEach(function(s){var down=0,x0=0,s0=0,moved=0;
  s.addEventListener('pointerdown',function(e){if(e.pointerType!=='mouse'||s.scrollWidth<=s.clientWidth+2)return;down=1;moved=0;x0=e.clientX;s0=s.scrollLeft;s.classList.add('dragging')});
  addEventListener('pointermove',function(e){if(!down)return;var dx=e.clientX-x0;if(Math.abs(dx)>4)moved=1;s.scrollLeft=s0-dx});
  addEventListener('pointerup',function(){down=0;s.classList.remove('dragging')});
  s.addEventListener('click',function(e){if(moved){e.preventDefault();e.stopPropagation();moved=0}},true)});
})();
