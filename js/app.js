/* Assessment engine, the same file in Y3_L3_DS_EOS_V2 and V3. Built from the Y3_L2_DT_EOS_V4 engine (itself from Y1_L2_FE_EOS_V2-V4),
   extended for the Data Science question types: True/False (2 answers), MCQ (3 answers) and Arrange/Sequence (put 4 steps in order).
   bank.js holds the questions and the course words (COURSE). game.js holds everything about the theme (GAME). */
const TOTAL=QUESTIONS.length,REST_EVERY=6,PER_ILM=3;
const POINTS={"Recall/Understand":4,"Application":6,"HOTS":10};
const MAX_POINTS=QUESTIONS.reduce((sum,q)=>sum+POINTS[q.thinking],0);
const BADGES=[
 {name:"Gold",from:85,img:"badge-gold.png",line:"Superb work. You used what you know on the hardest questions too."},
 {name:"Silver",from:70,img:"badge-silver.png",line:"Strong work. You are close to the top badge."},
 {name:"Bronze",from:50,img:"badge-bronze.png",line:"Good work. You have a solid base to build on."},
 {name:"Explorer",from:0,img:"badge-explorer.svg",line:"You finished every question. A little more practice will earn the next badge."}
];
const BREATHERS=["Stretch your arms up high, then shake out your hands.","Look out of a window for ten seconds. It rests your eyes."];

/* ---------- State ---------- */
const $=id=>document.getElementById(id);
const stage=$("stage"),panel=$("panel"),nextBtn=$("nextBtn");
const still=matchMedia("(prefers-reduced-motion:reduce)");
const fresh=()=>({screen:"intro",index:0,answers:Array(TOTAL).fill(null),practised:false});
let state=fresh(),sound=true,scale=1,portrait=false,sceneH=1002;
let board=null; // the scene on screen: {kind, opts, ask, root, L}
let gate=null,gateTimers=[],locking=false,resumable=false,tried=null;
// Progress survives a page refresh in the same tab and is cleared by End.
function save(){try{sessionStorage.setItem(GAME.key,JSON.stringify(state));}catch(e){}}
function load(){try{const s=JSON.parse(sessionStorage.getItem(GAME.key));return s&&s.answers&&s.answers.length===TOTAL?s:null;}catch(e){return null;}}
function forget(){try{sessionStorage.removeItem(GAME.key);}catch(e){}}

