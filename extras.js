/* Personal touches: greeting, streak, celebration. Loaded after app.js */
const NAME = 'Champ';   // <-- put your friend's name here
const MSGS = ['Proud of you! 💪','That set was beautiful ❤️','Look at you go! 🔥','Stronger every day 💫','One rep closer to the goal 🎯'];

function hello(){
  const h = new Date().getHours();
  $('#hi').textContent = `${h<12?'Good morning':h<18?'Good afternoon':'Good evening'}, ${NAME} ❤️`;
  const days = new Set(D.log.map(l => l.date)), d = new Date(); let s = 0;
  if(!days.has(d.toISOString().slice(0,10))) d.setDate(d.getDate()-1);
  while(days.has(d.toISOString().slice(0,10))){ s++; d.setDate(d.getDate()-1); }
  $('#streak').textContent = s ? `🔥 ${s}-day streak. Keep it going!` : "Ready when you are. Log today's workout 💪";
}

function cheer(){
  $('#cm').textContent = MSGS[Math.floor(Math.random()*MSGS.length)];
  const c = $('#cheer'); c.classList.add('on');
  for(let i=0;i<14;i++){
    const e = document.createElement('i'); e.textContent = '❤'; e.className = 'fl';
    e.style.cssText = `left:${Math.random()*100}%;animation-delay:${Math.random()*.6}s;font-size:${14+Math.random()*18}px`;
    c.appendChild(e); setTimeout(() => e.remove(), 2800);
  }
  setTimeout(() => c.classList.remove('on'), 2600);
}
$('#cheer').onclick = () => $('#cheer').classList.remove('on');
$('#addLog').addEventListener('click', () => { if($('#jx').value && $('#jw').value) cheer(); });

const _render = render;                       // refresh greeting/streak whenever data refreshes
render = function(){ _render(); hello(); };
hello();
