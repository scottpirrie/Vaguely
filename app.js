document.documentElement.dataset.bsTheme=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";
let QS=[],day="";
const KEY="vaguely-v2";
const fresh=()=>({q:0,r:QS.map(()=>[]),score:QS.map(()=>null),can:false,msg:""});
let s=fresh();
const save=()=>{s.day=day;try{localStorage.setItem(KEY,JSON.stringify(s))}catch(e){}};
const $=id=>document.getElementById(id);
// Edits needed to turn a into b (a swap of neighbouring letters counts as one)
function distance(a,b){
  const d=Array.from({length:a.length+1},(_,i)=>[i,...Array(b.length).fill(0)]);
  for(let j=0;j<=b.length;j++)d[0][j]=j;
  for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++){
    d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]===b[j-1]?0:1));
    if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])d[i][j]=Math.min(d[i][j],d[i-2][j-2]+1);
  }
  return d[a.length][b.length];
}
function isCorrect(guess,answer){
  const allowed=answer.length<=4?0:answer.length<=7?1:2;
  return distance(guess,answer)<=allowed;
}
const words=i=>QS[i].text.split(" ");
const value=i=>words(i).length+1-s.r[i].length;
const max=()=>QS.reduce((n,q,i)=>n+words(i).length,0);

function render(){
  save();
  if(s.score.every(x=>x!==null))record();
  if(s.q>=QS.length)return results();
  const i=s.q,w=words(i),done=s.score[i]!==null,all=s.r[i].length===w.length;
  const last=s.r[i][s.r[i].length-1];
  const won=s.score[i]>0;
  $("app").innerHTML=`<p>Question ${i+1} of ${QS.length}. ${done?"":s.r[i].length?`A correct guess now scores <b>${value(i)}</b>.`:"Tap a blank to reveal a word."}</p>
  <div class="d-flex flex-wrap gap-2 my-4">${w.map((x,j)=>done||s.r[i].includes(j)?`<span class="btn fs-4 pe-none ${won?"btn-success":j===last&&!done?"btn-warning":"btn-outline-secondary"}">${x}</span>`:`<button class="btn btn-secondary fs-4" data-j="${j}" aria-label="Reveal word ${j+1}"><span class="invisible">${x}</span></button>`).join("")}</div>
  ${done?`<div class="alert ${won?"alert-success text-center":"alert-secondary"}" role="status">${won?`<div class="display-6 fw-bold">🎉 Correct!</div><div class="fs-4">+${s.score[i]} point${s.score[i]===1?"":"s"}</div>`:"<b>No points this time.</b>"}<div>The answer is <b class="text-capitalize">${QS[i].answer}</b>.</div></div><button class="btn ${won?"btn-success":"btn-primary"} btn-lg w-100" id="next">${i<QS.length-1?"Next question":"See results"}</button>`:`<div class="input-group mb-2"><input class="form-control" id="g" placeholder="${s.can?"Your guess":"Reveal a word to guess"}" aria-label="Your guess" autocomplete="off" ${s.can?"":"disabled"}><button class="btn btn-primary" id="go" ${s.can?"":"disabled"}>Guess</button></div><button class="btn btn-outline-secondary" id="quit" data-bs-toggle="modal" data-bs-target="#confirm">Give up</button>`}
  <p id="msg" class="text-danger" role="status">${s.msg}</p>`;
  document.querySelectorAll("button[data-j]").forEach(b=>b.onclick=()=>{s.r[i].push(+b.dataset.j);s.can=true;s.msg="";render()});
  if(done){$("next").onclick=()=>{s.q++;s.can=false;s.msg="";render()};return}
  const guess=()=>{
    const g=$("g").value.toLowerCase().trim();if(!g||!s.can)return;
    s.can=false;
    if(isCorrect(g,QS[i].answer)){s.score[i]=value(i);s.msg=""}
    else if(all){s.score[i]=0;s.msg="That was your last guess."}
    else s.msg="Not quite. Reveal another word to guess again.";
    render();
  };
  $("go").onclick=guess;
  $("g").onkeydown=e=>{if(e.key==="Enter")guess()};
  $("yes").onclick=()=>{s.score[i]=0;s.msg="";render()};
}
const STATS="vaguely-stats";
let past={};
function record(){
  try{past=JSON.parse(localStorage.getItem(STATS))||past}catch(e){}
  past[day]={score:s.score,reveals:s.r.map(r=>r.length)};
  try{localStorage.setItem(STATS,JSON.stringify(past))}catch(e){}
}
const sum=a=>a.reduce((x,y)=>x+y,0);
function stats(){
  const dates=Object.keys(past).sort();
  const totals=dates.map(d=>sum(past[d].score));
  let run=0,best=0,prev;
  dates.forEach(d=>{const n=Date.parse(d)/864e5;run=n===prev+1?run+1:1;prev=n;best=Math.max(best,run)});
  const answers=dates.flatMap(d=>past[d].score.map((p,i)=>({p,words:past[d].reveals[i]})));
  const right=answers.filter(a=>a.p>0);
  return [["Games played",dates.length],["Highest score",Math.max(...totals)],["Average score",(sum(totals)/dates.length).toFixed(1)],
    ["Current streak",run],["Best streak",best],["Questions correct",Math.round(100*right.length/answers.length)+"%"],
    ["Words per correct answer",right.length?(sum(right.map(a=>a.words))/right.length).toFixed(1):"–"]];
}
function results(){
  const total=sum(s.score);
  const text=`Vaguely ${day}: ${total}/${max()}\n`+QS.map((q,i)=>words(i).map((x,j)=>s.r[i].includes(j)?"🟨":"⬛").join("")+(s.score[i]?" ✅":" ❌")).join("\n");
  $("app").innerHTML=`<div class="alert ${total?"alert-success":"alert-secondary"} text-center"><h2 class="h5">Today’s score</h2><div class="display-3 fw-bold">${total}<span class="fs-4"> / ${max()}</span></div></div>
  <textarea class="form-control mb-2" rows="4" readonly id="t" aria-label="Your result">${text}</textarea><button class="btn btn-primary w-100" id="copy">Copy result</button>
  <h2 class="h4 mt-4">Your stats</h2><div class="row row-cols-2 g-2">${stats().map(([k,v])=>`<div class="col"><div class="card h-100 text-center"><div class="card-body p-2"><div class="fs-2 fw-bold text-success">${v}</div><div class="small">${k}</div></div></div></div>`).join("")}</div>`;
  $("copy").onclick=async()=>{const b=$("copy");try{await navigator.clipboard.writeText(text);b.textContent="Copied! ✓";b.classList.replace("btn-primary","btn-success")}catch(e){$("t").select();b.textContent="Couldn’t copy. Copy the selected text above.";b.classList.replace("btn-primary","btn-warning")}};
}
async function load(){
  let days;
  try{
    const res=await fetch("questions.json",{cache:"no-cache"});
    if(!res.ok)throw new Error(res.status);
    days=await res.json();
  }catch(e){
    $("app").innerHTML='<p class="alert alert-danger">Today’s questions didn’t load. Refresh to try again.</p>';
    return;
  }
  start(days);
}
function start(days){
  const today=new Date().toLocaleDateString("en-CA");
  days.sort((a,b)=>a.date.localeCompare(b.date));
  const pick=days.find(d=>d.date===today);
  if(!pick){$("app").innerHTML='<p class="alert alert-info">Thanks for testing. More questions will be added soon.</p>';return}
  QS=pick.questions;day=pick.date;
  s=fresh();
  try{const v=JSON.parse(localStorage.getItem(KEY));if(v&&v.day===day)s=v}catch(e){}
  const finished=s.score.every(x=>x!==null);
  if(finished)s.q=QS.length;
  render();
  if(!finished)new bootstrap.Modal("#intro").show();
}
load();