/* ---------- Helpers ---------- */
const range=n=>Array.from({length:n},(_,i)=>i);
function esc(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function shuffle(arr,seed){let a=arr.slice(),x=(seed>>>0)||123456789;for(let i=a.length-1;i>0;i--){x=(1664525*x+1013904223)>>>0;let j=x%(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;}
const isOrder=i=>QUESTIONS[i].type==="Arrange/Sequence";
// Same order as V1: answers are shuffled with V1's seed; steps to arrange start in the bank's order, as in V1.
const order=QUESTIONS.map((q,i)=>{const o=q.options.map((v,j)=>({label:String(v).trim().replace(/^[A-C]\s*[.)]\s*/,""),k:j}));return isOrder(i)?o:shuffle(o,(i+1)*997+q.question.length);});
const skillOf=i=>Math.floor(i/PER_ILM);
const isRight=i=>{const a=state.answers[i],q=QUESTIONS[i];return isOrder(i)?Array.isArray(a)&&a.join()===q.correctOrder.join():a===q.correctIndex;};
const answer=()=>state.screen==="practice"?tried:state.answers[state.index];
function setAnswer(v){if(state.screen==="practice")tried=v;else state.answers[state.index]=v;}
const at=([x,y,w,h])=>`left:${x}px;top:${y}px;width:${w}px;height:${h}px`;
const mid=([x,y,w,h])=>[x+w/2,y+h/2];
const inside=(p,[x,y,w,h],m=0)=>p[0]>x-m&&p[0]<x+w+m&&p[1]>y-m&&p[1]<y+h+m;
const span=boxes=>{const x=Math.min(...boxes.map(b=>b[0])),y=Math.min(...boxes.map(b=>b[1]));return [x,y,Math.max(...boxes.map(b=>b[0]+b[2]))-x,Math.max(...boxes.map(b=>b[1]+b[3]))-y];};
// SQL lines in a question are shown as code. The question text itself is not changed.
const SQL=/^\s*(SELECT|FROM|WHERE|GROUP BY|ORDER BY|HAVING|LIMIT|INSERT|UPDATE|DELETE|ALTER|RENAME|CREATE|DROP)\b/;
function fmt(text){
 const out=[];let code=[];const flush=()=>{if(code.length){out.push(`<code>${code.map(esc).join("\n")}</code>`);code=[];}};
 String(text).split("\n").forEach(l=>{if(!l.trim())return;if(SQL.test(l))code.push(l.trim());else{flush();out.push(`<span class="line">${esc(l.trim())}</span>`);}});
 flush();return out.join("");
}
// An answer is shown as code only when it is SQL, not a sentence that starts with a keyword ("GROUP BY clause cannot ...").
const isCode=s=>SQL.test(s)&&/[<>=*;'()]/.test(s);

/* ---------- Sound ---------- */
let ctx=null;
function tone(freq,at,len,type="sine",vol=.13){
 const t=ctx.currentTime+at,o=ctx.createOscillator(),g=ctx.createGain();
 o.type=type;o.frequency.value=freq;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+len);
 o.connect(g).connect(ctx.destination);o.start(t);o.stop(t+len);
}
function noise(at,len,freq=3200,vol=.16){
 const n=Math.round(ctx.sampleRate*len),b=ctx.createBuffer(1,n,ctx.sampleRate),d=b.getChannelData(0),s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();
 for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.sin(Math.PI*i/n);
 f.type="bandpass";f.frequency.value=freq;g.gain.value=vol;s.buffer=b;s.connect(f).connect(g).connect(ctx.destination);s.start(ctx.currentTime+at);
}
const SFX={
 pick:()=>GAME.pickSound(),lock:()=>GAME.lockSound(),move:()=>GAME.moveSound(),
 rest:()=>[523,659,784].forEach((f,i)=>tone(f,i*.12,.5)),
 finish:()=>[392,523,659,784,1047].forEach((f,i)=>tone(f,i*.14,.8))
};
function play(name){
 if(!sound)return;
 try{ctx=ctx||new (window.AudioContext||window.webkitAudioContext)();if(ctx.state==="suspended")ctx.resume();SFX[name]();}catch(e){}
}
function music(on){
 const p=$("bgm");
 if(!on||!sound){p.pause();return;}
 p.volume=.16;const r=p.play();if(r&&r.catch)r.catch(()=>{});
}
function soundLabel(){$("soundBtn").textContent=`Sound: ${sound?"On":"Off"}`;$("soundBtn").setAttribute("aria-pressed",sound);}

/* ---------- The scene ----------
   One drawing used for questions, for practice, for the Help film and for the intro walkthrough.
   GAME.layout(P,H,{n,kind}) gives every part as [left,top,width,height]. kind is "pick" (choose one of n answers) or "order" (put n steps in order). */
function sceneHtml({P,H,ilm,ask,opts,done,mini,kind="pick"}){
 const n=opts.length,L=GAME.layout(P,H,{n,kind}),tab=mini?'tabindex="-1"':"";
 const items=kind==="order"
  ?opts.map((o,pos)=>`<div class="row" data-k="${o.k}" style="${at(L.tiles[pos])}">${GAME.row}<span class="num">${pos+1}</span><span class="face ${isCode(o.label)?"code":""}"><span>${esc(o.label)}</span></span>
     <span class="moves"><button type="button" class="up" ${tab} aria-label="Move up: ${esc(o.label)}">${GAME.arrow}</button><button type="button" class="down" ${tab} aria-label="Move down: ${esc(o.label)}">${GAME.arrow}</button></span></div>`).join("")
  :opts.map((o,i)=>`<button type="button" class="opt" ${tab} data-k="${o.k}" aria-pressed="false" style="${at(L.tiles[i])}">${GAME.tile}<span class="face ${isCode(o.label)?"code":""}"><span>${esc(o.label)}</span></span></button>`).join("");
 return `<div class="scene ${P?"tall":"flat"} ${kind} n${n}" style="width:${P?1080:1440}px;height:${H}px">${GAME.back(L,Math.min(2,Math.floor(done/REST_EVERY)),done,kind)}
  <div class="ask" style="${at(L.ask)}"><p class="ilm">${esc(ilm)}</p><p class="q"><span>${fmt(ask)}</span></p></div>
  <p class="how" style="${at(L.how)}">${GAME.how[kind]}</p>
  <div class="progress" style="${at(L.progress)}" role="img" aria-label="${done} of ${TOTAL} questions done">${GAME.progress(done)}</div>
  ${L.box?`<div class="box" style="${at(L.box)}"></div>`:""}
  ${items}
  <div class="lockslot" style="${at(L.lock)}">${mini?`<span class="primary">${GAME.lock}</span>`:""}</div></div>`;
}
// Sets the largest size at which the words fit, the same for every element in the list.
function shrink(els,max,min=20){
 const fits=e=>{const i=e.firstElementChild,c=getComputedStyle(e);return i.offsetHeight<=e.clientHeight-parseFloat(c.paddingTop)-parseFloat(c.paddingBottom)&&Math.max(i.offsetWidth,i.scrollWidth)<=e.clientWidth-parseFloat(c.paddingLeft)-parseFloat(c.paddingRight)+1;};
 for(let s=max;s>=min;s-=2){els.forEach(e=>{e.style.fontSize=s+"px";});if(els.every(fits))return;}
}
function fitScene(root){
 const t=root.classList.contains("tall")?1:0;
 shrink([root.querySelector(".q")],GAME.size.q[t],26);
 if(root.classList.contains("order"))shrink([...root.querySelectorAll(".row .face")],GAME.size.row[t],18);
 else shrink([...root.querySelectorAll(".opt .face")],GAME.size.opt[t],18);
}
function paint(root,opts,k){
 const o=opts.find(x=>x.k===k),box=root.querySelector(".box");
 root.querySelectorAll(".opt:not(.flyer)").forEach(b=>{const on=+b.dataset.k===k;b.classList.remove("held");b.style.transform="";b.classList.toggle("on",on);b.setAttribute("aria-pressed",on);});
 root.classList.remove("over");root.classList.toggle("answered",!!o);
 if(!box)return;
 box.className=`box ${o?"full":"empty"}`;box.innerHTML=`<span>${o?esc(o.label):GAME.boxLabel}</span>`;
 if(o)shrink([box],GAME.size.box[root.classList.contains("tall")?1:0],18);else box.style.fontSize="";
}
// Puts the steps where their place in the order says, numbers them and sets the arrows. The row being dragged stays where the finger is.
function placeRows(root,L,seq,held){
 seq.forEach((k,pos)=>{
  const r=root.querySelector(`.row[data-k="${k}"]`);if(!r)return;
  const [x,y,w,h]=L.tiles[pos];r.querySelector(".num").textContent=pos+1;
  if(r!==held){r.style.left=x+"px";r.style.top=y+"px";}r.style.width=w+"px";r.style.height=h+"px";
  const b=r.querySelectorAll(".moves button");b[0].disabled=pos===0;b[1].disabled=pos===seq.length-1;
 });
 root.classList.add("answered");
}
// A tapped answer makes the trip by itself.
function fly(root,L,k){
 const b=root.querySelector(`.opt[data-k="${k}"]`),box=root.querySelector(".box");if(!b||!box)return;
 const c=b.cloneNode(true),[x,y]=mid([b.offsetLeft,b.offsetTop,b.offsetWidth,b.offsetHeight]),[u,v]=mid(L.box);
 c.classList.remove("on");c.classList.add("flyer");c.tabIndex=-1;c.setAttribute("aria-hidden","true");root.appendChild(c);box.classList.add("late");
 c.animate([{transform:"none"},{transform:`translate(${u-x}px,${v-y}px) scale(.5)`,opacity:.3}],{duration:320,easing:"ease-in"}).onfinish=()=>c.remove();
}

/* ---------- Screens ---------- */
function show(screen,html,{button,enabled=true}){
 gateTimers.forEach(clearTimeout);gateTimers=[];gate=null;board=null;walk.stop();
 const play=screen==="question"||screen==="practice";
 $("nextHome").appendChild(nextBtn); // it lives in the scene during questions
 state.screen=screen;stage.dataset.screen=screen;
 panel.innerHTML=html;panel.scrollTop=0;
 nextBtn.hidden=!button;nextBtn.textContent=button||"";nextBtn.disabled=!enabled;
 $("restartBtn").hidden=!(screen==="intro"&&resumable);
 $("count").textContent=screen==="question"?`Question ${state.index+1} of ${TOTAL}`:screen==="practice"?"Practice, not marked":"";
 if(!play){const h=panel.querySelector("h1");if(h){h.tabIndex=-1;h.focus({preventScroll:true});}}
}
const steps=now=>`<div class="steps">${range(3).map(n=>`<figure class="${n===now?"now":""}">${GAME.art(n)}<figcaption>${GAME.stages[n]}</figcaption></figure>`).join("")}</div>`;
function intro(){
 const back=resumable;
 show("intro",`<div class="split"><div class="words"><div><h2>End of Skill Assessment</h2><h1>${GAME.title}</h1></div>
  <p class="lead">${back?`Welcome back! Your place is saved. ${state.index<TOTAL?`You are on question ${state.index+1}.`:"All your answers are in."}`:COURSE.intro}</p>
  ${back?"":`<p class="lead"><b>18 questions, about 20 minutes.</b> ${GAME.lead}</p>`}</div>${walk.html()}</div>`,{button:back?"Continue":GAME.start});
 walk.ready();
}
function drawBoard(){
 const focus=document.activeElement===nextBtn;
 $("nextHome").appendChild(nextBtn);
 panel.innerHTML=sceneHtml({P:portrait,H:sceneH,...board});
 board.root=panel.firstElementChild;board.L=GAME.layout(portrait,sceneH,{n:board.opts.length,kind:board.kind});
 board.root.querySelector(".lockslot").appendChild(nextBtn);if(focus)nextBtn.focus();
 if(gate){board.root.classList.add("reading");board.root.appendChild(gate);placeGate();}
 fitScene(board.root);listen(board.root);repaint();
}
function repaint(){
 if(!board)return;
 if(board.kind==="order"){if(answer())placeRows(board.root,board.L,answer());}else paint(board.root,board.opts,answer());
 nextBtn.disabled=answer()===null||locking||!!gate;
}
function practice(){
 tried=null;locking=false;
 show("practice","",{button:GAME.lock,enabled:false});
 board={kind:"pick",opts:GAME.practice.map((label,k)=>({label,k})),ilm:"Practice",ask:GAME.practiceAsk,done:0};
 drawBoard();
 const f=document.createElement("i"),t=board.L.tiles[0],[x,y]=mid(t);
 f.className="finger guide";f.style.offsetPath=`path("M${x} ${y+130}v-130")`;
 board.root.appendChild(f);
}
function question(){
 const i=state.index,q=QUESTIONS[i],kind=isOrder(i)?"order":"pick";
 locking=false;state.answers[i]=kind==="order"?order[i].map(o=>o.k):null; // as in V1, the starting order already counts as an answer
 show("question","",{button:GAME.lock,enabled:false});
 board={kind,opts:order[i],ilm:ILM_NAMES[skillOf(i)],ask:q.question.trim(),done:i};
 // Reading time matches V1: 5 seconds for one line, 8 for more. A quick reader can skip after 2.
 gate=document.createElement("div");gate.className="gate";
 gate.innerHTML='<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="15.9"/><circle class="fill" cx="20" cy="20" r="15.9"/></svg><p>Read the question first. Answers are on their way.</p><button type="button" id="gateBtn" disabled>I’ve read it</button>';
 drawBoard();save();
 const p=board.root.querySelector(".q"),wait=Math.round(p.firstElementChild.offsetHeight/parseFloat(getComputedStyle(p).lineHeight))>1?8000:5000;
 gate.querySelector(".fill").animate([{strokeDashoffset:100},{strokeDashoffset:0}],{duration:wait,fill:"forwards"});
 gateTimers=[setTimeout(()=>{$("gateBtn").disabled=false;},2000),setTimeout(openGate,wait)];
 $("gateBtn").onclick=openGate;
 p.tabIndex=-1;p.focus({preventScroll:true});
}
function placeGate(){const [x,y,w,h]=span(board.L.tiles);gate.style.cssText=`left:${x+w/2}px;top:${y+h/2}px`;}
function openGate(){
 if(!gate)return;
 gateTimers.forEach(clearTimeout);gateTimers=[];gate.remove();gate=null;board.root.classList.remove("reading");repaint();
}

/* ---------- Answering ---------- */
function choose(k,byTap){
 if(gate||locking||!board)return;
 setAnswer(k);
 if(k!==null)board.root.querySelector(".guide")?.remove();
 play("pick");repaint();
 if(byTap&&k!==null&&!still.matches)fly(board.root,board.L,k);
}
const tap=k=>choose(answer()===k?null:k,true); // tapping the chosen answer again takes it back
// Moves a step to a new place in the order.
function reorder(k,to){
 const seq=answer().filter(x=>x!==k);seq.splice(Math.max(0,Math.min(seq.length,to)),0,k);
 setAnswer(seq);play("move");return seq;
}
// Pointer events, so dragging works with a finger, a pen and a mouse.
function listen(b){
 const pos=e=>{const r=b.getBoundingClientRect();return [(e.clientX-r.left)/scale,(e.clientY-r.top)/scale];};
 if(board.kind==="order"){
  let s=null;
  b.onpointerdown=e=>{
   const r=e.target.closest(".row");if(e.button||locking||gate||s||!r||e.target.closest(".moves"))return;
   s={id:e.pointerId,from:pos(e),el:r,k:+r.dataset.k,top:parseFloat(r.style.top),moved:false};
  };
  b.onpointermove=e=>{
   if(!s||e.pointerId!==s.id)return;
   if(e.pointerType==="mouse"&&!e.buttons){s.el.classList.remove("held");s=null;repaint();return;}
   const dy=pos(e)[1]-s.from[1];
   if(!s.moved){if(Math.abs(dy)<8)return;s.moved=true;s.el.classList.add("held");try{b.setPointerCapture(s.id);}catch(x){}}
   const T=board.L.tiles,top=Math.max(T[0][1]-20,Math.min(T[T.length-1][1]+20,s.top+dy));s.el.style.top=top+"px";
   const c=top+s.el.offsetHeight/2,to=T.reduce((best,t,i)=>Math.abs(mid(t)[1]-c)<Math.abs(mid(T[best])[1]-c)?i:best,0);
   if(answer().indexOf(s.k)!==to)placeRows(board.root,board.L,reorder(s.k,to),s.el);
  };
  const end=e=>{if(!s||e.pointerId!==s.id)return;s.el.classList.remove("held");s=null;repaint();};
  b.onpointerup=end;b.onpointercancel=end;
  b.onclick=e=>{
   const m=e.target.closest(".moves button");if(!m||locking||gate)return;
   const r=m.closest(".row"),k=+r.dataset.k,p=answer().indexOf(k),up=m.classList.contains("up");
   reorder(k,p+(up?-1:1));repaint();
   if(m.disabled)r.querySelector(up?".down":".up").focus();
  };
  return;
 }
 b.onpointerdown=b.onpointermove=b.onpointerup=b.onpointercancel=null;
 b.onclick=e=>{const o=e.target.closest(".opt");if(o)tap(+o.dataset.k);};
}
// Locking looks the same for every answer.
function lock(){
 if(locking||answer()===null)return;
 locking=true;nextBtn.disabled=true;play("lock");
 const real=state.screen==="question";
 board.root.classList.add("locked");board.root.querySelector(".progress").innerHTML=GAME.progress(real?state.index+1:0,real);
 setTimeout(()=>{
  if(!real){state.practised=true;question();return;}
  state.index++;if(state.index>=TOTAL)confirmSubmit();else if(state.index%REST_EVERY===0)rest(state.index/REST_EVERY);else question();save();
 },still.matches?0:1000);
}
function rest(n){
 const r=GAME.rests[n-1],done=n*REST_EVERY;
 show("rest",`<div class="split"><div class="words"><h1>${r.title}</h1><p class="lead"><b>${done} done, ${TOTAL-done} to go.</b> ${r.line}</p><p class="lead"><b>Take a breather.</b> ${BREATHERS[n-1]}</p></div>${steps(n-1)}</div>`,{button:r.go});
 play("rest");
}
function confirmSubmit(){
 show("confirm",`<div class="split"><div class="words"><h1>Ready to submit?</h1><p class="lead"><b>${GAME.done}</b> You have answered all ${TOTAL} questions.</p><p class="lead">Once you submit, your answers are final. Next you will see your rank points and your badge.</p></div>${steps(2)}</div>`,{button:"Submit answers"});
 save();
}

/* ---------- Result ---------- */
function score(){
 const levels=Object.keys(POINTS).map(name=>({name,p:0,max:0})),ilms=ILM_NAMES.map(name=>({name,p:0,max:0,marks:[]}));
 let points=0,correct=0;
 QUESTIONS.forEach((q,i)=>{
  const worth=POINTS[q.thinking],l=levels.find(v=>v.name===q.thinking),m=ilms[skillOf(i)],ok=isRight(i);
  l.max+=worth;m.max+=worth;m.marks.push(ok);
  if(ok){points+=worth;correct++;l.p+=worth;m.p+=worth;}
 });
 const pct=Math.round(points/MAX_POINTS*1000)/10;
 return {levels,ilms,points,correct,pct,badge:BADGES.find(b=>pct>=b.from)};
}
function report(celebrate){
 const r=score(),up=BADGES[BADGES.indexOf(r.badge)-1];
 const need=up?Math.ceil(up.from/100*MAX_POINTS-1e-9)-r.points:0;
 const weak=r.ilms.filter(v=>v.p<v.max).sort((a,b)=>a.p/a.max-b.p/b.max).slice(0,2);
 show("report",`<div class="r-top"><img class="r-badge" src="img/${r.badge.img}" alt="">
   <div><h1>${r.badge.name} badge</h1>
    <p class="r-figs"><span><b id="points">${r.points}</b> of ${MAX_POINTS} rank points</span><span><b>${r.pct.toFixed(1)}%</b></span><span><b>${r.correct}</b> of ${TOTAL} correct</span></p>
    <div class="ladder"><div class="bar"><i style="width:${r.pct}%"></i></div>${BADGES.filter(b=>b.from).map(b=>`<div class="rung" style="left:${b.from}%"><span>${b.name} <em>${b.from}%</em></span></div>`).join("")}</div>
   </div></div>
  <div class="r-body">
   <div><h3>Results by ILM</h3><div class="sheet">${r.ilms.map(v=>`<div class="skill"><span>${esc(v.name)}</span><div class="marks" role="img" aria-label="${v.marks.filter(Boolean).length} of ${v.marks.length} correct">${v.marks.map(ok=>`<i class="mark ${ok?"ok":""}">${ok?'<svg viewBox="0 0 40 40"><path d="M9 21l8 8 14-17"/></svg>':""}</i>`).join("")}</div><b>${v.p}/${v.max}</b></div>`).join("")}</div></div>
   <div class="r-side"><div><h3>Results by thinking level</h3>${r.levels.map(v=>`<div class="level"><span>${esc(v.name)}</span><div class="bar"><i style="width:${v.p/v.max*100}%"></i></div><b>${v.p}/${v.max}</b></div>`).join("")}</div>
    <p class="next-up">${r.badge.line}${up?` ${need} more ${need===1?"point":"points"} would earn ${up.name}.`:""}${weak.length?` <strong>Practise next:</strong> ${weak.map(v=>esc(v.name)).join("; ")}.`:" You earned every point!"}</p></div>
  </div>`,{button:"End"});
 save();
 if(!celebrate)return;
 play("finish");
 if(!still.matches){const t0=performance.now();(function tick(now){const el=$("points");if(!el)return;const k=Math.min(1,Math.max(0,(now-t0)/1200));el.textContent=Math.round(r.points*k);if(k<1)requestAnimationFrame(tick);})(t0);}
}
function finish(){
 music(false);
 show("end",`<div class="split"><div class="words"><h1>${COURSE.endTitle}</h1>${COURSE.outro.map(p=>`<p class="lead">${p}</p>`).join("")}<p class="lead"><b>You can close this page now.</b></p></div>${steps(2)}</div>`,{button:""});
 forget();
}

/* ---------- Help: a film of the real screen in small ---------- */
const film={run:0,
 async play(){
  const me=++this.run,host=$("film"),P=innerWidth<600&&innerHeight>innerWidth,H=P?1710:1002,W=P?1080:1440;
  const room=$("helpDialog").clientWidth-2*parseFloat(getComputedStyle($("helpDialog")).paddingLeft);
  let z=Math.min(room/W,Math.max(150,innerHeight-(P?330:250))/H);
  const size=()=>{host.style.width=W*z+"px";host.style.height=H*z+"px";};size();
  // Long step texts can push the dialog past the screen; its scroll bar then makes it too narrow. Shrink the film until neither happens.
  for(let n=0,d=$("helpDialog");n<4;n++){const over=d.scrollHeight-d.clientHeight,wide=d.scrollWidth-d.clientWidth;if(over<=0&&wide<=0)break;z=Math.max(150/H,Math.min((H*z-Math.max(0,over)-4)/H,(W*z-Math.max(0,wide)-4)/W));size();}
  const opts=GAME.practice.map((label,k)=>({label,k})),L=GAME.layout(P,H,{n:3,kind:"pick"});
  const wait=ms=>new Promise((ok,stop)=>setTimeout(()=>me===this.run?ok():stop("stopped"),ms));
  const say=n=>[...$("filmSteps").children].forEach((li,i)=>li.classList.toggle("now",i===n));
  try{for(;;){
   host.innerHTML=sceneHtml({P,H,ilm:"",ask:GAME.practiceAsk,opts,done:2,mini:true});
   const root=host.firstElementChild;
   root.style.transform=`scale(${z})`;fitScene(root);paint(root,opts,null);
   const f=document.createElement("i");f.className="finger";root.appendChild(f);
   const go=async([x,y],ms)=>{f.style.transition=`left ${ms}ms ease-in-out,top ${ms}ms ease-in-out,scale .15s`;f.style.left=x+"px";f.style.top=y+"px";await wait(ms+40);};
   const press=async()=>{f.classList.add("down");await wait(180);},up=()=>f.classList.remove("down");
   const hot=n=>GAME.hot(L.tiles[n]);
   say(0);f.style.left=hot(0)[0]+"px";f.style.top=hot(0)[1]+170+"px";await wait(400);await go(hot(0),500);await press();
   paint(root,opts,0);if(L.box)fly(root,L,0);up();await wait(1100);
   say(1);await go(hot(2),800);await press();paint(root,opts,2);if(L.box)fly(root,L,2);up();await wait(1200);
   say(2);await go(mid(L.lock),700);await press();root.classList.add("locked");root.querySelector(".progress").innerHTML=GAME.progress(3,true);up();await wait(1900);
  }}catch(e){if(e!=="stopped")throw e;}
 },
 stop(){this.run++;$("film").innerHTML="";}
};
$("filmSteps").innerHTML=GAME.help.map(t=>`<li>${t}</li>`).join("");
$("helpNote").textContent=GAME.helpNote;

/* ---------- Intro walkthrough: a short film of the game with captions and a recorded voice ----------
   Each part of GAME.walk shows a picture (drawn at scene size, 1440 x 1002, then scaled to the player), shows its caption
   and plays its recorded voice (audio/walk-N.wav). If a recording cannot play, the browser reads the caption aloud
   (speechSynthesis); with Sound off or the voice off, the captions still play, timed by their length.
   Browsers only allow sound after a click, so the film waits for Play. */
const WALK_W=1440,WALK_H=1002,ICON_PLAY='<svg viewBox="0 0 40 40" aria-hidden="true"><path class="i-play" d="M13 8l20 12-20 12z"/><path class="i-pause" d="M11 9h7v22h-7zM22 9h7v22h-7z"/></svg>';
const walk={run:0,at:0,playing:false,done:false,voice:true,z:.4,obs:null,
 opts:GAME.practice.map((label,k)=>({label,k})),
 html(){
  return `<div class="walk"><div class="walk-screen"><p class="walk-tag">${GAME.walkTitle}</p><div class="walk-view" id="walkView" aria-hidden="true"></div>
    <button type="button" class="walk-big" id="walkBig"><span class="walk-round">${ICON_PLAY}</span><span class="walk-say" id="walkBigText">Watch how it works</span></button></div>
   <p class="walk-cap" id="walkCap"></p>
   <div class="walk-bar"><button type="button" class="walk-btn" id="walkPlay" aria-label="Play the walkthrough">${ICON_PLAY}</button>
    <ol class="walk-parts" style="--parts:${GAME.walk.length}">${GAME.walk.map((c,i)=>`<li><button type="button" data-i="${i}" aria-label="Part ${i+1} of ${GAME.walk.length}: ${esc(c.title)}"><i><b></b></i><span>${esc(c.title)}</span></button></li>`).join("")}</ol>
    <button type="button" class="walk-btn walk-voice" id="walkVoice"><svg viewBox="0 0 40 40" aria-hidden="true"><path class="spk" d="M5 15h7l9-7v24l-9-7H5z"/><path class="wave" d="M26 14a8 8 0 0 1 0 12M30 9a15 15 0 0 1 0 22"/><path class="mute" d="M26 15l10 10M36 15l-10 10"/></svg></button></div></div>`;
 },
 ready(){
  const v=$("walkView");if(!v)return;
  this.at=0;this.playing=false;this.done=false;this.size();
  this.obs=new ResizeObserver(()=>this.zoom());this.obs.observe(v);
  $("walkBig").onclick=()=>this.play(this.done?0:this.at);
  $("walkPlay").onclick=()=>this.playing?this.pause():this.play(this.done?0:this.at);
  document.querySelectorAll(".walk-parts button").forEach(b=>b.onclick=()=>this.play(+b.dataset.i));
  $("walkVoice").onclick=()=>{if(!sound){sound=true;soundLabel();this.voice=true;}else{this.voice=!this.voice;if(!this.voice)this.hush();}this.voiceLabel();};
  this.voiceLabel();
  // The poster: the first picture and caption, under the big Play button.
  this.bar(0,false);this.caption(GAME.walk[0].say);this.pics[GAME.walk[0].show].call(this,v,()=>new Promise(()=>{}));this.ui();
 },
 canSpeak(){return sound&&this.voice&&"speechSynthesis" in window;},
 voiceLabel(){const b=$("walkVoice");if(!b)return;const on=sound&&this.voice;b.setAttribute("aria-pressed",on);b.setAttribute("aria-label",on?"Voice on. Turn the voice off":"Voice off. Turn the voice on");b.title=on?"Voice on":"Voice off";},
 hush(){if("speechSynthesis" in window)speechSynthesis.cancel();if(this.audio){this.audio.pause();this.audio=null;}if(this.endRec)this.endRec(true);},
 // Plays the recorded voice of a part. Resolves true when it ends, false if the file cannot be played.
 record(src,text,me){
  return new Promise(ok=>{
   const a=new Audio(src);this.audio=a;let over=false;
   const end=r=>{if(over)return;over=true;clearTimeout(t);a.onended=a.onerror=a.ontimeupdate=a.onloadedmetadata=null;if(this.endRec===end)this.endRec=null;if(this.audio===a)this.audio=null;ok(r);};
   this.endRec=end;
   const t=setTimeout(()=>end(!a.currentTime?false:true),60000);
   a.onloadedmetadata=()=>{if(me===this.run&&isFinite(a.duration))this.bar(this.at,true,a.duration*1000+700);};
   // The highlight follows the recording by its share of the text, roughly word by word.
   a.ontimeupdate=()=>{if(me===this.run&&a.duration)this.mark(Math.floor(text.length*Math.min(1,a.currentTime/(a.duration*.96))));};
   a.onended=()=>end(true);a.onerror=()=>end(false);
   const p=a.play();if(p&&p.catch)p.catch(()=>end(false));
  });
 },
 pickVoice(){
  const all=speechSynthesis.getVoices().filter(v=>/^en/i.test(v.lang));
  const rank=v=>(v.localService?8:0)+(/en[-_]GB/i.test(v.lang)?3:/en[-_]IN/i.test(v.lang)?2:/en[-_]US/i.test(v.lang)?1:0)+(/natural|zira|hazel|susan|heera|sonia|libby/i.test(v.name)?1:0);
  return all.sort((a,b)=>rank(b)-rank(a))[0]||null;
 },
 // Resolves when the voice finishes, or after a time that fits the length of the text.
 async say(text,me,src){
  if(src&&sound&&this.voice){const played=await this.record(src,text,me);this.mark(-1);if(played||me!==this.run)return;}
  const guess=text.split(/\s+/).length*390+500;
  return new Promise(ok=>{
   let over=false,t=0;const end=()=>{if(over)return;over=true;clearTimeout(t);if(me===this.run)this.mark(-1);ok();};
   if(!this.canSpeak()){t=setTimeout(end,guess);return;}
   t=setTimeout(end,guess*2+4000); // in case the browser never says it has finished
   const u=new SpeechSynthesisUtterance(text),v=this.pickVoice();
   if(v){u.voice=v;u.lang=v.lang;}else u.lang="en-GB";
   u.rate=.95;u.onend=u.onerror=end;
   u.onboundary=e=>{if(me===this.run&&e.name!=="sentence")this.mark(e.charIndex);};
   speechSynthesis.cancel();speechSynthesis.speak(u);
  });
 },
 caption(text){let c=0;$("walkCap").innerHTML=text.split(" ").map(w=>{const s=`<span data-c="${c}">${esc(w)}</span>`;c+=w.length+1;return s;}).join(" ");},
 mark(ci){let last=null;document.querySelectorAll("#walkCap span").forEach(s=>{s.classList.remove("now");if(ci>=0&&+s.dataset.c<=ci)last=s;});if(last)last.classList.add("now");},
 bar(i,running,ms){
  document.querySelectorAll(".walk-parts li").forEach((li,j)=>{
   const b=li.querySelector("b");li.classList.toggle("now",j===i);
   b.style.transition="none";b.style.width=j<i?"100%":"0%";
   if(j===i&&running){b.offsetWidth;b.style.transition=`width ${ms}ms linear`;b.style.width="100%";}
  });
 },
 ui(){
  const w=document.querySelector(".walk");if(!w)return;
  w.classList.toggle("playing",this.playing);
  $("walkPlay").setAttribute("aria-label",this.playing?"Pause the walkthrough":"Play the walkthrough");
  $("walkBig").hidden=this.playing;
  $("walkBigText").textContent=this.done?"Watch again":this.started?"Carry on watching":"Watch how it works";
 },
 // The player takes the room the intro words leave: on a short portrait screen its picture gets smaller (the caption keeps its width).
 size(){
  const w=document.querySelector(".walk-screen");if(!w)return;
  w.style.width="";w.style.margin="";
  for(let px=w.offsetWidth;px>380&&panel.scrollHeight>panel.clientHeight;px-=20){w.style.width=px-20+"px";w.style.margin="0 auto";}
 },
 zoom(){const v=$("walkView");if(!v)return;this.z=v.clientWidth/WALK_W;const c=v.firstElementChild;if(c)c.style.transform=`scale(${this.z})`;},
 async play(from){
  if(!$("walkView"))return;
  this.hush();this.playing=true;this.done=false;this.started=true;this.ui();
  try{
   for(let i=from;i<GAME.walk.length;i++){
    const me=++this.run,c=GAME.walk[i];this.at=i;
    const wait=ms=>new Promise((ok,no)=>setTimeout(()=>me===this.run?ok():no("stopped"),ms));
    this.bar(i,true,c.say.split(/\s+/).length*390+1200);this.caption(c.say);
    await Promise.all([this.say(c.say,me,c.audio),this.pics[c.show].call(this,$("walkView"),wait)]);
    await wait(700);
   }
   this.playing=false;this.done=true;this.at=0;this.bar(GAME.walk.length,false);this.ui();
  }catch(e){if(e!=="stopped")throw e;}
 },
 pause(){
  if(!this.playing)return;
  this.run++;this.hush();this.playing=false;
  const b=document.querySelector(".walk-parts .now b");if(b){b.style.width=getComputedStyle(b).width;b.style.transition="none";}
  this.ui();
 },
 stop(){this.run++;this.playing=false;this.started=false;this.hush();if(this.obs){this.obs.disconnect();this.obs=null;}},
 /* The pictures. Each draws into the player and runs its moves with wait(). */
 card(v,cls,html){v.innerHTML=`<div class="wcard ${cls}">${html}</div>`;this.zoom();return v.firstElementChild;},
 scene(v,done,kind="pick"){
  const opts=kind==="order"?GAME.walkOrder.steps.map((label,k)=>({label,k})):this.opts;
  v.innerHTML=sceneHtml({P:false,H:WALK_H,ilm:"Example",ask:kind==="order"?GAME.walkOrder.ask:GAME.practiceAsk,opts,done,mini:true,kind});
  const root=v.firstElementChild;this.zoom();fitScene(root);
  if(kind==="order")placeRows(root,GAME.layout(false,WALK_H,{n:opts.length,kind}),opts.map(o=>o.k));else paint(root,opts,null);
  return root;
 },
 finger(root,[x,y]){const f=document.createElement("i");f.className="finger";f.style.left=x+"px";f.style.top=y+"px";root.appendChild(f);return f;},
 async go(f,wait,[x,y],ms){f.style.transition=`left ${ms}ms ease-in-out,top ${ms}ms ease-in-out,scale .15s`;f.style.left=x+"px";f.style.top=y+"px";await wait(ms+40);},
 async tap(f,wait){f.classList.add("down");await wait(200);f.classList.remove("down");},
 where(root,el){const r=root.getBoundingClientRect(),b=el.getBoundingClientRect();return [(b.left+b.width/2-r.left)/this.z,(b.top+b.height/2-r.top)/this.z];},
 pics:{
  async title(v,wait){
   this.card(v,"wt",`<div class="wt-art">${GAME.art(2)}</div><div class="wt-text"><p class="wt-kicker">End of Skill Assessment</p><h3>${GAME.title}</h3>
    <ul class="wt-notes"><li><b>${TOTAL}</b>questions</li><li><b>20</b>minutes, about</li><li><b>1</b>practice first</li></ul></div>`);
   await wait(3600);
  },
  async read(v,wait){
   const root=this.scene(v,0),L=GAME.layout(false,WALK_H,{n:3,kind:"pick"}),[x,y,w,h]=span(L.tiles);
   root.classList.add("reading");
   const g=document.createElement("div");g.className="gate";g.style.cssText=`left:${x+w/2}px;top:${y+h/2}px`;
   g.innerHTML='<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="15.9"/><circle class="fill" cx="20" cy="20" r="15.9"/></svg><p>Read the question first. Answers are on their way.</p><button type="button" tabindex="-1" disabled>I’ve read it</button>';
   root.appendChild(g);g.querySelector(".fill").animate([{strokeDashoffset:100},{strokeDashoffset:0}],{duration:4000,fill:"forwards"});
   const f=this.finger(root,mid(L.ask));
   await wait(1600);g.querySelector("button").disabled=false;
   await this.go(f,wait,this.where(root,g.querySelector("button")),900);
   await wait(400);await this.tap(f,wait);g.remove();root.classList.remove("reading");
   await wait(1400);
  },
  async pick(v,wait){
   const root=this.scene(v,0),L=GAME.layout(false,WALK_H,{n:3,kind:"pick"}),a=GAME.hot(L.tiles[0]);
   const f=this.finger(root,[a[0],a[1]+170]);
   await wait(500);await this.go(f,wait,a,700);await this.tap(f,wait);paint(root,this.opts,0);if(L.box&&!still.matches)fly(root,L,0);
   await wait(1500);
  },
  async lock(v,wait){
   const root=this.scene(v,0),L=GAME.layout(false,WALK_H,{n:3,kind:"pick"}),c=GAME.hot(L.tiles[2]);paint(root,this.opts,0);
   const f=this.finger(root,[c[0],c[1]+170]);
   await wait(500);await this.go(f,wait,c,700);await this.tap(f,wait);paint(root,this.opts,2);if(L.box&&!still.matches)fly(root,L,2);
   await wait(1300);await this.go(f,wait,mid(L.lock),900);await this.tap(f,wait);
   root.classList.add("locked");play("lock");root.querySelector(".progress").innerHTML=GAME.progress(1,true);
   await wait(1800);
  },
  async order(v,wait){
   const root=this.scene(v,0,"order"),n=GAME.walkOrder.steps.length,L=GAME.layout(false,WALK_H,{n,kind:"order"});
   let seq=range(n);const move=(k,to)=>{seq=seq.filter(x=>x!==k);seq.splice(to,0,k);};
   const [mk,mt]=GAME.walkOrder.drag,row=root.querySelector(`.row[data-k="${mk}"]`),from=mid(L.tiles[seq.indexOf(mk)]),to=mid(L.tiles[mt]);
   const f=this.finger(root,[from[0],from[1]+120]);
   await wait(500);await this.go(f,wait,from,600);f.classList.add("down");row.classList.add("held");await wait(200);
   row.style.transition="top 1100ms ease-in-out";row.style.top=L.tiles[mt][1]+"px";move(mk,mt);
   placeRows(root,L,seq,row);await this.go(f,wait,to,1100);row.style.transition="";row.classList.remove("held");f.classList.remove("down");placeRows(root,L,seq);
   await wait(900);
   const [uk]=GAME.walkOrder.up,btn=root.querySelector(`.row[data-k="${uk}"] .up`);
   await this.go(f,wait,this.where(root,btn),800);await this.tap(f,wait);move(uk,seq.indexOf(uk)-1);placeRows(root,L,seq);
   await wait(1600);
  },
  async grow(v,wait){
   const card=this.card(v,"wl",`<div class="wl-art">${GAME.progress(0)}</div><ol class="wl-stages">${GAME.stages.map((s,n)=>`<li><i>${n+1}</i><span>${s}</span><em>${n<2?"Break":"Done!"}</em></li>`).join("")}</ol>`);
   const art=card.querySelector(".wl-art"),rows=card.querySelectorAll(".wl-stages li");
   await wait(600);
   for(let k=1;k<=TOTAL;k++){art.innerHTML=GAME.progress(k,true);await wait(240);if(k%REST_EVERY===0){rows[k/REST_EVERY-1].classList.add("on");await wait(800);}}
   await wait(800);
  },
  async badge(v,wait){
   this.card(v,"wb",`<p class="wb-title">Your badge</p><div class="wb-row">${BADGES.map(b=>`<figure><img src="img/${b.img}" alt=""><figcaption>${b.name}<em>${b.from?`${b.from}% and up`:"Every finisher"}</em></figcaption></figure>`).join("")}</div>
    <p class="wb-go">Ready? Press <b>${GAME.start}</b></p>`);
   await wait(5000);
  }
 }
};

/* ---------- Flow ---------- */
function goOn(){if(state.index>=TOTAL)confirmSubmit();else if(!state.practised)practice();else question();}
function next(){
 if(nextBtn.disabled||nextBtn.hidden)return;
 ({intro(){resumable=false;music(true);play("pick");goOn();},practice:lock,question:lock,rest(){play("pick");goOn();},confirm(){report(true);},report:finish}[state.screen]||(()=>{}))();
}
nextBtn.onclick=e=>{e.stopPropagation();next();};
$("restartBtn").onclick=()=>{forget();state=fresh();resumable=false;intro();};
$("helpBtn").onclick=()=>{walk.pause();$("helpDialog").showModal();film.play();};
$("helpDialog").onclose=()=>film.stop();
$("closeDialog").onclick=()=>$("helpDialog").close();
$("soundBtn").onclick=()=>{sound=!sound;soundLabel();walk.voiceLabel();if(!sound)walk.hush();music(sound&&!["intro","end"].includes(state.screen));if(sound)play("pick");};
addEventListener("keydown",e=>{
 if($("helpDialog").open||e.ctrlKey||e.metaKey||e.altKey||e.repeat)return;
 const n=e.key.length===1?"123".indexOf(e.key):-1;
 if(board&&board.kind==="pick"&&!gate&&n>=0&&n<board.opts.length){if(answer()!==board.opts[n].k)tap(board.opts[n].k);return;}
 if(e.key==="Enter"&&!(e.target.closest&&e.target.closest("button"))){e.preventDefault();if(gate){if(!$("gateBtn").disabled)openGate();}else next();}
});
function fit(){
 const a=innerWidth/innerHeight,was=[portrait,sceneH].join();let w,h;
 if(a>=4/3){h=1080;w=Math.min(2340,h*a);}else if(a>=1){w=1440;h=w/a;}else{h=Math.max(1900,1080/a);w=h*a;}
 scale=Math.min(innerWidth/w,innerHeight/h);portrait=a<1;sceneH=Math.round(h-(portrait?190:78));
 stage.classList.toggle("portrait",portrait);
 stage.style.width=w+"px";stage.style.height=h+"px";stage.style.transform=`translate(-50%,-50%) scale(${scale})`;
 if(board&&!locking&&was!==[portrait,sceneH].join())drawBoard();
 walk.size();
 if($("helpDialog").open)film.play();
}
addEventListener("resize",fit);
if(document.fonts)document.fonts.ready.then(()=>{if(board)fitScene(board.root);walk.size();});

fit();soundLabel();
const saved=load();
if(saved)state={...fresh(),...saved};
if(saved&&saved.screen==="report")report(false);
else{resumable=!!saved&&saved.index>0;if(!resumable)state=fresh();intro();}
