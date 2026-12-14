/* V2: The Query Console. The question is in a code editor and the answers are data cards. The learner loads a card
   into the console and presses Run. Steps to put in order are lines of a query plan that slide up and down.
   Progress is a dashboard: every answer adds one bar to the chart, right or wrong. Six bars finish a stage
   (Store, Query, Shape) and draw a trend line over it. */
const STAGES=["Store","Query","Shape"];
const BAR=["#14b8a6","#f59e0b","#ec4899"];
const HEIGHTS=[46,64,58,82,74,98,76,92,108,96,122,134,116,132,148,140,162,178];
// The dashboard chart, 300 wide: 18 bars in three groups. A finished group gets a trend line.
function chart(done,fresh,count){
 const x=i=>24+Math.floor(i/6)*92+(i%6)*14.2,base=218,top=i=>base-HEIGHTS[i];
 const grid=[0,1,2,3].map(n=>`<path d="M16 ${base-n*55}H292" stroke="#dbe4ef" stroke-width="2"/>`).join("");
 const bars=HEIGHTS.map((h,i)=>{const on=i<done,g=Math.floor(i/6);
  return on?`<rect class="bar ${fresh&&i===done-1?"new":""}" x="${x(i)}" y="${top(i)}" width="11" height="${h}" rx="3" fill="${BAR[g]}"/>`
   :`<rect x="${x(i)+1}" y="${top(i)+1}" width="9" height="${h-2}" rx="3" fill="none" stroke="#c3cfdd" stroke-width="2" stroke-dasharray="4 3"/>`;}).join("");
 const trends=[0,1,2].filter(g=>done>=(g+1)*6).map(g=>{const pts=range(6).map(j=>{const i=g*6+j;return `${(x(i)+5.5).toFixed(1)},${top(i)-10}`;});
  return `<polyline class="trend ${fresh&&done===(g+1)*6?"new":""}" points="${pts.join(" ")}" fill="none" stroke="#10203a" stroke-width="4"/>${pts.map(p=>`<circle cx="${p.split(",")[0]}" cy="${p.split(",")[1]}" r="4.5" fill="#fff" stroke="#10203a" stroke-width="3"/>`).join("")}`;}).join("");
 const star=done>=18?`<g class="insight ${fresh?"new":""}"><rect x="96" y="6" width="108" height="30" rx="15" fill="#10203a"/><text x="150" y="27" text-anchor="middle" class="ins">Insight!</text></g>`:"";
 const labels=STAGES.map((s,g)=>`<text x="${66+g*92}" y="244" text-anchor="middle" class="lab ${done>=(g+1)*6?"on":""}">${s}</text>`).join("");
 return `<svg viewBox="0 0 300 ${count?292:254}" aria-hidden="true">${grid}<path d="M16 ${base}H292" stroke="#10203a" stroke-width="3"/>${bars}${trends}${star}${labels}
  ${count?`<text x="150" y="284" text-anchor="middle">${done} of 18 run</text>`:""}</svg>`;
}
const GAME={
 key:"Y3_L3_DS_EOS_V2",title:"The Query Console",
 lead:"Load an answer card into the console and run it. Every answer you run adds a bar to your dashboard.",
 how:{pick:"Tap a card to load it into the console.",order:"Drag the steps into order, or use the arrows."},
 start:"Open the console",lock:"Run",boxLabel:"Tap a card to load it here",
 stages:STAGES,
 rests:[{title:"Store is charted",line:"Next is Query: filtering, sorting and limiting.",go:"Start Query"},{title:"Query is charted",line:"Last is Shape: grouping and changing tables.",go:"Start Shape"}],
 done:"Your dashboard is complete!",
 practice:["Bar chart","Pie chart","Line chart"],practiceAsk:"Try it first. Pick any chart.",
 help:["Tap a card to load it into the console.","Changed your mind? Tap another card.","Press Run to lock your answer."],
 helpNote:"You can change your answer until you press Run. For steps, drag them into order or use the arrows.",
 size:{q:[44,54],opt:[34,40],row:[30,36],box:[30,38]},
 walkTitle:"How it works",
 walkOrder:{ask:"Example: put the steps of a data project in order.",steps:["Clean the data","Collect the data","Share the results","Analyse the data"],drag:[1,0],up:[3]},
 // The intro walkthrough: one part per entry. "show" picks the picture, "audio" is the recorded voice and "say" is the caption.
 // Replace an audio file to change the voice; keep "say" the same as what is spoken. Without the file, the browser reads "say" aloud.
 walk:[
  {title:"Intro",show:"title",audio:"audio/walk-1.wav",say:"Welcome to The Query Console, your final Data Science challenge. There are 18 questions, and it takes about 20 minutes. First, you get one practice question. It is not marked."},
  {title:"Read",show:"read",audio:"audio/walk-2.wav",say:"Each question appears in the editor. Read it first. The answer cards come out after a few seconds, or press I've read it."},
  {title:"Pick",show:"pick",audio:"audio/walk-3.wav",say:"Some questions are true or false, and some have three answers. Tap the card you think is right, and it loads into the console."},
  {title:"Run",show:"lock",audio:"audio/walk-4.wav",say:"Changed your mind? Tap another card. When you are sure, press Run. After that, your answer is locked."},
  {title:"Order",show:"order",audio:"audio/walk-5.wav",say:"Some questions ask you to put steps in order. Drag a step up or down, or use the arrows. When the order looks right, press Run."},
  {title:"Chart",show:"grow",audio:"audio/walk-6.wav",say:"Every answer you run adds a bar to your dashboard. Six bars finish a stage: Store, Query and Shape. You get a short break after each stage."},
  {title:"Badge",show:"badge",audio:"audio/walk-7.wav",say:"At the end, you see your points and your badge. Harder questions earn more points. Read carefully, think like a data analyst, and press Open the console when you are ready."}
 ],
 layout(P,H,{n=3,kind="pick"}={}){
  const e=P?H-1710:H-1002,a=Math.round(e*(P?.45:.6)),b=Math.round(42+e*.725);
  const L=P?{editor:[36,30,1008,484+a/2],ask:[112,116,904,380+a/2],how:[40,534+a*.75,1000,70],tray:[20,626+a,1040,388],
    progress:[36,1050+b,420,520],frame:[490,1050+b,554,360],box:[524,1130+b,486,250],lock:[490,1440+b,554,150]}
   :{editor:[40,30,900,436+a/2],ask:[110,104,800,342+a/2],how:[48,488+a*.75,880,50],tray:[28,556+a,916,340],
    progress:[988,24,412,316],frame:[976,362+a/2,424,390+a/2],box:[1004,430+a/2,368,296+a/2],lock:[976,776+a,424,120]};
  if(kind==="order"){L.tiles=range(n).map(i=>P?[40,642+a+i*92,1000,82]:[48,572+a+i*78,876,68]);delete L.box;}
  else L.tiles=range(n).map(i=>P?(n===2?[70+i*490,650+a,450,340]:[40+i*340,650+a,320,340]):(n===2?[94+i*440,582+a,400,284]:[54+i*300,582+a,268,284]));
  L.drop=L.frame;return L;
 },
 hot:([x,y,w,h])=>[x+w/2,y+h/2+20],
 back:(L,stage,done,kind)=>`<div class="editor" style="${at(L.editor)}"><p class="tabs"><i></i><i></i><i></i><b>question.sql</b><span>Stage: ${STAGES[stage]}</span></p><p class="gutter">${range(9).map(n=>n+1).join("<br>")}</p></div>
  <div class="tray" style="${at(L.tray)}"></div>
  <div class="console" style="${at(L.frame)}"><p class="ctitle"><i></i>Console</p>${kind==="order"?'<p class="chint"><b>&gt;</b> Put the steps in order, then press Run.</p>':""}</div>`,
 tile:'<i class="card"></i><i class="strip"></i><i class="tick"></i>',
 row:'<i class="line"></i><i class="grip"></i>',
 arrow:'<svg viewBox="0 0 20 20"><path d="M10 4l6 7h-4v5H8v-5H4z" fill="currentColor"/></svg>',
 progress:(done,fresh)=>chart(done,fresh,true),
 art:n=>chart((n+1)*6,false,false),
 pickSound(){tone(880,0,.06,"square",.05);tone(1320,.05,.08,"square",.04);},
 moveSound(){tone(520,0,.06,"triangle",.08);},
 lockSound(){[0,1,2,3].forEach(i=>tone(660+i*110,i*.05,.07,"square",.04));tone(1568,.26,.45,"sine",.11);}
};
