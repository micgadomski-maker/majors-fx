/* Moduły TradingView (kurs, wykres, kalendarz, heatmapa) i nagłówki z RSS.
   Strona wysyła zdarzenie "majors:show" z {pair, cs}; reszta danych pochodzi z data/*.json. */
{
const $=i=>document.getElementById(i),dark=matchMedia('(prefers-color-scheme:dark)');
const SYM={DXY:'CAPITALCOM:DXY',US500:'FOREXCOM:SPXUSD',SPY:'AMEX:SPY',QQQ:'NASDAQ:QQQ'},sym=p=>SYM[p]??'FX:'+p.replace('/','');
const LAND={EUR:'eu,de,fr,it,es',USD:'us',GBP:'gb',JPY:'jp',CHF:'ch',AUD:'au',NZD:'nz',CAD:'ca'};
const NOTE={DXY:'Kwotowanie DXY z Capital.com; może się nieco różnić od indeksu ICE.',US500:'Na żywo widać CFD na S&P 500 (FOREX.com), który idzie za indeksem kasowym. Kontrakt ES jest notowany wyżej, a wsparcia i opory niżej dotyczą kontraktu ES.',SPY:'Notowania giełdowe są tu opóźnione o 15 minut.',QQQ:'Notowania giełdowe są tu opóźnione o 15 minut.'};
const theme=()=>dark.matches?'dark':'light',esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');

/* jeden moduł TradingView; po błędzie zostaje link do TradingView */
function tv(el,name,cfg,h,label,link){
  const box=document.createElement('div'),w=document.createElement('div'),c=document.createElement('div'),s=document.createElement('script');
  box.className='tradingview-widget-container';w.className='tradingview-widget-container__widget';w.style.height=h+'px';
  c.className='tradingview-widget-copyright';c.innerHTML=`<a href="${esc(link)}" rel="noopener nofollow" target="_blank">${esc(label)}</a> od TradingView`;
  s.src=`https://s3.tradingview.com/external-embedding/embed-widget-${name}.js`;s.async=true;s.textContent=JSON.stringify(cfg);
  s.onerror=()=>{w.className='frame wait';w.textContent='Moduł TradingView się nie wczytał. Otwórz go linkiem poniżej.'};
  box.append(w,c,s);el.replaceChildren(box);return box;
}
/* moduł pod spodem ekranu wczytuje się dopiero, gdy jest blisko */
const io=new IntersectionObserver(es=>{for(const e of es)if(e.isIntersecting&&e.target.fill){const f=e.target.fill;e.target.fill=null;f()}},{rootMargin:'300px'});
const lazy=(el,f)=>{el.replaceChildren();el.fill=f;io.unobserve(el);io.observe(el)};

let cur=null,key='';
function live(d){
  cur=d;const k=d.pair+theme();if(k===key)return news();key=k;
  const p=d.pair,S=sym(p),page='https://pl.tradingview.com/symbols/'+S.replace(':','-')+'/',t=theme(),etf=p==='SPY'||p==='QQQ',root=document.documentElement;
  root.classList.remove('live-ok');
  const q=tv($('lq'),'single-quote',{symbol:S,width:'100%',isTransparent:true,colorTheme:'dark',locale:'pl'},72,'Kurs '+p,page);
  /* zapisany kurs znika z nagłówka dopiero, gdy moduł na żywo naprawdę się pojawi */
  const ok=()=>{if(q.isConnected&&q.querySelector('iframe'))root.classList.add('live-ok')};new MutationObserver((_,o)=>{ok();if(q.querySelector('iframe'))o.disconnect()}).observe(q,{childList:true,subtree:true});
  tv($('lc'),'advanced-chart',{autosize:true,symbol:S,interval:etf?'30':'60',timezone:'Europe/Warsaw',theme:t,style:'1',locale:'pl',hide_side_toolbar:true,allow_symbol_change:false,save_image:false,calendar:false,support_host:'https://www.tradingview.com'},410,'Wykres '+p,page);
  $('ln').textContent=NOTE[p]??'Kurs i wykres odświeżają się same. Źródło notowań: FXCM.';
  $('lcal').hidden=!!etf;
  if(!etf)lazy($('lcalw'),()=>tv($('lcalw'),'events',{colorTheme:t,isTransparent:true,width:'100%',height:460,locale:'pl',importanceFilter:'0,1',countryFilter:d.cs.map(c=>LAND[c]).join(',')},460,'Kalendarz ekonomiczny','https://pl.tradingview.com/economic-calendar/'));
  if(etf){mapmode(mm);lazy($('lmap'),()=>tv($('lmap'),'stock-heatmap',{dataSource:p==='SPY'?'SPX500':'NASDAQ100',blockSize:'market_cap_basic',blockColor:'change',grouping:'sector',locale:'pl',colorTheme:t,hasTopBar:false,isDataSetEnabled:false,isZoomEnabled:true,hasSymbolTooltip:true,isMonoSize:false,width:'100%',height:'600'},600,'Heatmapa akcji','https://pl.tradingview.com/heatmap/stock/'))}
  all=null;more=false;news();
}
addEventListener('majors:show',e=>live(e.detail));
dark.addEventListener('change',()=>cur&&live(cur));

/* heatmapa: na żywo albo zapisana */
let mm='l';
function mapmode(m){mm=m;for(const b of $('lmapt').children)b.setAttribute('aria-pressed',b.dataset.m===m);$('lmap').hidden=m!=='l';for(const e of document.querySelectorAll('#s-mapa>.card,#s-mapa>.acts'))e.hidden=m==='l';if(m!=='l')dispatchEvent(new Event('majors:map'))}
$('lmapt').onclick=e=>{const b=e.target.closest('button');if(b)mapmode(b.dataset.m)};

/* wiadomości: news.json odświeżany na GitHubie co ok. 15 minut */
let N=null,all=null,more=false; /* all=null: szerszy filtr włącza się sam, gdy o parze są mniej niż 3 nagłówki */
const ago=t=>{const m=Math.round((Date.now()-new Date(t))/6e4),d=new Date(t),hm=d.toLocaleTimeString('pl',{hour:'2-digit',minute:'2-digit'}),day=x=>x.toDateString();return m<1?'teraz':m<60?m+' min':day(d)===day(new Date())?hm:d.getDate()+'.'+String(d.getMonth()+1).padStart(2,'0')+'<br>'+hm};
function news(){
  if(!cur)return;const p=cur.pair,idx=!p.includes('/'),box=$('nws');
  if(!N){$('nwf').hidden=true;$('nwt').textContent='';if(N===false&&!box.querySelector('iframe'))lazy(box,()=>tv(box,'timeline',{feedMode:'all_symbols',displayMode:'compact',isTransparent:true,colorTheme:theme(),locale:'en',width:'100%',height:460},460,'Wiadomości','https://www.tradingview.com/news/'));return}
  const [a,b]=p.split('/'),own=i=>idx?i.k.includes(p==='SPY'?'US500':p):i.k.includes(p)||i.k.includes(a)&&i.k.includes(b),wide=i=>idx?(p==='DXY'?i.k.includes('USD'):i.k.includes('US500')||i.k.includes('QQQ')):[a,b].some(c=>c!=='USD'&&i.k.includes(c));
  all??=N.items.filter(own).length<3;
  const L=N.items.filter(i=>all?wide(i)||own(i):own(i)),cut=more?L:L.slice(0,8),n2=idx?(p==='DXY'?'Cały USD':'Rynek akcji'):[a,b].filter(c=>c!=='USD').join(' i ');
  $('nwf').hidden=false;$('nwf').innerHTML=`<button data-a="0" aria-pressed="${!all}">${p==='SPY'||p==='US500'?'S&amp;P 500':p==='QQQ'?'Nasdaq 100':p}</button><button data-a="1" aria-pressed="${all}">${n2}</button>`;
  $('nwt').textContent='Sprawdzone '+new Date(N.t).toLocaleString('pl',{day:'numeric',month:'2-digit',hour:'2-digit',minute:'2-digit'})+'. Nagłówki po angielsku.';
  box.innerHTML=(cut.map(i=>`<div class="nw"><time datetime="${esc(i.t)}">${ago(i.t)}</time><div><a href="${i.u.startsWith('https://')?esc(i.u):'#'}" target="_blank" rel="noopener">${esc(i.h)}</a><small>${esc(i.s)}</small></div></div>`).join('')||`<p class="sm mute">Brak nagłówków o ${esc(p)} z ostatnich dni. Sprawdź szerszy filtr wyżej.</p>`)+(L.length>8?`<button class="btn alt" data-more style="border:0;width:100%;margin-top:12px">${more?'Pokaż mniej':'Pokaż wszystkie '+L.length}</button>`:'');
}
$('nwf').onclick=e=>{const b=e.target.closest('button');if(b){all=b.dataset.a==='1';more=false;news()}};
$('nws').addEventListener('click',e=>{if(e.target.closest('[data-more]')){more=!more;news()}});
const getNews=()=>fetch('news.json',{cache:'no-store'}).then(r=>{if(!r.ok)throw 0;return r.json()}).then(j=>{N=Array.isArray(j.items)&&j.items.length?j:false}).catch(()=>{N??=false}).then(news);

/* samo odświeżanie: po powrocie do karty i co 3 minuty, gdy strona jest widoczna */
let last=Date.now();getNews();
const pull=()=>{if(document.hidden||Date.now()-last<6e4)return;last=Date.now();getNews();dispatchEvent(new Event('majors:reload'))};
document.addEventListener('visibilitychange',pull);setInterval(pull,18e4);
}
