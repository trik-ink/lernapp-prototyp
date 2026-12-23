'use strict';
const $=id=>document.getElementById(id),c=$('paper'),ctx=c.getContext('2d');
const get=(k,f)=>{try{return localStorage.getItem(k)??f}catch{return f}};
const put=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
const keys=['ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÜ','abcdefghijklmnopqrstuvwxyzäöü','ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÜ','abcdefghijklmnopqrstuvwxyzäöü','0123456789','.,!?+−×÷='].map(s=>Array.from(s));
const catNames=['Buchstaben','Zahlen','Zeichen'],modeNames=['Druckschrift gross','Druckschrift klein','Schreibschrift gross','Schreibschrift klein'];
let category=0,style=0,goal='A',difficulty=Math.max(0,Math.min(2,(Number(get('schreibtest.trace.level3','1'))||1)-1)),random=get('schreibtest.order','abc')==='random';
let strokes=[],pointer=null,timer=null,advance=null,success=false,revision=0,active=false,lastPenTime=-Infinity;
const guide=$('guide');guide.checked=get('schreibtest.v2.vorlage','an')!=='aus';
const mode=()=>category===0?style:category+3;
function button(text,cb){const b=document.createElement('button');b.textContent=text;b.onclick=cb;return b}
function press(container,index){Array.from(container.children).forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)))}
function pathHTML(lines){return lines.map(l=>'M'+l.map(p=>p.map(Math.round).join(' ')).join(' L')).join(' ')}
catNames.forEach((name,i)=>$('cats').append(button(name,()=>{if(category!==i){category=i;goal=keys[mode()][0];reset();render()} })));
modeNames.forEach((name,i)=>{
 const b=button(i<2?'Druck':'Schreib',()=>{if(style!==i){const old=goal.toUpperCase();style=i;goal=i%2?old.toLowerCase():old;reset();render()}});
 b.setAttribute('aria-label',name);
 b.innerHTML='<svg aria-hidden="true" viewBox="0 0 800 800"><path d="'+pathHTML(forms[i][i%2?'a':'A'])+'" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="40" fill="none"/></svg>'+(i<2?'Druck':'Schreib');
 $('modes').append(b)
});
['ABC','Zufall'].forEach((name,i)=>$('order').append(button(name,()=>{random=!!i;put('schreibtest.order',random?'random':'abc');renderSettings()})));
levels.forEach((level,i)=>$('levels').append(button(level.name,()=>{difficulty=i;put('schreibtest.trace.level3',String(i+1));renderSettings();recheck()})));
function renderSettings(){
 press($('cats'),category);press($('modes'),style);press($('order'),random?1:0);press($('levels'),difficulty);
 $('styleSection').hidden=category!==0;$('difficulty').hidden=!guide.checked;
}
function render(){
 renderSettings();$('category').textContent=catNames[category];
 $('grid').replaceChildren();
 for(const k of keys[mode()]){
  const b=button(k,()=>{goal=k;reset();render();closeMenu()});
  b.setAttribute('aria-pressed',String(k===goal));$('grid').append(b);
 }
 $('task').textContent='Schreib '+goal;draw();
}
function paintLine(line,width,color){
 if(!line.length)return;
 ctx.strokeStyle=ctx.fillStyle=color;ctx.lineWidth=width;ctx.lineCap=ctx.lineJoin='round';
 ctx.beginPath();
 if(line.length===1||length(line)<1){ctx.arc(line[0][0],line[0][1],width/2,0,Math.PI*2);ctx.fill();return}
 ctx.moveTo(...line[0]);for(const p of line.slice(1))ctx.lineTo(...p);ctx.stroke();
}
function draw(){
 ctx.clearRect(0,0,800,800);
 for(let i=0;i<guidelines.length;i++){
  ctx.beginPath();ctx.strokeStyle=i===2?'#a8a8a8':'#dedede';ctx.lineWidth=i===2?3:2;ctx.moveTo(28,guidelines[i]);ctx.lineTo(772,guidelines[i]);ctx.stroke();
 }
 if(guide.checked)for(const line of forms[mode()][goal])paintLine(line,30,'#d4d4d4');
 for(const line of strokes)paintLine(line,20,'#222');
}
function cancelTimers(){clearTimeout(timer);clearTimeout(advance);timer=advance=null;revision++}
function releasePointer(){const old=pointer;pointer=null;if(old!==null&&c.hasPointerCapture(old))try{c.releasePointerCapture(old)}catch{}}
function reset(){
 cancelTimers();releasePointer();strokes=[];success=false;$('work').classList.remove('success');$('msg').textContent='';draw();
}
function nextKey(){
 const list=keys[mode()],i=list.indexOf(goal);
 if(!random)return list[(i+1)%list.length];
 const choice=Math.floor(Math.random()*(list.length-1));return list[choice>=i?choice+1:choice];
}
function schedule(){
 clearTimeout(timer);timer=null;if(!active||success||pointer!==null||!strokes.length)return;
 const rev=revision;timer=setTimeout(()=>{if(rev===revision&&active&&pointer===null)check()},950);
}
function check(){
 const result=evaluate(strokes,mode(),goal,guide.checked,difficulty);
 $('msg').textContent=result.hint;
 if(result.ok){
  success=true;$('work').classList.add('success');const rev=revision;
  advance=setTimeout(()=>{if(rev!==revision||!active)return;goal=nextKey();reset();render()},1500);
 }
}
function recheck(){
 // Existing ink is preserved when the user changes settings.
 cancelTimers();success=false;$('work').classList.remove('success');$('msg').textContent='';draw();schedule();
}
guide.onchange=()=>{put('schreibtest.v2.vorlage',guide.checked?'an':'aus');renderSettings();recheck()};
function addPoint(e){
 const r=c.getBoundingClientRect();if(!r.width||!r.height)return;
 const point=[Math.max(0,Math.min(800,(e.clientX-r.left)*800/r.width)),Math.max(0,Math.min(800,(e.clientY-r.top)*800/r.height))];
 const l=strokes.at(-1),last=l.at(-1);if(!last||Math.hypot(last[0]-point[0],last[1]-point[1])>.6)l.push(point);
}
c.onpointerdown=e=>{
 if(!active||success||pointer!==null||e.button!==0)return;
 if(e.pointerType==='touch'&&performance.now()-lastPenTime<400)return;
 if(e.pointerType==='pen')lastPenTime=performance.now();
 e.preventDefault();cancelTimers();pointer=e.pointerId;c.setPointerCapture(pointer);$('msg').textContent='';strokes.push([]);addPoint(e);draw();
};
c.onpointermove=e=>{if(e.pointerId!==pointer)return;for(const p of e.getCoalescedEvents?.()||[])addPoint(p);addPoint(e);draw()};
c.onpointerup=e=>{if(e.pointerId!==pointer)return;if(e.pointerType==='pen')lastPenTime=performance.now();addPoint(e);releasePointer();draw();schedule()};
c.onpointercancel=c.onlostpointercapture=e=>{if(e.pointerId!==pointer)return;releasePointer();schedule()};
$('clear').onclick=reset;
function closeMenu(){ $('panel').classList.remove('open');$('shade').hidden=true;$('menu').setAttribute('aria-expanded','false') }
$('menu').onclick=()=>{ $('panel').classList.add('open');$('shade').hidden=false;$('menu').setAttribute('aria-expanded','true') };
$('close').onclick=$('shade').onclick=closeMenu;
window.matchMedia('(max-width:740px),(max-height:500px)').addEventListener('change',closeMenu);
$('start').onclick=()=>{active=true;$('home').hidden=true;$('app').hidden=false;reset();render()};
$('exit').onclick=()=>{active=false;reset();closeMenu();$('app').hidden=true;$('home').hidden=false};
render();
if('serviceWorker' in navigator){
 const previous=navigator.serviceWorker.controller;let reloaded=false;
 navigator.serviceWorker.addEventListener('controllerchange',()=>{if(previous&&!reloaded){reloaded=true;location.reload()}});
 navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(()=>navigator.serviceWorker.ready).then(()=>{$('offline').textContent=$('homeOffline').textContent='Offline bereit'}).catch(()=>{$('offline').textContent=$('homeOffline').textContent='Offline nicht verfügbar'});
}else $('offline').textContent=$('homeOffline').textContent='Offline nicht verfügbar';
