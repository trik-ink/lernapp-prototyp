const levels=[{name:'Leicht',px:30,coverage:.75},{name:'Mittel',px:17.5,coverage:.825},{name:'Schwer',px:10,coverage:.9}];
function bounds(lines){
 let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity;
 for(const line of lines)for(const [x,y] of line){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)}
 return {l,t,w:r-l,h:b-t};
}
function length(line){let n=0;for(let i=1;i<line.length;i++)n+=Math.hypot(line[i][0]-line[i-1][0],line[i][1]-line[i-1][1]);return n}
function sampleLine(line,step=5){
 const total=length(line);
 if(total===0)return [line[0]];
 const n=Math.ceil(total/step),out=[line[0]];let walked=0,j=1;
 for(let i=1;i<line.length;i++){
  const a=line[i-1],b=line[i],len=Math.hypot(b[0]-a[0],b[1]-a[1]);
  while(len&&j<=n&&j*total/n<=walked+len+1e-8){const t=Math.min(1,(j*total/n-walked)/len);out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);j++}
  walked+=len;
 }
 return out;
}
function describe(lines){
 const dots=[],body=[];
 for(const line of lines){const b=bounds([line]);if(Math.max(b.w,b.h)<=26&&length(line)<=90)dots.push([b.l+b.w/2,b.t+b.h/2]);else body.push(line)}
 const box=bounds(body.length?body:lines),size=Math.max(1,box.w,box.h);
 const points=body.flatMap(l=>sampleLine(l,size/35)).map(([x,y])=>[(x-box.l-box.w/2)/Math.max(box.w,size*.32),(y-box.t-box.h/2)/Math.max(box.h,size*.32)]);
 return {dots,body,box,size,points,len:body.reduce((n,l)=>n+length(l),0)};
}
function distance(a,b,r=0){
 if(!a.length||!b.length)return r?0:Infinity;
 let sum=0,hits=0;
 for(const [x,y] of a){let d=Infinity;for(const [u,v] of b){const dx=x-u,dy=y-v;d=Math.min(d,dx*dx+dy*dy)}sum+=Math.sqrt(d);if(d<=r*r+1e-6)hits++}
 return r?hits/a.length:sum/a.length;
}
function cost(a,b){
 return distance(a.points,b.points)+distance(b.points,a.points)+.07*(Math.abs(a.box.w/a.size-b.box.w/b.size)+Math.abs(a.box.h/a.size-b.box.h/b.size));
}
const refs=forms.map(set=>Object.fromEntries(Object.entries(set).map(([k,l])=>[k,describe(l)])));
const variants={A:[],M:[],H:[]};
for(const y of [.4,.5,.63])variants.H.push(describe([[[0,0],[0,580]],[[470,0],[470,580]],[[0,y*580],[470,y*580]]]));
for(const y of [.42,.62,.78])for(const [l,r] of [[0,0],[.14,.14],[.32,.32],[.36,.05],[.05,.36],[.5,.18],[.18,.5]]){
 const edge=(1-y)/2;variants.A.push(describe([[[0,580],[235,0],[470,580]],[[470*(edge-l),y*580],[470*(1-edge+r),y*580]]]));
}
for(const x of [.34,.5,.66])for(const y of [.38,.67,.97])for(const [a,b] of [[0,0],[.14,.14],[.04,.18],[.18,.04]])variants.M.push(describe([[[0,580],[500*a,0],[500*x,580*y],[500*(1-b),0],[500,580]]]));
function rightStem(a){
 const {l,t,w,h}=a.box;if(!w||!h)return false;
 for(const line of a.body){
  const run=[];
  for(const [x,y] of line){
   const u=(x-l)/w,v=(y-t)/h;
   if(u<.72){run.length=0;continue}
   run.push([u,v]);
   for(let i=run.length-2;i>=0;i--){
    const [p,q]=run[i];if(Math.abs(v-q)<.67)continue;
    if(Math.abs(u-p)<.22&&run.slice(i).every(([m,n])=>Math.abs(m-p-(n-q)*(u-p)/(v-q))<.10))return true;
    break;
   }
  }
 }return false;
}
function dotsMatch(a,b,guided,r){
 if(a.dots.length!==b.dots.length)return false;
 const dots=a.dots.slice();
 const norm=(p,z)=>guided?p:[(p[0]-z.box.l-z.box.w/2)/z.size,(p[1]-z.box.t-z.box.h/2)/z.size];
 for(const dot of b.dots){const [x,y]=norm(dot,b);const i=dots.findIndex(p=>{const [u,v]=norm(p,a);return Math.hypot(u-x,v-y)<=(guided?Math.max(18,r):.32)});if(i<0)return false;dots.splice(i,1)}
 return true;
}
function normalizedLine(line,desc){
 const {box,size}=desc;
 return sampleLine(line,size/45).map(([x,y])=>[(x-box.l-box.w/2)/Math.max(box.w,size*.32),(y-box.t-box.h/2)/Math.max(box.h,size*.32)]);
}
function hasCrossbar(a){
 const {l,t,w,h}=a.box;
 for(const line of a.body){
  const points=normalizedLine(line,a);
  for(let i=0;i<points.length;i++){
   const [x,y]=points[i];if(y<-.14||y>.36)continue;
   let lo=y,hi=y;
   for(let j=i+1;j<points.length;j++){
    const [u,v]=points[j];lo=Math.min(lo,v);hi=Math.max(hi,v);
    if(hi-lo>.17)break;
    if(Math.abs(u-x)>.26)return true;
   }
  }
 }
 return false;
}
function completeFree(a,b,mode,key){
 if(mode===0&&'AÄ'.includes(key)&&!hasCrossbar(a))return false;
 const candidates=[b,...(mode===0?variants[key]||[]:[])];
 return candidates.some(ref=>{
  const segments=ref.body.map(l=>normalizedLine(l,ref));
  return segments.every((l,i)=>{
   // Interior points unique to this stroke must be present, even when pen strokes are joined.
   const others=segments.filter((_,j)=>j!==i).flat();
   const unique=others.length?l.filter(p=>distance([p],others,.12)===0):l;
   return unique.length<3||distance(unique,a.points,.16)>=.65;
  });
 });
}
function score(a,b,mode,key){
 if(a.dots.length!==b.dots.length||!a.body.length||!b.body.length)return Infinity;
 let s=cost(a,b);
 if(mode===0)for(const v of variants[key]||[])s=Math.min(s,cost(a,v)+.006);
 if(mode===1&&'aäoö'.includes(key)){
  const stem=rightStem(a);
  if('aä'.includes(key))s+=stem?-.035:.16;
  if('oö'.includes(key)&&stem)s+=.12;
 }
 return s;
}
function evaluate(lines,mode,key,guided,diff){
 if(!lines.length)return {ok:false,hint:''};
 const a=describe(lines),b=refs[mode][key],cfg=levels[diff],radius=cfg.px*800/390;
 const fail=hint=>({ok:false,hint}),ok=()=>({ok:true,hint:'Gut gemacht!'});
 if(!b.body.length){
  return !a.body.length&&dotsMatch(a,b,guided,radius)?ok():fail('Setz einen kleinen Punkt.');
 }
 if(!a.body.length)return fail('Schreib noch ein Stück weiter.');
 if(a.dots.length!==b.dots.length)return fail(b.dots.length?'Denk auch an die Punkte.':'Versuch es noch einmal.');
 if(!dotsMatch(a,b,guided,radius))return fail('Schau noch einmal auf die Punkte.');
 if(a.size<Math.max(24,b.size*(guided ? .70 : .14)))return fail('Versuch es etwas grösser.');
 if(a.len>5*b.len*a.size/b.size)return fail('Versuch es noch einmal.');
 if(mode===1&&'aä'.includes(key)&&!rightStem(a))return fail('Ergänze den Strich rechts.');
 if(mode===1&&'oö'.includes(key)&&rightStem(a))return fail('Ich sehe eher ein a.');
 if(mode===0&&'AÄ'.includes(key)&&!hasCrossbar(a))return fail('Ergänze den Querstrich.');
 if(key==='='&&a.body.length<2)return fail('Schreib noch die zweite Linie.');
 const own=score(a,b,mode,key);
 let best=own,other=key;
 for(const [k,ref] of Object.entries(refs[mode])){
  if(k===key)continue;
  const s=score(a,ref,mode,k);
  if(s<best){best=s;other=k}
 }
 const wrong=other!==key&&best+.045<own&&best<.14;
 if(guided){
  const actual=a.body.map(l=>sampleLine(l,4)),target=b.body.map(l=>sampleLine(l,4));
  const ap=actual.flat(),bp=target.flat();
  if(distance(ap,bp,radius)<cfg.coverage)return fail(wrong?'Ich sehe eher ein '+other+'.':'Bleib noch näher an der grauen Linie.');
  if(distance(bp,ap,radius)<cfg.coverage||target.some(l=>distance(l,ap,radius)<Math.max(.6,cfg.coverage-.12)))return fail('Fahr auch den Rest der grauen Linie nach.');
  if(own>.32||wrong)return fail(wrong?'Ich sehe eher ein '+other+'.':'Versuch es noch einmal.');
 }else{
  if(wrong)return fail('Ich sehe eher ein '+other+'.');
  if(!completeFree(a,b,mode,key)||own>.235||a.len/a.size<b.len/b.size*.58)return fail('Ich bin unsicher. Versuch es noch einmal.');
 }
 return ok();
}
