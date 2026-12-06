'use strict';
const dialog=document.querySelector('#lightbox'), media=document.querySelector('#media'), title=document.querySelector('#media-title');
const motion=window.matchMedia('(prefers-reduced-motion: no-preference)');
const supportsMotion=()=>motion.matches && typeof Element.prototype.animate==='function';
const ease='cubic-bezier(.22,.75,.28,1)';
let previous, closing=false, activeMediaAnim=null;
function animate(el,frames,options){return el.animate(frames,{easing:ease,fill:'both',...options});}
function cleanAnimation(a,callback){a.finished.then(()=>{callback?.();a.cancel()}).catch(()=>{});}
async function preview(src,name,isVideo=false){
 if(dialog.open)return;
 previous=document.activeElement;closing=false;media.replaceChildren();
 const element=document.createElement(isVideo?'video':'img');element.src=src;
 if(isVideo){element.controls=true;element.playsInline=true;element.autoplay=true}else element.alt=name;
 media.append(element);title.textContent=name;
 if(supportsMotion())element.style.opacity='0';
 dialog.showModal();document.body.style.overflow='hidden';
 if(!supportsMotion())return;
 try {if(!isVideo)await element.decode()}catch{}
 if(!dialog.open||closing)return;
 requestAnimationFrame(()=>{
  element.style.opacity='';
  activeMediaAnim=animate(element,[{transform:'translateY(12px) scale(.96)',opacity:0},{transform:'none',opacity:1}],{duration:380});
  cleanAnimation(activeMediaAnim);
  cleanAnimation(animate(title,[{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'none'}],{duration:320,delay:180}));
 });
}
function closePreview(){
 if(!dialog.open||closing)return;
 if(!supportsMotion()){dialog.close();return}
 closing=true;
 const el=media.querySelector('img,video');
 activeMediaAnim?.cancel();
 if(!el){dialog.close();return}
 const a=animate(el,[{transform:'none',opacity:1},{transform:'translateY(4px) scale(.99)',opacity:0}],{duration:180,easing:'ease-in'});
 a.finished.catch(()=>{}).then(()=>{a.cancel();if(dialog.open)dialog.close()});
}
document.querySelectorAll('.gallery-item').forEach(card=>{
 const name=card.querySelector('h3').textContent;card.setAttribute('aria-label','View '+name);
 const show=()=>preview(card.dataset.videoSrc||card.querySelector('img').src,name,!!card.dataset.videoSrc);
 card.addEventListener('click',show);
 card.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();show()}});
});
document.querySelectorAll('.work-photo,.moment-photo').forEach(b=>b.addEventListener('click',()=>preview(b.dataset.image,b.closest('.work-card,.moment-card').querySelector('h3').textContent,false)));
dialog.querySelector('.close').addEventListener('click',closePreview);
dialog.addEventListener('click',e=>{if(e.target===dialog)closePreview()});
dialog.addEventListener('cancel',e=>{e.preventDefault();closePreview()});
dialog.addEventListener('close',()=>{activeMediaAnim?.cancel();media.replaceChildren();document.body.style.overflow='';closing=false;previous?.focus({preventScroll:true})});

let revealObserver,photoObserver,photoResetObserver;
const cardAnimations=new Map(),photoAnimations=new Map();
function cancelCardAnimation(card){const a=cardAnimations.get(card);if(a){a.cancel();cardAnimations.delete(card)}}
function setFilter(button){
 const cards=[...document.querySelectorAll('.work-grid .work-card')];
 const next=button.dataset.filter;
 if(button.classList.contains('active'))return;
 const before=new Map(cards.filter(c=>!c.hidden).map(c=>[c,c.getBoundingClientRect()]));
 document.querySelectorAll('.filter').forEach(t=>{t.classList.toggle('active',t===button);t.setAttribute('aria-pressed',String(t===button))});
 const moving=supportsMotion();
 cards.forEach(c=>{
  cancelCardAnimation(c);cancelPhotoAnimation(c);c.classList.remove('motion-pending');
  const hide=next!=='all'&&c.dataset.category!==next;
  c.hidden=hide;
 });
 if(!moving)return;
 cards.filter(c=>!c.hidden).forEach((c,i)=>{
  const old=before.get(c),now=c.getBoundingClientRect();
  if(!old){playPhotoReveal(c,Math.min(i*65,180));return;}
  const from={transform:'translate('+(old.left-now.left)+'px,'+(old.top-now.top)+'px)',opacity:1};
  const a=animate(c,[from,{transform:'none',opacity:1}],{duration:430});
  cardAnimations.set(c,a);a.finished.then(()=>{if(cardAnimations.get(c)===a){cardAnimations.delete(c);a.cancel()}}).catch(()=>{});
 });
}
document.querySelectorAll('.filter').forEach(b=>b.addEventListener('click',()=>setFilter(b)));

