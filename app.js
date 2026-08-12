
const DEFAULT_BAG=[
 {club:"Driver",carry:265,speed:112},{club:"3 Wood",carry:240,speed:105},{club:"2 Iron",carry:225,speed:100},
 {club:"4 Iron",carry:205,speed:96},{club:"5 Iron",carry:195,speed:94},{club:"6 Iron",carry:185,speed:92},
 {club:"7 Iron",carry:178,speed:91},{club:"8 Iron",carry:165,speed:88},{club:"9 Iron",carry:145,speed:84},
 {club:"PW",carry:127,speed:80},{club:"GW",carry:110,speed:76}
];
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
let state={
 bag:JSON.parse(localStorage.getItem("pl_bag")||"null")||DEFAULT_BAG,
 sessions:JSON.parse(localStorage.getItem("pl_sessions")||"[]"),
 route:"home", technique:null, approach:null, driver:null, lastResult:null
};
const view=$("#view");
function save(){localStorage.setItem("pl_bag",JSON.stringify(state.bag));localStorage.setItem("pl_sessions",JSON.stringify(state.sessions))}
function nav(route){state.route=route; render(); window.scrollTo(0,0)}
function tpl(id){view.innerHTML=$("#"+id).innerHTML}
function bindNav(){ $$("[data-go]").forEach(b=>b.addEventListener("click",()=>nav(b.dataset.go))); $$(".bottomnav button").forEach(b=>{b.classList.toggle("active",b.dataset.route===state.route);b.onclick=()=>nav(b.dataset.route)})}
$("#settingsBtn").onclick=()=>nav("settings");
function clubOptions(select, includeDriver=true){select.innerHTML=state.bag.filter(c=>includeDriver||c.club!=="Driver").map(c=>`<option>${c.club}</option>`).join("")}
function fmt(n,d=1){return Number(n).toFixed(d)}
function mean(a){return a.length?a.reduce((x,y)=>x+y,0)/a.length:0}
function dist(x,y){return Math.sqrt(x*x+y*y)}
function render(){
 if(state.route==="home") renderHome();
 if(state.route==="technique") renderTechnique();
 if(state.route==="techSession") renderTechSession();
 if(state.route==="skills") renderSkills();
 if(state.route==="approachSetup") renderApproachSetup();
 if(state.route==="approachSession") renderApproachSession();
 if(state.route==="driverSetup") renderDriverSetup();
 if(state.route==="driverSession") renderDriverSession();
 if(state.route==="results") renderResults();
 if(state.route==="history") renderHistory();
 if(state.route==="settings") renderSettings();
 bindNav();
}
function approachSessions(){return state.sessions.filter(s=>s.type==="approach")}
function driverSessions(){return state.sessions.filter(s=>s.type==="driver")}
function latestClubStats(club){
 const ss=approachSessions().filter(s=>s.club===club);
 if(!ss.length)return null; const shots=ss.slice(-3).flatMap(s=>s.shots);
 const prox=mean(shots.map(s=>dist(s.offline,s.carry-s.target)));
 const serious=shots.filter(s=>s.serious).length/shots.length*100;
 const score=Math.max(0,Math.min(100,Math.round(100-prox*2.4-serious*.45)));
 return {prox,serious,score};
}
function renderHome(){
 tpl("homeTpl");
 const clubs=["PW","9 Iron","8 Iron","7 Iron","6 Iron","5 Iron"];
 $("#clubTable").innerHTML=clubs.map(c=>{let s=latestClubStats(c);return `<tr><td>${c}</td><td>${s?fmt(s.prox)+" yd":"—"}</td><td>${s?Math.round(s.serious)+"%":"—"}</td><td class="score">${s?s.score:"—"}</td></tr>`}).join("");
 const stats=clubs.map(c=>({club:c,s:latestClubStats(c)})).filter(x=>x.s).sort((a,b)=>a.s.score-b.s.score);
 let p=$("#priorityList");
 if(!stats.length){
   p.innerHTML=`<div class="priority warn"><div><b>Establish your baselines</b><small>Complete an Approach and Driver challenge. Practice Lab will then rank your priorities.</small></div><strong>→</strong></div>`;
 }else{
   p.innerHTML=stats.slice(0,3).map((x,i)=>`<div class="priority ${i===0?"bad":x.s.score<75?"warn":"good"}"><div><b>${x.club} · Approach</b><small>Avg proximity ${fmt(x.s.prox)} yd · Serious misses ${Math.round(x.s.serious)}%</small></div><strong>${x.s.score}</strong></div>`).join("");
   $("#recommendTitle").textContent=`${stats[0].club} Distance Challenge`; $("#recommendReason").textContent=`Current skill score ${stats[0].s.score}/100 — lowest tested approach club.`;
 }
}
function renderTechnique(){
 tpl("techniqueTpl"); let sel=$("#techClub"); clubOptions(sel); sel.value="7 Iron";
 function sync(){let c=state.bag.find(x=>x.club===sel.value);$("#playingSpeed").value=c.speed; protocol(c.speed)}
 sel.onchange=sync; $("#playingSpeed").oninput=()=>protocol(+$("#playingSpeed").value||0); sync();
 $("#startTechnique").onclick=()=>{state.technique={club:sel.value,speed:+$("#playingSpeed").value,focus:$("#swingFocus").value,set:0,rep:0,reps:[],sets:[{name:"Air swings",pct:0},{name:"Controlled",pct:.5},{name:"Build speed",pct:.7},{name:"Athletic",pct:.85},{name:"Playing speed",pct:.975}]};nav("techSession")}
}
function protocol(speed){let sets=[["1","Air swings","—"],["2","50%",Math.round(speed*.5)+" mph"],["3","70%",Math.round(speed*.7)+" mph"],["4","85%",Math.round(speed*.85)+" mph"],["5","95–100%",`${Math.round(speed*.95)}–${Math.round(speed)} mph`]];$("#protocol").innerHTML=sets.map(s=>`<div class="protocolrow"><span>Set ${s[0]}</span><span>${s[1]}</span><strong>${s[2]}</strong></div>`).join("")}
function renderTechSession(){
 tpl("techSessionTpl"); let t=state.technique, set=t.sets[t.set]; $("#setLabel").textContent=`SET ${t.set+1} OF 5 · REP ${t.rep+1} OF 8`;$("#setTitle").textContent=set.name;
 $("#targetSpeed").textContent=set.pct?Math.round(t.speed*set.pct):"FEEL";$("#targetUnit").textContent=set.pct?"mph":"no ball";
 if(!set.pct){$("#speedLabel").style.display="none"}
 $("#repDots").innerHTML=Array.from({length:8},(_,i)=>`<span class="${i<t.rep?"done":i===t.rep?"current":""}"></span>`).join("");
 $("#videoPrompt").textContent=t.rep===7?"🎥 Video-check rep: record and review this swing.":"Rep 8 is your video-check rep.";
 $("#saveRep").onclick=()=>{let sp=+$("#repSpeed").value||null,q=$("#repQuality").value;t.reps.push({set:t.set,rep:t.rep,speed:sp,quality:q,video:t.rep===7});t.rep++;if(t.rep>=8){t.rep=0;t.set++}if(t.set>=5){finishTechnique()}else render()}
}
function finishTechnique(){
 let t=state.technique; let speeds=t.reps.filter(r=>r.speed).map(r=>r.speed); let good=t.reps.filter(r=>r.quality==="good").length;
 state.sessions.push({type:"technique",date:new Date().toISOString(),club:t.club,focus:t.focus,reps:t.reps,avgSpeed:mean(speeds),goodPct:good/t.reps.length*100});
 save();state.lastResult={type:"technique",title:`${t.club} Technique`,metrics:[["Reps",t.reps.length],["Good execution",Math.round(good/t.reps.length*100)+"%"],["Avg recorded speed",speeds.length?fmt(mean(speeds))+" mph":"—"],["Video checks","5"]],score:Math.round(good/t.reps.length*100),coach:"Technique complete. Keep the movement quality high before increasing the speed ceiling."};nav("results")
}
function renderSkills(){tpl("skillsTpl")}
function renderApproachSetup(){
 tpl("approachSetupTpl");let sel=$("#approachClub");clubOptions(sel,false);sel.value="7 Iron";
 function sync(){let c=state.bag.find(x=>x.club===sel.value);$("#stockTarget").value=c.carry;$("#todayTarget").value=c.carry}sel.onchange=sync;sync();
 $("#startApproach").onclick=()=>{state.approach={club:sel.value,stock:+$("#stockTarget").value,target:+$("#todayTarget").value,count:+$("#shotCount").value,shots:[]};nav("approachSession")}
}
function drawApproach(canvas,shots,target){
 let c=canvas.getContext("2d"),w=canvas.width,h=canvas.height,cx=w/2,cy=h/2;c.clearRect(0,0,w,h);c.fillStyle="#6f944c";c.fillRect(0,0,w,h);
 c.strokeStyle="rgba(255,255,255,.45)";c.lineWidth=3;[70,140,210,280].forEach(r=>{c.beginPath();c.arc(cx,cy,r,0,Math.PI*2);c.stroke()});
 c.setLineDash([10,10]);c.beginPath();c.moveTo(cx,30);c.lineTo(cx,h-30);c.moveTo(30,cy);c.lineTo(w-30,cy);c.stroke();c.setLineDash([]);
 c.fillStyle="#f7f3e8";c.font="24px -apple-system";c.fillText("LONG",cx-34,32);c.fillText("SHORT",cx-38,h-18);c.fillText("LEFT",15,cy-10);c.fillText("RIGHT",w-82,cy-10);
 c.fillStyle="#173f2a";c.fillRect(cx-4,cy-42,8,42);c.fillStyle="#f7f3e8";c.beginPath();c.arc(cx,cy,9,0,Math.PI*2);c.fill();
 shots.forEach(s=>{let x=cx+s.offline*12,y=cy-(s.carry-target)*12;c.beginPath();c.arc(x,y,11,0,Math.PI*2);c.fillStyle=s.serious?"#c77d18":"#fffdf8";c.fill();c.strokeStyle="#173f2a";c.lineWidth=2;c.stroke()})
}
function renderApproachSession(){
 tpl("approachSessionTpl");let a=state.approach;$("#approachShotLabel").textContent=`SHOT ${a.shots.length+1} OF ${a.count}`;$("#approachTitle").textContent=`${a.club} · ${a.target} yd`;drawApproach($("#approachPlot"),a.shots,a.target);
 $("#saveApproachShot").onclick=()=>{let carry=+$("#shotCarry").value,off=+$("#shotOffline").value;if(!carry&&carry!==0)return alert("Enter carry distance.");let auto=dist(off,carry-a.target)>18;a.shots.push({carry,offline:off,target:a.target,serious:$("#approachSerious").checked||auto});if(a.shots.length>=a.count)finishApproach();else render()}
}
function finishApproach(){
 let a=state.approach, prox=mean(a.shots.map(s=>dist(s.offline,s.carry-a.target))), serious=a.shots.filter(s=>s.serious).length;
 let lr=Math.max(...a.shots.map(s=>s.offline))-Math.min(...a.shots.map(s=>s.offline)), fb=Math.max(...a.shots.map(s=>s.carry))-Math.min(...a.shots.map(s=>s.carry));
 let score=Math.max(0,Math.min(100,Math.round(100-prox*2.5-(serious/a.count*100)*.45)));
 state.sessions.push({type:"approach",date:new Date().toISOString(),club:a.club,target:a.target,shots:a.shots,score});save();
 state.lastResult={type:"approach",title:`${a.club} · ${a.count}-shot challenge`,shots:a.shots,target:a.target,metrics:[["Avg proximity",fmt(prox)+" yd"],["L/R dispersion",fmt(lr,0)+" yd"],["F/B dispersion",fmt(fb,0)+" yd"],["Serious misses",`${serious}/${a.count}`]],score,coach:serious?`Priority: reduce the serious miss. ${serious} of ${a.count} shots fell outside the current serious-miss threshold.`:`No serious misses. Next goal: tighten average proximity without increasing outliers.`};nav("results")
}
function renderDriverSetup(){tpl("driverSetupTpl");$("#startDriver").onclick=()=>{state.driver={corridor:+$("#corridor").value,count:+$("#driverShotCount").value,shots:[]};nav("driverSession")}}
function drawDriver(canvas,shots,corridor){
 let c=canvas.getContext("2d"),w=canvas.width,h=canvas.height;c.clearRect(0,0,w,h);c.fillStyle="#315b2e";c.fillRect(0,0,w,h);
 let cx=w/2, scaleX=7, teeY=h-45, scaleY=2.45;
 c.fillStyle="#7ea455";c.beginPath();c.moveTo(cx-150,teeY);c.lineTo(cx-115,70);c.lineTo(cx+115,70);c.lineTo(cx+150,teeY);c.closePath();c.fill();
 c.fillStyle="#9aba70";c.beginPath();c.moveTo(cx-corridor*scaleX,teeY);c.lineTo(cx-corridor*scaleX,70);c.lineTo(cx+corridor*scaleX,70);c.lineTo(cx+corridor*scaleX,teeY);c.closePath();c.fill();
 c.strokeStyle="rgba(255,255,255,.65)";c.lineWidth=3;c.setLineDash([10,10]);c.beginPath();c.moveTo(cx,teeY);c.lineTo(cx,55);c.stroke();c.setLineDash([]);
 c.font="20px -apple-system";c.fillStyle="#f7f3e8";[100,150,200,250,300].forEach(y=>{let py=teeY-y*scaleY;c.fillText(y+"",12,py);c.strokeStyle="rgba(255,255,255,.15)";c.beginPath();c.moveTo(55,py);c.lineTo(w-20,py);c.stroke()});
 shots.forEach(s=>{let x=cx+s.offline*scaleX,y=teeY-s.carry*scaleY;c.beginPath();c.arc(x,y,11,0,Math.PI*2);c.fillStyle=s.penalty?"#b83a31":s.serious?"#c77d18":"#fffdf8";c.fill();c.strokeStyle="#173f2a";c.stroke()})
}
function renderDriverSession(){
 tpl("driverSessionTpl");let d=state.driver;$("#driverShotLabel").textContent=`SHOT ${d.shots.length+1} OF ${d.count}`;drawDriver($("#driverPlot"),d.shots,d.corridor);
 $("#saveDriverShot").onclick=()=>{let carry=+$("#driveCarry").value,off=+$("#driveOffline").value;if(!carry)return alert("Enter carry distance.");let auto=Math.abs(off)>30;d.shots.push({carry,offline:off,serious:$("#driverSerious").checked||auto,penalty:$("#driverPenalty").checked});if(d.shots.length>=d.count)finishDriver();else render()}
}
function finishDriver(){
 let d=state.driver,avg=mean(d.shots.map(s=>s.carry)),serious=d.shots.filter(s=>s.serious).length,pen=d.shots.filter(s=>s.penalty).length,inCorr=d.shots.filter(s=>Math.abs(s.offline)<=d.corridor).length;
 let sorted=d.shots.map(s=>s.offline).sort((a,b)=>a-b), trim=Math.floor(sorted.length*.1), core=sorted.slice(trim,sorted.length-trim||undefined),disp=Math.max(...core)-Math.min(...core);
 let score=Math.max(0,Math.min(100,Math.round(inCorr/d.count*65 + (1-serious/d.count)*25 + (1-pen/d.count)*10)));
 state.sessions.push({type:"driver",date:new Date().toISOString(),shots:d.shots,corridor:d.corridor,score});save();
 state.lastResult={type:"driver",title:`Driver · ${d.count}-shot challenge`,shots:d.shots,corridor:d.corridor,metrics:[["Avg carry",fmt(avg,0)+" yd"],["In corridor",`${inCorr}/${d.count}`],["80% dispersion",fmt(disp,0)+" yd"],["Serious / penalty",`${serious} / ${pen}`]],score,coach:serious?`Your biggest opportunity is miss control: ${serious} serious miss${serious===1?"":"es"} in this test. Prioritise shrinking the pattern before chasing more carry.`:"Strong miss control. Keep the corridor standard and try to tighten the 80% dispersion."};nav("results")
}
function renderResults(){
 tpl("resultsTpl");let r=state.lastResult;$("#resultTitle").textContent=r.title;$("#resultMetrics").innerHTML=r.metrics.map(m=>`<div class="metric"><small>${m[0]}</small><strong>${m[1]}</strong></div>`).join("");$("#skillScore").textContent=r.score;$("#resultCoach").textContent=r.coach;
 let canvas=$("#resultPlot");if(r.type==="approach")drawApproach(canvas,r.shots,r.target);else if(r.type==="driver"){canvas.height=850;drawDriver(canvas,r.shots,r.corridor)}else{$(".plotcard").style.display="none"}
}
function renderHistory(){
 tpl("historyTpl");let list=[...state.sessions].reverse();$("#historyList").innerHTML=list.length?list.map(s=>`<div class="historyitem"><div><b>${s.type==="approach"?s.club+" Approach":s.type==="driver"?"Driver Challenge":s.club+" Technique"}</b><small>${new Date(s.date).toLocaleDateString()}${s.focus?" · "+s.focus:""}</small></div><strong>${s.score??Math.round(s.goodPct||0)}/100</strong></div>`).join(""):`<div class="callout">No sessions yet. Complete a challenge and your history will appear here.</div>`
}
function renderSettings(){
 tpl("settingsTpl");$("#bagEditor").innerHTML=state.bag.map((c,i)=>`<div class="bagrow"><span>${c.club}</span><input data-i="${i}" data-k="carry" type="number" value="${c.carry}" aria-label="${c.club} carry"><input data-i="${i}" data-k="speed" type="number" value="${c.speed}" aria-label="${c.club} speed"></div>`).join("");
 $("#saveBag").onclick=()=>{$$("#bagEditor input").forEach(x=>state.bag[+x.dataset.i][x.dataset.k]=+x.value);save();nav("home")}
}
render();

if('serviceWorker' in navigator){window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));}
