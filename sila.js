/* Zakładka „Ogólna”: siła 8 walut od początku tygodnia i od początku dnia.
   Dane: fx.json (tools/fx.py), wiersz = [czas unix, ile EUR, GBP, JPY, CHF, AUD, NZD, CAD za 1 USD].
   Siła waluty = jej średnia zmiana wobec siedmiu pozostałych, w procentach. */
{
const $=i=>document.getElementById(i),CC=['USD','EUR','GBP','JPY','CHF','AUD','NZD','CAD'],on=()=>document.body.classList.contains('og'),any=()=>on()||document.body.classList.contains('st'),send=()=>{if(D)dispatchEvent(new CustomEvent('majors:fx',{detail:D}))};
const f=(o,t)=>new Intl.DateTimeFormat('pl-PL',{timeZone:'Europe/Warsaw',...o}).format(t*1e3),hm=t=>f({hour:'2-digit',minute:'2-digit'},t),dn=t=>f({weekday:'short'},t).replace('.','').replace('niedz','nd').replace('pon','pn').replace('wto','wt').replace('sobota','sob'),dm=t=>+f({day:'numeric'},t)+'.'+f({month:'2-digit'},t).padStart(2,'0'),day=t=>f({year:'numeric',month:'2-digit',day:'2-digit'},t);
const pc=v=>{const s=Math.abs(v).toFixed(2);return(+s?v>0?'+':'−':'')+s.replace('.',',')+'%'};
let D=null,err=false,pick=null,last=0;const S={w:null,d:null};

/* odczyty od chwili t0; punktem zero jest ostatni odczyt nie późniejszy niż t0 (najwyżej 3 h starszy) */
function series(t0){
  let i=D.rows.findIndex(r=>r[0]>=t0);if(i<0)return null;
  if(D.rows[i][0]>t0&&i&&D.rows[i-1][0]>t0-10800&&D.rows[i-1][0]>=D.week)i--;
  const R=D.rows.slice(i),b=R[0];
  return R.map(r=>{const c=CC.map((_,k)=>k?-Math.log(r[k]/b[k]):0),m=c.reduce((x,y)=>x+y)/8;return{t:Math.max(r[0],t0),v:c.map(x=>(x-m)*800/7)}});
}
const step=r=>[.02,.05,.1,.2,.5,1,2,5].find(s=>r/s<=4.5)??10;
function chart(k){
  const s=S[k],el=$('g'+k),W=el.clientWidth;if(!W)return;
  if(!s||s.length<2){el.innerHTML=`<p class="mute" style="padding:28px 0">Za mało odczytów od początku ${k==='d'?'dnia':'tygodnia'}. Linie pojawią się po następnym, zwykle w ciągu godziny.</p>`;$('l'+k).innerHTML='';return}
  const H=212,ml=48,mr=40,mt=10,mb=24,all=s.flatMap(p=>p.v);let lo=Math.min(0,...all),hi=Math.max(0,...all);const pad=Math.max((hi-lo)*.05,.01);lo-=pad;hi+=pad;
  const t0=s[0].t,t1=s.at(-1).t,x=t=>ml+(t-t0)/(t1-t0)*(W-ml-mr),y=v=>mt+(hi-v)/(hi-lo)*(H-mt-mb),st=step(hi-lo);let g='';
  for(let v=Math.ceil(lo/st)*st;v<=hi;v+=st){const z=Math.abs(v)<1e-9;g+=`<line x1="${ml}" x2="${W-mr}" y1="${y(v)}" y2="${y(v)}" stroke="var(${z?'--mute':'--line'})"/><text x="${ml-6}" y="${y(v)+4.5}" text-anchor="end" fill="var(--mute)">${z?'0':(v>0?'+':'−')+Math.abs(v).toFixed(st<.1?2:st%1?1:0).replace('.',',')+'%'}</text>`}
  /* oś czasu: godziny, a gdy zakres jest dłuższy niż półtorej doby, dni od północy */
  const hrs=(t1-t0)/3600,long=hrs>36,hs=[1,2,3,4,6,12].find(h=>hrs/h*46<=W-ml-mr)??12;let px=-99;
  for(let t=Math.ceil(t0/3600)*3600;t<=t1;t+=3600){const h=+f({hour:'2-digit',hourCycle:'h23'},t),X=x(t);if(long?h||t1-t<14400&&t1-t:h%hs)continue;if(X-px<(long?30:40)||X>W-mr+2)continue;px=X;
    g+=`<line x1="${X}" x2="${X}" y1="${H-mb}" y2="${H-mb+4}" stroke="var(--line)"/><text x="${X}" y="${H-6}" text-anchor="middle" fill="var(--mute)">${long?dn(t):hm(t)}</text>`}
  const o=CC.map((c,i)=>({c,i,y:y(s.at(-1).v[i])})).sort((a,b)=>a.y-b.y);o.forEach((q,j)=>q.l=Math.max(q.y,j?o[j-1].l+14:mt+5));
  let e=H-mb+2;for(let j=7;j>=0;j--){o[j].l=Math.min(o[j].l,e);e=o[j].l-14}
  const dim=i=>pick!=null&&pick!==i,ord=[...o].sort((a,b)=>(a.i===pick)-(b.i===pick));
  for(const q of ord){const d=dim(q.i)?' opacity=".16"':'',E=W-mr;
    g+=`<g${d} style="color:var(--c${q.i})"><path d="M${s.map(p=>x(p.t).toFixed(1)+' '+y(p.v[q.i]).toFixed(1)).join('L')}" fill="none" stroke="currentColor" stroke-width="${pick===q.i?3:2}" stroke-linejoin="round" stroke-linecap="round"/><path d="M${E+2} ${q.y}L${E+9} ${q.l}" stroke="currentColor" fill="none"/><text x="${E+12}" y="${q.l+4.5}" fill="var(--ink)" font-weight="600">${q.c}</text></g>`}
  const r=CC.map((c,i)=>[c,s.at(-1).v[i]]).sort((a,b)=>b[1]-a[1]);
  el.innerHTML=`<svg width="${W}" height="${H}" role="img" aria-label="Siła walut ${k==='w'?'od początku tygodnia':'od początku dnia'}: ${r.map(a=>a[0]+' '+pc(a[1])).join(', ')}">${g}<g class="cur"></g></svg>`;
  el.geo={s,x,H,mt,mb};legend(k);
}
/* legenda od najmocniejszej do najsłabszej; przy przesuwaniu po wykresie pokazuje wartości z danej godziny */
function legend(k,at){
  const s=S[k],p=s[at??s.length-1],r=CC.map((c,i)=>i).sort((a,b)=>s.at(-1).v[b]-s.at(-1).v[a]);
  $('l'+k).innerHTML=r.map(i=>`<button data-c="${i}" aria-pressed="${pick===i}"${pick!=null&&pick!==i?' class="dim"':''}><span><i style="background:var(--c${i})"></i>${CC[i]}</span><b class="num">${pc(p.v[i])}</b></button>`).join('');
  $('h'+k).textContent=dn(p.t)+', '+hm(p.t);
}
function scrub(k,ev){
  const el=$('g'+k),g=el.geo;if(!g||!S[k]||S[k].length<2)return;const X=ev.clientX-el.getBoundingClientRect().left;let j=0;g.s.forEach((p,i)=>{if(Math.abs(g.x(p.t)-X)<Math.abs(g.x(g.s[j].t)-X))j=i});
  el.querySelector('.cur').innerHTML=`<line x1="${g.x(g.s[j].t)}" x2="${g.x(g.s[j].t)}" y1="${g.mt}" y2="${g.H-g.mb}" stroke="var(--ink)" stroke-dasharray="3 3"/>`;legend(k,j);
}
function draw(){
  if(!on())return;
  if(!D){$('stan').textContent=err?'Kursy chwilowo się nie wczytały. Odśwież stronę.':'Wczytuję kursy…';$('verdict').textContent='';return}
  S.w=series(D.week);S.d=series(D.day);const n=D.rows.at(-1)[0],now=day(n)===day(Date.now()/1e3);
  $('stan').textContent=`Ostatni kurs: ${dn(n)} ${dm(n)}, ${hm(n)}`;$('pxl').textContent='';
  const best=(s,l)=>{if(!s||s.length<2)return'';const r=CC.map((c,i)=>[c,s.at(-1).v[i]]).sort((a,b)=>b[1]-a[1]);return`${l}: najmocniejszy <b>${r[0][0]}</b> ${pc(r[0][1])}, najsłabszy <b>${r[7][0]}</b> ${pc(r[7][1])}.`};
  $('verdict').innerHTML=[best(S.w,'Tydzień'),best(S.d,now?'Dzisiaj':'Ostatni dzień')].filter(Boolean).join('<br>');
  $('td').textContent=now?'Od początku dnia':`Ostatni dzień (${dn(D.day)} ${dm(D.day)})`;$('hw').textContent=$('hd').textContent='';chart('w');chart('d');
  $('sn2').textContent=`Siła to średnia zmiana waluty wobec siedmiu pozostałych. Tydzień liczony od otwarcia rynku w niedzielę (${dm(D.week)}, ${hm(D.week)}), dzień od 0:00 czasu polskiego. Kursy odświeżają się co godzinę: exchangerate.fun. Materiał informacyjny, nie rekomendacja.`;
}
/* początek tygodnia rynkowego (nd 17:00 w Nowym Jorku) i dnia (0:00 w Polsce), jak w tools/fx.py */
const clock=(t,z)=>{const p=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:z,weekday:'short',hour:'numeric',minute:'numeric',second:'numeric',hourCycle:'h23'}).formatToParts(t*1e3).map(x=>[x.type,x.value]));return['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].indexOf(p.weekday)*86400+p.hour*3600+p.minute*60+ +p.second};
const open=t=>{const c=clock(t,'America/New_York');return c>=61200&&c<=493200};
/* gdy zapisany kurs ma ponad godzinę, strona dobiera najnowszy prosto ze źródła */
let api=0;
const top=()=>{const n=Date.now()/1e3,l=D?.rows.at(-1);if(!l||!any()||n-l[0]<3900||!open(n)||Date.now()-api<6e5)return;api=Date.now();
  return fetch('https://api.exchangerate.fun/latest?base=USD').then(r=>r.json()).then(j=>{const t=+j.timestamp,w=[t,...D.cc.map(c=>+j.rates[c])];
    if(!(t>D.rows.at(-1)[0])||!open(t)||w.some((x,i)=>!(x>0)||i&&Math.abs(Math.log(x/l[i]))>.05))return;
    D.rows.push(w);D.week=t-clock(t,'America/New_York')+61200;D.day=t-clock(t,'Europe/Warsaw')%86400;draw();send()}).catch(()=>{})};
const get=()=>{if(Date.now()-last<6e4&&D){draw();send();return top()}last=Date.now();fetch('fx.json',{cache:'no-store'}).then(r=>{if(!r.ok)throw 0;return r.json()}).then(j=>{if(!j.rows?.length)throw 0;D=j;err=false}).catch(()=>{err=true}).then(()=>{draw();send();return top()})};
for(const k of'wd'){
  $('l'+k).onclick=e=>{const b=e.target.closest('button');if(!b)return;const c=+b.dataset.c;pick=pick===c?null:c;draw();$('l'+k).querySelector(`[data-c="${c}"]`)?.focus({preventScroll:true})};
  const g=$('g'+k),end=()=>{if(!g.geo||!S[k]||S[k].length<2)return;const c=g.querySelector('.cur');if(c)c.innerHTML='';legend(k)};
  for(const n of['pointerdown','pointermove'])g.addEventListener(n,e=>scrub(k,e));for(const n of['pointerleave','pointerup','pointercancel'])g.addEventListener(n,end);
}
addEventListener('majors:sila',()=>{draw();get()});addEventListener('majors:reload',()=>any()&&get());addEventListener('majors:fxget',get);
let w0=0;new ResizeObserver(()=>{const w=$('gw').clientWidth;if(w&&w!==w0){w0=w;D&&draw()}}).observe($('gw'));
}