function cinematicIntro(){
 const hero=document.querySelector('.hero-section');
 const stage=document.querySelector('.brand-stage');
 stage.querySelectorAll('.brand-strokes path').forEach((p,i)=>{
  const length=p.getTotalLength();
  const a=animate(p,[{strokeDasharray:length,strokeDashoffset:length,opacity:0},{strokeDasharray:length,strokeDashoffset:length*.25,opacity:1,offset:.65},{strokeDasharray:length,strokeDashoffset:0,opacity:1}],{duration:1150,delay:120+i*140});
  cleanAnimation(a);
 });
 const mark=stage.querySelector('.brand-mark');
 cleanAnimation(animate(mark,[{clipPath:'circle(0% at 50% 50%)',transform:'scale(.92)',opacity:0},{clipPath:'circle(78% at 50% 50%)',transform:'scale(1)',opacity:1}],{duration:690,delay:100}));
 // Reveal the actual logo pixels, not a second approximate heartbeat. Both masks
 // share the original embedded image's exact coordinate system, on every viewport.
 const trace=mark.querySelector('.heartbeat-reveal'),highlight=mark.querySelector('.heartbeat-highlight');
 const length=trace.getTotalLength();
 cleanAnimation(animate(trace,[{strokeDasharray:length+' '+length,strokeDashoffset:length},{strokeDasharray:length+' '+length,strokeDashoffset:0}],{duration:1000,delay:740,easing:'linear'}));
 // The subtle glow follows the revealed line, stays for 1.5 seconds, then settles.
 cleanAnimation(animate(highlight,[{strokeDasharray:length+' '+length,strokeDashoffset:length,opacity:.8},{strokeDasharray:length+' '+length,strokeDashoffset:0,opacity:.9,offset:1000/2950},{strokeDasharray:length+' '+length,strokeDashoffset:0,opacity:.9,offset:2500/2950},{strokeDasharray:length+' '+length,strokeDashoffset:0,opacity:0}],{duration:2950,delay:740,easing:'linear'}));
 document.querySelectorAll('.hero-cinzel,.hero-allura').forEach((e,i)=>{
  cleanAnimation(animate(e,[{transform:'translateY(115%) rotate(5deg)',opacity:.3},{transform:'translateY(0) rotate(0deg)',opacity:1}],{duration:980,delay:400+i*175,easing:'cubic-bezier(.16,1,.3,1)'}));
 });
 const portrait=hero.querySelector('.hero-portrait');
 if(portrait)cleanAnimation(animate(portrait,[{opacity:0,translate:'20px 0'},{opacity:1,translate:'0 0'}],{duration:1050,delay:520}));
 const entrances=[['.nav',0,-16],['.hero-kicker',80,12],['.hero-subtitle',780,20],['.hero-description',880,15],['.hero-actions',980,20],['.hero-tagline',1100,12],['.scroll-indicator',1150,10]];
 entrances.forEach(([selector,delay,y])=>{
  const e=document.querySelector(selector);
  const translate=selector==='.scroll-indicator'?{translate:'0 '+y+'px'}:{transform:'translateY('+y+'px)'};
  const finish=selector==='.scroll-indicator'?{translate:'0 0'}:{transform:'none'};
  cleanAnimation(animate(e,[{...translate,opacity:0},{...finish,opacity:1}],{duration:650,delay}));
 });
}
// An artwork enters like a framed print in a gallery. The layers move together,
// then the photograph settles at its original scale before its caption arrives.
const photoSelector='.gallery-item,.work-card,.moment-card,.editorial-card';
function cancelPhotoAnimation(card){
 const animations=photoAnimations.get(card);
 if(animations){animations.forEach(a=>a.cancel());photoAnimations.delete(card)}
}
function playPhotoReveal(card,delay=0){
 if(!supportsMotion())return;
 cancelPhotoAnimation(card);card.classList.remove('motion-pending');
 const picture=card.querySelector('img'),caption=card.querySelector('.overlay,.work-info,figcaption');
 const mobile=matchMedia('(max-width: 600px)').matches;
 const wait=mobile?Math.min(delay,65):Math.min(delay,180);
 const seq=[];
 // A readable, deliberately paced rise: enough to be seen while touch scrolling.
 seq.push(animate(card,[{opacity:.28,translate:'0 32px'},{opacity:1,translate:'0 0'}],{duration:760,delay:wait,easing:'cubic-bezier(.22,.65,.24,1)'}));
 if(picture)seq.push(animate(picture,[{scale:1.065},{scale:1}],{duration:930,delay:wait,easing:'cubic-bezier(.2,.62,.2,1)'}));
 if(caption)seq.push(animate(caption,[{opacity:.2,translate:'0 13px'},{opacity:1,translate:'0 0'}],{duration:500,delay:wait+170}));
 photoAnimations.set(card,seq);
 Promise.all(seq.map(a=>a.finished)).then(()=>{if(photoAnimations.get(card)===seq){photoAnimations.delete(card);seq.forEach(a=>a.cancel())}}).catch(()=>{});
}
function revealElement(el,delay=0){
 if(!el.classList.contains('motion-pending'))return;
 el.classList.remove('motion-pending');
 if(el.matches('.section-heading')){
  const heading=el.querySelector('h2'),children=[...el.children];
  children.forEach((child,i)=>cleanAnimation(animate(child,[{opacity:0,clipPath:'inset(0 0 100% 0)',translate:'0 22px'},{opacity:1,clipPath:'inset(0 0 0% 0)',translate:'0 0'}],{duration:700,delay:delay+i*95})));
  if(heading&&!heading.querySelector('.heading-ink')){
   const line=document.createElement('span');line.className='heading-ink';line.setAttribute('aria-hidden','true');heading.append(line);
   cleanAnimation(animate(line,[{transform:'scaleX(0)',opacity:0},{transform:'scaleX(1)',opacity:1}],{duration:700,delay:delay+270}));
  }
 }else cleanAnimation(animate(el,[{opacity:0,translate:'0 30px'},{opacity:1,translate:'0 0'}],{duration:720,delay}));
}
function scrollReveals(){
 if(!('IntersectionObserver'in window))return;
 const targets=[...document.querySelectorAll('.section-heading,.more-workshops,.moments-note,.profile-header,.bio-text,.highlights-list li,.skills-column,.footer-caption,.artist-process,.rail-heading,.connect-inner,.journey-list li,.venue,.contact-panel,.commission-banner,.review-score,.review-quote')];
 revealObserver=new IntersectionObserver(entries=>{
   const visible=entries.filter(e=>e.isIntersecting);
   visible.forEach((entry,i)=>{revealElement(entry.target,Math.min(i*90,270));revealObserver.unobserve(entry.target)});
 },{threshold:.08,rootMargin:'0px 0px 0px 0px'});
 targets.forEach(el=>{
  if(el.getBoundingClientRect().top>innerHeight+12){el.classList.add('motion-pending');revealObserver.observe(el)}
 });
 // Unlike pre-emptive reveals, this waits until the card really enters the viewport.
 // A separate, wider observation band makes the motion replay on a genuine revisit,
 // never while the user is simply nudging the scroll position on one image.
 photoObserver=new IntersectionObserver(entries=>{
  const visible=entries.filter(e=>e.isIntersecting&&e.intersectionRatio>=.10&&e.target.classList.contains('motion-pending')&&!e.target.hidden).sort((a,b)=>a.boundingClientRect.top-b.boundingClientRect.top||a.boundingClientRect.left-b.boundingClientRect.left);
  visible.forEach((entry,i)=>playPhotoReveal(entry.target,i*95));
 },{threshold:.10,rootMargin:'0px'});
 photoResetObserver=new IntersectionObserver(entries=>{
  entries.forEach(({target,isIntersecting})=>{if(!isIntersecting&&!target.hidden&&!target.contains(document.activeElement)){cancelPhotoAnimation(target);target.classList.add('motion-pending')}});
 },{threshold:0,rootMargin:'160px 0px 160px 0px'});
 document.querySelectorAll(photoSelector).forEach(card=>{
  card.classList.add('motion-pending');photoObserver.observe(card);photoResetObserver.observe(card);
 });
 document.addEventListener('focusin',e=>{
  const card=e.target.closest(photoSelector);
  if(card){card.classList.remove('motion-pending');cancelPhotoAnimation(card)}
  const target=e.target.closest('.motion-pending');if(target){revealObserver.unobserve(target);target.classList.remove('motion-pending')}
 });
}
function scrollLinked(){
 const hero=document.querySelector('.hero-section'),content=hero.querySelector('.hero-content'),bar=document.querySelector('.reading-progress span');
 let scheduled=false;
 function update(){
  scheduled=false;
  if(!motion.matches)return;
  const y=scrollY,h=hero.offsetHeight,range=document.documentElement.scrollHeight-innerHeight;
  const progress=Math.min(1,Math.max(0,y/Math.max(1,range)));
  bar.style.transform='scaleX('+progress+')';
  if(y<h){const t=Math.min(1,Math.max(0,y/h));content.style.transform='translate3d(0,'+(-t*(innerWidth<760?24:66))+'px,0)';content.style.opacity=String(1-t*(innerWidth<760?.10:.26))}

 }
 function requestUpdate(){if(!scheduled){scheduled=true;requestAnimationFrame(update)}}
 addEventListener('scroll',requestUpdate,{passive:true});addEventListener('resize',requestUpdate,{passive:true});requestUpdate();
}
function pigmentField(){
 const canvas=document.querySelector('.hero-pigments'),hero=document.querySelector('.hero-section'),ctx=canvas.getContext('2d');
 if(!ctx)return;
 let width=0,height=0,dpr=1,raf=0,shown=true,pointer={x:.5,y:.5},particles=[];
 const palette=['#b96950','#bda071','#dfab8d'];
 const rand=(n)=>{const a=Math.sin(n*127.1+2.6)*43758.5453;return a-Math.floor(a)};
 function resize(){
  width=hero.clientWidth;height=hero.clientHeight;dpr=Math.min(devicePixelRatio||1,1.8);canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);
  particles=Array.from({length:width<650?30:64},(_,i)=>({x:rand(i*4+1),y:rand(i*4+2),radius:.6+rand(i*4+3)*2.1,phase:rand(i+231)*Math.PI*2,speed:12+rand(i+80)*15,color:palette[i%3],alpha:.12+rand(i+210)*.22}));
 }
 function frame(t){
  raf=0;if(!shown||!motion.matches||document.hidden)return;
  ctx.clearRect(0,0,width,height);
  particles.forEach((p,i)=>{
   const wave=t/1000*.19+p.phase;
   const x=p.x*width+Math.cos(wave)*p.speed+(pointer.x-.5)*(p.radius*7);
   const y=p.y*height+Math.sin(wave*1.15)*p.speed+(pointer.y-.5)*(p.radius*5);
   ctx.globalAlpha=p.alpha*(.6+.4*Math.sin(wave*.7+1)**2);ctx.fillStyle=p.color;ctx.beginPath();ctx.arc(x,y,p.radius,0,Math.PI*2);ctx.fill();
   if(i%7===0){ctx.globalAlpha=p.alpha*.22;ctx.strokeStyle=p.color;ctx.beginPath();ctx.ellipse(x,y,14+p.radius*2,3,Math.sin(wave)*.8,0,Math.PI*2);ctx.stroke()}
  });
  ctx.globalAlpha=1;raf=requestAnimationFrame(frame);
 }
 function start(){if(!raf&&shown&&!document.hidden&&motion.matches)raf=requestAnimationFrame(frame)}
 resize();start();
 hero.addEventListener('pointermove',e=>{const r=hero.getBoundingClientRect();pointer={x:(e.clientX-r.left)/r.width,y:(e.clientY-r.top)/r.height}},{passive:true});
 addEventListener('resize',resize,{passive:true});
 document.addEventListener('visibilitychange',start);
 if('IntersectionObserver'in window)new IntersectionObserver(([e])=>{shown=e.isIntersecting;if(shown)start();else if(raf){cancelAnimationFrame(raf);raf=0}},{threshold:.01}).observe(hero);
}
if(supportsMotion()){
 document.body.classList.add('motion-ready');
 cinematicIntro();scrollReveals();scrollLinked();pigmentField();
 // Honour an accessibility setting changed while the page is open.
 motion.addEventListener?.('change',()=>{if(!motion.matches){document.body.classList.remove('motion-ready');document.querySelectorAll('.motion-pending').forEach(e=>e.classList.remove('motion-pending'));document.getAnimations().forEach(a=>{try{a.finish()}catch{a.cancel()}});revealObserver?.disconnect();photoObserver?.disconnect();photoResetObserver?.disconnect()}});
}

