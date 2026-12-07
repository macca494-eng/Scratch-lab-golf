'use strict';
const Perf=(()=>{
 const modes={
 round:{name:'Round 18',tag:'18 holes · 3–60 ft',description:'One ball, a full routine and a different line each hole. Putt out every time.',puttout:true},
 zone:{name:'Scoring Zone',tag:'30 putts · 4–6 ft',description:'Ten putts per distance. Vary the line and take one attempt at each.'},
 footage:{name:'100 ft Challenge',tag:'Random · 20 putts · 4–25 ft',description:'Only holed putts count. Aim for 100 ft. This is the randomised Footage 100 format.'},
 defence:{name:'3-Putt Defence',tag:'12 holes · 25–60 ft',description:'Control the first leave. Within 10% of your starting distance earns a bonus when you two-putt.',puttout:true},
 pressure:{name:'Pressure 9',tag:'9 holes · 4–50 ft',description:'Play nine scoring scenarios. Putt out each hole, then face a final putt to win.',puttout:true},
 gate:{name:'Start Line',tag:'6 ft · WhyGolf',description:'Use one straight 6 ft line and keep the gate fixed. Record where each ball crosses the gate, not whether it holes.'}
 };
 const outcomes=[['long-left','Long left'],['long','Long'],['long-right','Long right'],
  ['left','Left'],['holed','Holed'],['right','Right'],['short-left','Short left'],['short','Short'],['short-right','Short right']];
 const directions=outcomes.map(([id])=>id).filter(id=>id!=='holed');
 const labelFor=id=>outcomes.find(row=>row[0]===id)?.[1]??'Missed';
 const shortLeaves=[2,3,4,5,6],longLeaves=[7,8,9,10,12,15,18,20,25,30,35,40,50,60,75,100,125,150,175,200];
 const formatLeave=d=>d+' ft';
 const levels={zone:[[18,'Bronze'],[21,'Silver'],[24,'Gold'],[27,'Elite'],[30,'Perfect']],footage:[[50,'Bronze'],[70,'Silver'],[85,'Gold'],[100,'Elite'],[125,'Exceptional']]};
 const unit=n=>Number(n.toFixed(1)), sum=a=>a.reduce((x,y)=>x+y,0), rate=(a,n)=>n?Math.round(100*a/n)+'%':'—';
 const shuffle=(a,rand)=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
 const targets=(id,rand=Math.random,gateCount=30)=>{
  const draw=(r)=>shuffle(r.flatMap(([a,b,n])=>Array.from({length:n},()=>a+Math.floor(rand()*(b-a+1)))),rand);
  const band={round:[[3,3,2],[4,6,4],[7,9,1],[10,15,4],[16,24,3],[25,40,2],[41,60,2]],zone:[[4,4,10],[5,5,10],[6,6,10]],footage:[[4,4,3],[5,5,3],[6,6,3],[8,8,2],[10,10,2],[12,12,2],[15,15,2],[20,20,2],[25,25,1]],defence:[[25,30,3],[31,40,3],[41,50,3],[51,60,3]]};
  if(id==='gate')return Array.from({length:gateCount},()=>({d:6,line:'Straight'}));
  const lines=['Left to right','Right to left','Straight / uphill','Straight / downhill'];
  const sc=[['Save par',4,1],['Make birdie',12,2],['Avoid bogey',6,1],['Two-putt for par',40,2],['Make birdie',8,2],['Save par',5,1],['Make birdie',18,2],['Two-putt for par',50,2]];
  const x=id==='pressure'?[...shuffle(sc,rand),['Putt to win',6,1]].map(([scenario,d,par])=>({scenario,d,par})):draw(band[id]).map(d=>({d}));
  return x.map((o,i)=>({...o,line:lines[i%lines.length]}));
 };
 function counts(a){return ['left','through','right'].map(k=>a.filter(x=>x.result===k).length)}
 function stats(s){
  const a=s.attempts,groups=s.targets.map((t,i)=>a.filter(x=>x.i===i)),holes=groups.filter(g=>g.at(-1)?.result==='holed');
  const holed=a.filter(x=>x.result==='holed'),foot=unit(sum(holed.map(x=>x.d)));
  const three=holes.filter(g=>g.length>=3).length, one=holes.filter(g=>g.length===1).length,two=holes.length-one-three;
  const leaves=groups.filter(g=>g[0]?.result==='miss').map(g=>g[0]);
  const within=leaves.filter(x=>x.leave<=x.d*.1).length;
  let points=0, scenarios=0, win=false;
  for(const g of holes){
   const n=g.length,t=s.targets[g[0].i];
   if(s.id==='defence')points+=n===1?5:n===2?(g[0].leave<=g[0].d*.1?3:1):-3*(n-2);
   if(s.id==='pressure'){points+=n-t.par;if(n<=(t.scenario==='Make birdie'?1:t.par))scenarios++;if(t.scenario==='Putt to win'&&n===1)win=true}
  }
  const [left,through,right]=counts(a);
  const blocks=Array.from({length:Math.ceil(a.length/10)},(_,i)=>counts(a.slice(10*i,i*10+10)));
  const shorts=groups.map(g=>g[0]).filter(x=>x&&x.d>=4&&x.d<=6);
  return {left,through,right,blocks,foot,three,one,two,holes:holes.length,putts:a.length,makes:holed.length,points,win,scenarios,short:rate(shorts.filter(x=>x.result==='holed').length,shorts.length),avgLeave:leaves.length?unit(sum(leaves.map(x=>x.leave))/leaves.length):null,within:rate(within,leaves.length),inside3:rate(leaves.filter(x=>x.leave<=3).length,leaves.length),shortLeave:leaves.filter(x=>x.direction?.startsWith('short')).length,longLeave:leaves.filter(x=>x.direction?.startsWith('long')).length};
 }
 let data={active:null,history:[]},sel=null,show=null,error='',lock=0,storageOk=true,returnTab='practice',gateChoice=null,gateCount=20,gateSurface=null;
 function readData(raw){
  const bad=()=>{throw Error('Invalid putting exercise data.')};
  if(!raw||!Array.isArray(raw.history)||raw.history.length>10000)bad();
  const test=(s,completed)=>{
   if(!s||!Object.hasOwn(modes,s.id)||s.version!==1||!Number.isFinite(s.started)||!Number.isFinite(new Date(s.started).getTime())||
      typeof s.sessionId!=='string'||s.sessionId.length>100||
      (s.id==='gate'?![1,2,3,4].includes(s.setting):s.setting!==null)||
      !Array.isArray(s.targets)||(s.id==='gate'?![20,30].includes(s.targets.length):s.targets.length!==({round:18,zone:30,footage:20,defence:12,pressure:9})[s.id])||
      (s.surface!=null&&!['indoor','outdoor'].includes(s.surface))||
      !Array.isArray(s.attempts)||s.attempts.length>2000)bad();
   const fixed=['Straight','Left to right','Right to left','Straight / uphill','Straight / downhill'];
   const scenarios=['Save par','Make birdie','Avoid bogey','Two-putt for par','Putt to win'];
   const clean={id:s.id,version:1,setting:s.setting,mode:'standard',sessionId:s.sessionId,started:s.started,targets:s.targets.map(t=>{
    if(!t||!Number.isInteger(t.d)||t.d<3||t.d>60||!fixed.includes(t.line)||(s.id==='gate'&&t.d!==6))bad();
    if(s.id==='pressure'&&(!scenarios.includes(t.scenario)||![1,2].includes(t.par)))bad();
    return {d:t.d,line:t.line,...(s.id==='pressure'?{scenario:t.scenario,par:t.par}:{})}
   }),attempts:[]};
   if(s.tags!=null){if(!validTags(s.tags))bad();clean.tags=uniqueTags(s.tags)}
   if(s.surface!=null)clean.surface=s.surface;
   for(const x of s.attempts){
    if(!x||current(clean).i!==x.i||!Number.isFinite(x.d)||!record(clean,x.result,{d:x.d,leave:x.leave,direction:x.direction})||clean.attempts.at(-1).d!==x.d)bad()
   }
   if(s.pending!=null){
    const q=s.pending;
    if(completed||!modes[s.id].puttout||current(clean).i>=clean.targets.length||
      ![...directions,'miss'].includes(q.direction)||!Number.isFinite(q.adjust)||q.adjust<.5||q.adjust>200)bad();
    clean.pending={direction:q.direction,adjust:q.adjust,expanded:q.expanded===true};
   }
   if(completed){if(current(clean).i!==clean.targets.length||!Number.isFinite(s.ended)||!Number.isFinite(new Date(s.ended).getTime()))bad();clean.ended=s.ended}
   return clean;
  };
  return {active:raw.active==null?null:test(raw.active,false),history:raw.history.map(s=>test(s,true))};
 }
 function attach(raw){try{data=raw==null?{active:null,history:[]}:readData(raw)}catch{data={active:null,history:[]}}sel=null;show=null;error='';lock=0;storageOk=true}
 function storeExercise(){db.exercises=data;storageOk=save()}
 function commit(next,mobile=db.mobile){
  const updated={...db,exercises:next,...(mobile?{mobile}:{})};storageOk=save(updated);
  if(!storageOk){render();return false}
  db=updated;data=next;return true
 }
 function unfinished(){
  const s=data.active;if(!s)return '';
  const progress=current(s),m=modes[s.id];
  const where=s.pending?'Select the leave for your last miss':progress.i===s.targets.length?'Finished, ready to save':
    (m.puttout?'Hole ':'Putt ')+(progress.i+1)+' of '+s.targets.length+(progress.d!==undefined?' · Return putt from '+progress.d+' ft':'');
  return '<article class="card section pc-paused"><div class="eyebrow">Unfinished exercise</div><h2>'+m.name+'</h2><p class="muted">'+where+(s.setting?' · Gate setting '+s.setting:'')+'</p><div class="pc-actions">'+action('Resume exercise','resume','primary')+action('Discard unfinished exercise','discard','ghost')+'</div></article>';
 }

 function current(s){if(!s.attempts.length)return {i:0};const x=s.attempts.at(-1);return modes[s.id].puttout&&x.result==='miss'?{i:x.i,d:x.leave}:{i:x.i+1}}
 function record(s,result,hints={}){
  const {i,d}=current(s),t=s.targets[i];if(!t)return false;
  if(!(s.id==='gate'?['left','through','right']:['holed','miss']).includes(result))return false;
  const distance=d??(modes[s.id].puttout?hints.d:undefined)??t.d;
  if(!Number.isFinite(distance)||distance<=0||distance>200)return false;
  const x={i,d:distance,result};
  if(result==='miss'&&modes[s.id].puttout){if(!Number.isFinite(hints.leave)||hints.leave<=0||hints.leave>200)return false;x.leave=hints.leave}
  if(result==='miss'&&directions.includes(hints.direction))x.direction=hints.direction;
  if(s.attempts.length>=2000)return false;
  s.attempts.push(x);return true;
 }
 const action=(label,key,clazz='',attrs='')=>'<button type="button" class="'+clazz+'" data-pa="'+key+'"'+attrs+'>'+label+'</button>';
 const fmt=(n)=>n>0?'+'+n:n===0?'E':String(n);
 function summary(s,live=false){
  const v=stats(s),m=modes[s.id];
  if(s.id==='gate'){
   const b=v.blocks.map(([l,t,r],i)=>'<p>Block '+(i+1)+': '+l+' left · '+t+' through · '+r+' right'+(l+t+r===10&&(l>=3&&r===0||r>=3&&l===0)?' <strong>· Possible '+(l>=3?'left':'right')+' bias</strong>':'')+'</p>').join('');
   return '<div class="pc-results"><div class="pc-metrics">'+cardMetric('Missed left',v.left)+cardMetric('Through gate',v.through,rate(v.through,v.putts))+cardMetric('Missed right',v.right)+'</div><p class="pc-strip" aria-label="Attempt sequence">'+s.attempts.map(x=>'<span class="pc-'+x.result+'" title="'+x.result+'">'+({left:'L',through:'✓',right:'R'})[x.result]+'</span>').join(' ')+'</p>'+b+'</div>';
  }
  const main=s.id==='round'?['Total putts',v.putts]:s.id==='pressure'?['Relative to par',fmt(v.points)]:s.id==='defence'?['Points',v.points]:s.id==='zone'?['Makes',v.makes]:['Footage holed',v.foot+' ft'];
  const badges=levels[s.id]?.filter(([min])=>Number(s.id==='zone'?v.makes:v.foot)>=min).at(-1)?.[1];
  let extra='';
  if(m.puttout) extra='<p>'+v.one+' one-putt · '+v.two+' two-putt · '+v.three+' three-plus · '+v.putts+' total putts. Avg first leave on misses: '+(v.avgLeave===null?'—':v.avgLeave+' ft')+'.</p>';
  if(s.id==='round')extra+='<p>4–6 ft first-putt conversion: '+v.short+'. Strokes gained isn’t shown until a validated putting curve is available.</p>'+(live?'':'<p>Round targets: ≤32 / 30 / 28 putts; ≥60 / 75 / 90 ft holed; ≤2 / 1 / 0 three-plus.</p>');
  if(s.id==='defence')extra+='<p>Missed first putts: '+v.within+' within 10% · '+v.inside3+' within 3 ft · '+v.shortLeave+' short / '+v.longLeave+' long recorded.</p>';
  if(s.id==='pressure')extra+='<p>'+v.scenarios+' scenario goals met.'+(v.win?' Final putt holed to win!':'')+'</p>';
  if(!m.puttout)extra+='<p>'+v.makes+' / '+v.putts+' holed ('+rate(v.makes,v.putts)+'). '+[...new Set(s.targets.map(t=>t.d))].sort((a,b)=>a-b).map(d=>{const z=s.attempts.filter(x=>x.d===d);return d+' ft '+z.filter(x=>x.result==='holed').length+'/'+z.length}).join(' · ')+'</p>';
  return '<div class="pc-results"><div class="pc-metrics">'+cardMetric(...main)+cardMetric(s.id==='footage'?'Target':'Footage holed',s.id==='footage'?'100 ft':v.foot+' ft')+cardMetric(m.puttout?'Three-plus':'Conversion',m.puttout?v.three:rate(v.makes,v.putts))+'</div>'+extra+(!live&&badges?'<p>Level earned: <strong>'+badges+'</strong></p>':'')+'</div>';
 }
 function metric(s){const v=stats(s);return s.id==='gate'?v.through:s.id==='round'?v.putts:s.id==='zone'?v.makes:s.id==='footage'?v.foot:v.points}
 function resultLabel(s,v){
  if(s.id==='gate')return v.through+' / '+s.targets.length+' through ('+rate(v.through,v.putts)+') · '+v.left+' left · '+v.right+' right';
  if(s.id==='round')return v.putts+' putts · '+v.foot+' ft holed · '+v.three+' three-plus';
  if(s.id==='zone')return v.makes+' / '+v.putts+' holed ('+rate(v.makes,v.putts)+')';
  if(s.id==='footage')return v.foot+' ft holed · '+v.makes+' / '+v.putts+' made';
  if(s.id==='defence')return v.points+' points · '+v.within+' within pace target on misses';
  return fmt(v.points)+' relative to par · '+v.scenarios+' / 9 goals met';
 }
 function formatScore(id,n,gateLength){
  if(id==='gate')return n+' / '+gateLength+' through';
  if(id==='round')return n+' putts';
  if(id==='zone')return n+' / 30 holed';
  if(id==='footage')return n+' ft holed';
  return id==='defence'?n+' points':fmt(n)+' relative to par';
 }
 function statsOptions(selected){return Object.entries(modes).map(([id,m])=>'<option value="exercise:'+id+'" '+(selected==='exercise:'+id?'selected':'')+'>'+m.name+({gate:' · WhyGolf',zone:' · 30 putts',footage:' · Random'}[id]??'')+'</option>').join('')}
 function statsPanel(tags=[],exercise=null){
  const groups=Object.keys(modes).flatMap(id=>id==='gate'?[1,2,3,4].flatMap(setting=>[20,30].flatMap(length=>[null,'indoor','outdoor'].map(surface=>({id,setting,length,surface})))):[{id,setting:null}]);
  const saved=data.history.map((s,i)=>({s,i})).filter(({s})=>(!exercise||s.id===exercise)&&matchesTags(s.tags??[],tags)).map(item=>({...item,v:stats(item.s)}));
  function row({s,i,v}){
   return '<li><span>'+date(s.ended)+' · '+resultLabel(s,v)+(s.tags?.length?' · '+s.tags.map(esc).join(', '):'')+'</span> '+action('Review','stats-history:'+i,'small ghost')+'</li>';
  }
  return '<section id="pc" class="section" aria-labelledby="pc-stats-title"><h2 id="pc-stats-title">Additional exercise stats</h2>'+
   '<p class="muted">Completed results only. Uses the same tag filters above. WhyGolf results are compared only within the same setting, putt count and recorded surface.</p>'+
   (!saved.length?'<p class="card empty">'+(data.history.length?'No saved exercises match these filters.':'Save an exercise result to see it here.')+'</p>':'<div class="tour-library pc-stats-grid">'+groups.map(({id,setting,length,surface})=>{
    const h=saved.filter(({s})=>s.id===id&&s.setting===setting&&(id!=='gate'||s.targets.length===length&&(s.surface??null)===surface));if(!h.length)return '';
    const scores=h.map(({s})=>metric(s)),low=['round','pressure'].includes(id),last=scores.slice(0,5);
    return '<article class="card pc-stat" data-exercise="'+id+'"'+(setting?' data-setting="'+setting+'"':'')+'><h3>'+modes[id].name+(setting?' · Setting '+setting+' · '+length+' putts · '+(surface??'Surface not recorded'):({zone:' · 30 putts',footage:' · Random'}[id]??''))+'</h3>'+
     '<p><strong>Latest:</strong> '+resultLabel(h[0].s,h[0].v)+'</p><p class="muted">'+h.length+' saved · Best '+formatScore(id,low?Math.min(...scores):Math.max(...scores),length)+
     ' · Last '+last.length+' avg '+formatScore(id,unit(sum(last)/last.length),length)+'</p>'+
     '<details><summary>Saved results</summary><ol class="pc-stats-history">'+h.map(row).join('')+'</ol></details></article>';
   }).join('')+'</div>')+'</section>';
 }
 function catalogue(){
  const history=data.history.length?'<details class="section pc-history"><summary>Exercise history</summary>'+data.history.map((s,i)=>'<div class="pc-history">'+action(modes[s.id].name+' · '+date(s.ended)+(s.setting?' · Setting '+s.setting:''),'history:'+i,'ghost')+'</div>').join('')+'</details>':'';
  return '<h2 class="section">Additional putting exercises</h2>'+
   unfinished()+
   '<div class="tour-library pc-cards">'+Object.entries(modes).map(([id,m])=>'<article class="card tour-drill"><span class="eyebrow">' +m.tag+ '</span><h3>'+m.name+'</h3><p>'+m.description+'</p>'+(!data.active?action('Start '+m.name,'open:'+id,'primary'):data.active.id===id?action('Resume '+m.name,'resume','primary'):'')+'</article>').join('')+'</div>'+history;
 }
 function leaveButtons(q){
  return '<h3 id="pc-leave-heading">How far did it finish?</h3><p class="muted">Last result: '+labelFor(q.direction)+'. Tap the leave for your next putt.</p>'+
    '<div class="pc-tap-grid pc-leave-grid" role="group" aria-labelledby="pc-leave-heading">'+action('Tap-in (1 ft)','tap-in','primary')+shortLeaves.map(d=>action(formatLeave(d),'leave:'+d,'',' aria-label="'+formatLeave(d)+'"')).join('')+'</div>'+
    '<div class="pc-actions">'+action(q.expanded?'Fewer distances':'More distances','leave-options','ghost small',' aria-expanded="'+q.expanded+'"')+' '+action('Change last result','cancel-miss','ghost small')+'</div>'+
    (q.expanded?'<div class="pc-tap-grid pc-leave-grid">'+longLeaves.map(d=>action(formatLeave(d),'leave:'+d)).join('')+'</div>'+
      '<div class="pc-stepper" role="group" aria-label="Adjust leave in half feet">'+action('− ½ ft','adjust-down','ghost')+
      '<strong aria-live="polite">'+q.adjust+' ft</strong>'+action('+ ½ ft','adjust-up','ghost')+'</div>'+
      action('Use '+q.adjust+' ft','leave:'+q.adjust,'primary'):'');
 }
 function view(){
  const head='<div class="eyebrow">Practice · putting exercise</div>'+(storageOk?'':'<p role="alert">Couldn’t save to browser storage. Keep this page open and try again.</p>');
  if(show!==null){let s=data.history[show];if(!s){show=null;return view()}
   const comparable=data.history.filter(h=>h.id===s.id&&h.setting===s.setting&&(s.id!=='gate'||h.targets.length===s.targets.length&&(h.surface??null)===(s.surface??null))&&(returnTab!=='stats'||matchesTags(h.tags??[],activeStatTags()))),high=!['round','pressure'].includes(s.id),scores=comparable.map(metric);
   return head+'<h1>'+modes[s.id].name+'</h1><p class="muted">Saved '+date(s.ended)+(s.setting?' · Gate setting '+s.setting:'')+'</p>'+(s.tags?.length?'<p class="muted">Tags: '+s.tags.map(esc).join(', ')+'</p>':'')+summary(s)+skillResultNote(s,true)+'<p class="muted">Personal best: '+(high?Math.max(...scores):Math.min(...scores))+' · Last '+Math.min(5,scores.length)+' average: '+unit(sum(scores.slice(0,5))/Math.min(5,scores.length))+(s.id==='gate'?' gate passes / '+s.targets.length:'')+'</p>'+action('Back to '+(returnTab==='stats'?'Stats':returnTab==='home'?'Today':'Practice'),'back','primary');
  }
  if(data.active&&!sel){const s=data.active,c=current(s),t=s.targets[c.i],m=modes[s.id];
   if(!t)return head+'<h1>'+m.name+'</h1><p>Test complete. Save the result to compare it with future sessions.</p>'+summary(s)+action('Save result','save','primary')+' '+action('Undo last putt','undo','ghost')+' '+action('Pause','pause','ghost');
   const gate=s.id==='gate',putt=c.d!==undefined,progress=c.i+1;
   const n=s.attempts.filter(a=>a.i===c.i).length+1;
   const stage=m.puttout?(n===1?'First putt':n===2?'Second putt':'Putt '+n):'Putt result';
   const contextual=putt?'Return putt':t.scenario??t.line;
   const an='<div class="eyebrow">'+contextual+'</div><h2 class="pc-play-distance">'+(c.d??t.d)+' ft</h2>';
   const chooser=gate?
    '<div class="pc-actions pc-gate" aria-label="Gate result">'+action('Missed left','left')+action('Through gate','through','primary')+action('Missed right','right')+'</div>':
    s.pending?leaveButtons(s.pending):
    m.puttout?'<h3 id="pc-putt-stage">'+stage+' result</h3><div class="pc-tap-grid" role="group" aria-labelledby="pc-putt-stage">'+
      outcomes.map(([id,label])=>action(label,id==='holed'?'holed':'miss:'+id,id==='holed'?'primary':'')).join('')+'</div>'+
      '<div class="pc-actions">'+action('Missed, direction unknown','miss','ghost small')+'</div>':
    '<h3>'+stage+'</h3><div class="pc-actions pc-quick">'+action('Holed','holed','primary')+action('Missed','miss')+'</div>'+
      '<details class="pc-direction-detail"><summary>Log a miss direction</summary><div class="pc-tap-grid">'+directions.map(id=>action(labelFor(id),'miss:'+id)).join('')+'</div></details>';
   return '<div class="pc-play-screen">'+head+'<div class="pc-play-head"><h1>'+m.name+'</h1><p class="muted">'+(m.puttout?'Hole ':'Putt ')+progress+' of '+s.targets.length+(gate?' · Block '+Math.ceil(progress/10)+' of '+Math.ceil(s.targets.length/10)+' · Gate setting '+s.setting:'')+'</p>'+an+'</div>'+
   '<section class="pc-live" aria-labelledby="pc-live-title"><h2 id="pc-live-title">Live results</h2>'+summary(s,true)+'</section>'+
   '<div class="card pc-play pc-thumb-controls">'+chooser+'<p id="pc-error" role="alert">'+error+'</p>'+
   '<div class="pc-actions pc-play-utilities">'+action('Undo last putt','undo','ghost')+' '+action('Pause','pause','ghost')+'</div></div></div>';
  }

  if(sel&&modes[sel]){let m=modes[sel];return head+'<h1>'+m.name+'</h1>'+pairedSetup('exercise:'+sel)+'<p class="muted">'+m.tag+'</p>'+setupArtwork(sel,gameArtwork)+skillSetupNote(sel)+'<p>'+m.description+'</p>'+
   (sel==='gate'?'<div class="tour-switch paired-formats" role="group" aria-label="Putt count">'+[20,30].map(n=>action(n+' putts','count:'+n,gateCount===n?'primary':'',' aria-pressed="'+(gateCount===n)+'"')).join('')+'</div>'+
    '<h3 id="pc-gate-settings">WhyGolf gate setting</h3><div class="pc-gate-settings" role="group" aria-labelledby="pc-gate-settings">'+
    [1,2,3,4].map(n=>action(n,'setting:'+n,gateChoice===n?'primary':'',' aria-pressed="'+(gateChoice===n)+'"')).join('')+'</div>':'')+
   ((sel==='gate'||levelSkills(sel).length)?'<div class="muted">Practice surface'+(sel==='gate'?'':' · level comparisons')+'</div><div class="tour-switch paired-formats" role="group" aria-label="Practice surface">'+
    [['indoor','Indoor / mat'],['outdoor','Outdoor green']].map(([id,label])=>action(label,'surface:'+id,gateSurface===id?'primary':'',' aria-pressed="'+(gateSurface===id)+'"')).join('')+'</div>':'')+

   tagSetupFields()+'<div class="setup-launch pc-setup-launch"><p id="pc-error" role="alert">'+error+'</p>'+action('Back','back','ghost')+action('Start test','start','primary')+'</div>';
  }
  return catalogue();
 }
 function fail(msg){error=msg;const node=document.querySelector('#pc-error');if(node)node.textContent=msg}
 function handle(k){
  error=''; const s=data.active;
  if(k.startsWith('open:')&&!s){sel=k.slice(5);show=null;gateChoice=null;gateCount=20;gateSurface=null;setupTags=[];returnTab='practice';page='performance'}
  else if(k.startsWith('history:')||k.startsWith('stats-history:')){show=Number(k.split(':')[1]);returnTab=k.startsWith('stats-')?'stats':'practice';page='performance'}
  else if(k==='back'){sel=null;show=null;page=returnTab}
  else if(!s&&modes[sel]&&(sel==='gate'&&/^(setting|count|surface):/.test(k)||levelSkills(sel).length&&k.startsWith('surface:'))){
   const [control,value]=k.split(':'),n=Number(value),draft=$('#new-tag')?.value,expanded=$('.tag-editor')?.open;
   if(control==='setting'&&[1,2,3,4].includes(n))gateChoice=n;
   if(control==='count'&&[20,30].includes(n))gateCount=n;
   if(control==='surface'&&['indoor','outdoor'].includes(value))gateSurface=gateSurface===value?null:value;
   render();if(draft&&$('#new-tag'))$('#new-tag').value=draft;if(expanded&&$('.tag-editor'))$('.tag-editor').open=true;return;
  }
  else if(k==='start'&&modes[sel]&&!s){const setting=sel==='gate'?gateChoice:null;if(sel==='gate'&&![1,2,3,4].includes(setting)){document.querySelector('#pc-gate-settings')?.scrollIntoView?.({block:'center'});return fail('Choose a gate setting first.');}
   if(!addSetupTag())return;
   const active={id:sel,version:1,setting,mode:'standard',tags:[...setupTags],sessionId:Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8),started:Date.now(),targets:targets(sel,Math.random,gateCount),attempts:[],...(gateSurface?{surface:gateSurface}:{})};
   if(!commit({...data,active},sessionMobile('exercise:'+sel,setupTags)))return;sel=null}
  else if(k==='pause'&&s){sel=null;page=returnTab;storeExercise()}
  else if(k==='resume'&&s){returnTab=page==='home'?'home':'practice';sel=null;show=null;page='performance'}
  else if(k==='discard'&&s){if(!confirm('Discard this unfinished test? Completed results are kept.'))return;if(!commit({...data,active:null}))return;sel=null}
  else if(k==='undo'&&s){if(s.pending)delete s.pending;else s.attempts.pop();storeExercise()}
  else if(k==='save'&&s&&current(s).i===s.targets.length){const finished={...s,ended:Date.now()};if(!commit({active:null,history:[finished,...data.history]}))return;show=0}
  else if(s&&s.pending&&['cancel-miss','leave-options','adjust-up','adjust-down'].includes(k)){
   if(k==='cancel-miss')delete s.pending;
   else if(k==='leave-options')s.pending.expanded=!s.pending.expanded;
   else s.pending.adjust=Math.max(.5,Math.min(200,s.pending.adjust+(k==='adjust-up'?.5:-.5)));
   storeExercise()
  }
  else if(s&&s.pending&&k==='tap-in'){
   const next={...s,attempts:[...s.attempts]};
   if(!record(next,'miss',{leave:1,direction:s.pending.direction})||!record(next,'holed'))return fail('Could not record the tap-in. Nothing was added.');
   delete next.pending;
   if(!commit({...data,active:next}))return;
   lock=Date.now()+280;
  }
  else if(s&&s.pending&&k.startsWith('leave:')){
   const leave=Number(k.slice(6));if(!record(s,'miss',{leave,direction:s.pending.direction}))return fail('Choose a valid leave distance.');
   delete s.pending;lock=Date.now()+280;storeExercise()
  }
  else if(s&&!s.pending&&(k==='miss'||k.startsWith('miss:'))){
   if(Date.now()<lock)return;
   const direction=k.startsWith('miss:')?k.slice(5):'miss';
   if(direction!=='miss'&&!directions.includes(direction))return;
   if(modes[s.id].puttout){s.pending={direction,adjust:2.5,expanded:false};storeExercise()}
   else if(record(s,'miss',{direction})){lock=Date.now()+280;storeExercise()}
  }
  else if(s&&!s.pending&&['left','through','right','holed'].includes(k)){
   if(Date.now()<lock)return;
   if(record(s,k)){lock=Date.now()+280;storeExercise()}
  }
  render();
  if(k==='save'||k==='start'||k==='back'||k.includes('history:')||k.startsWith('open:')||k==='resume'||k.startsWith('leave:')||k==='tap-in')window.scrollTo(0,0);
 }
 return {meta:id=>modes[id],activeId:()=>data.active?.id??null,catalogue,view,handle,stats,targets,record,current,attach,readData,statsPanel,statsOptions,unfinished,navTab:()=>returnTab==='stats'?'stats':'practice'};
})();
function performance(){return '<section id="pc">'+Perf.view()+'</section>'}
function performanceExercises(){return '<section id="pc" aria-label="Additional putting exercises">'+Perf.catalogue()+'</section>'}
function performanceExerciseStats(tags,exercise){return Perf.statsPanel(tags,exercise)}
function performanceUnfinished(){const exercise=Perf.unfinished();return exercise?'<section id="pc" aria-label="Unfinished exercise">'+exercise+'</section>':''}
document.addEventListener?.('click',e=>{const b=e.target.closest('#pc [data-pa]');if(b)Perf.handle(b.dataset.pa)});