document.querySelectorAll('.editorial-photo').forEach(b=>b.addEventListener('click',()=>preview(b.dataset.image,b.dataset.title)));
document.querySelectorAll('.editorial-rail').forEach(rail=>{
 const prev=document.querySelector('[data-rail="'+rail.id+'"][data-direction="-1"]'),next=document.querySelector('[data-rail="'+rail.id+'"][data-direction="1"]');
 if(!prev||!next)return;
 const refresh=()=>{prev.disabled=rail.scrollLeft<4;next.disabled=rail.scrollLeft>=rail.scrollWidth-rail.clientWidth-5};
 const move=direction=>{
  const card=rail.firstElementChild, gap=parseFloat(getComputedStyle(rail).columnGap)||0;
  rail.scrollBy({left:direction*(card.getBoundingClientRect().width+gap),behavior:motion.matches?'smooth':'instant'});
 };
 prev.addEventListener('click',()=>move(-1));next.addEventListener('click',()=>move(1));
 rail.addEventListener('scroll',refresh,{passive:true});
 rail.addEventListener('keydown',e=>{if(e.target===rail&&(e.key==='ArrowRight'||e.key==='ArrowLeft')){e.preventDefault();move(e.key==='ArrowRight'?1:-1)}});
 addEventListener('resize',refresh,{passive:true});refresh();
});
if('IntersectionObserver'in window&&supportsMotion()){
 const impact=document.querySelector('.impact-grid');
 const statObserver=new IntersectionObserver(([entry])=>{
  if(!entry.isIntersecting)return;
  statObserver.disconnect();
  const start=performance.now(),nodes=[...impact.querySelectorAll('[data-count]')];
  function tick(now){
   if(!motion.matches){nodes.forEach(n=>n.textContent=n.dataset.count);return}
   let active=false;
   nodes.forEach((n,i)=>{
    const t=Math.max(0,Math.min(1,(now-start-i*75)/1200));
    n.textContent=String(Math.round(Number(n.dataset.count)*(1-(1-t)**3)));
    if(t<1)active=true;
   });
   if(active)requestAnimationFrame(tick);
  }
  impact.querySelectorAll('.stat').forEach((el,i)=>cleanAnimation(animate(el,[{opacity:.4,translate:'0 24px'},{opacity:1,translate:'0 0'}],{duration:660,delay:i*95})));
  requestAnimationFrame(tick);
 },{threshold:.18});
 statObserver.observe(impact);
 const journey=document.querySelector('.journey-list');
 const journeyObserver=new IntersectionObserver(([entry])=>{if(entry.isIntersecting){journey.classList.add('journey-seen');journeyObserver.disconnect()}},{threshold:.1});
 journeyObserver.observe(journey);
}
