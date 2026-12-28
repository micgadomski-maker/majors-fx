#!/usr/bin/env python3
"""Składa wersję webową z aplikacji.
make_web.py <katalog aplikacji> <katalog strony>        strona i dane
make_web.py --data <katalog z plikami json> <katalog strony>   same dane (codzienne aktualizacje)
index.html = strona aplikacji + miejsca na moduły na żywo; data/*.json bez planów z journala.
Repozytorium jest publiczne: przy danych prywatnych skrypt niczego nie zapisuje i kończy się błędem."""
import json,pathlib,re,sys
NAMES=('market','calendar','banks','fxs','index','stocks')
def data(src,W):
    out={}
    for n in NAMES:
        f=src/f'{n}.json'
        if not f.exists(): continue
        d=json.loads(f.read_text('utf-8'))
        if n=='market':
            for q in d['pairs'].values(): q['plan']=''
        out[n]=json.dumps(d,ensure_ascii=False,separators=(',',':'))
    if not out: sys.exit('BŁĄD: brak plików json w '+str(src))
    bad=[n for n,t in out.items() if re.search(r'ftmo|micha[łl]\b|drawdown|equity curve|saldo konta',t,re.I)]
    if bad: sys.exit('BŁĄD, dane prywatne w: '+', '.join(bad)+'. Nic nie zapisano.')
    (W/'data').mkdir(exist_ok=True);ch=[]
    for n,t in out.items():
        f=W/'data'/f'{n}.json'
        if not f.exists() or f.read_text('utf-8')!=t: f.write_text(t,'utf-8');ch.append(n)
    print('OK, zmienione: '+(', '.join(ch) or 'nic'))
if sys.argv[1]=='--data': data(pathlib.Path(sys.argv[2]),pathlib.Path(sys.argv[3]));sys.exit()
A,W=map(pathlib.Path,sys.argv[1:3]);h=(A/'index.html').read_text('utf-8')
# fragmenty tylko dla wersji prywatnej: wycinane, a gdy coś zostanie, nic nie zapisujemy
h=re.sub(r'/\*P\[\*/.*?/\*\]P\*/|<!--P\[-->.*?<!--\]P-->','',h,flags=re.S)
if re.search(r"P\[|\]P|JOURNAL|s-pozycje|get\('trades'\)",h): sys.exit('BŁĄD: w stronie został fragment prywatny. Nic nie zapisano.')
if (W/'data'/'trades.json').exists(): sys.exit('BŁĄD: data/trades.json nie może być w katalogu strony.')
def R(a,b,k=1):
    global h
    if h.count(a)!=k: sys.exit(f'BŁĄD: wzorzec występuje {h.count(a)} razy zamiast {k}: {a[:80]}')
    h=h.replace(a,b)
h=re.sub(r'<meta name="claude:search"[^>]*>\n','',h)
R('<title>Majors FX</title>','''<title>Majors FX</title>
<meta name="robots" content="noindex,nofollow">
<meta name="theme-color" content="#14233A">
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="icon-192.png"><link rel="apple-touch-icon" href="icon-192.png">
<meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Majors FX">''')
R('</style>\n</head>','</style>\n<link rel="stylesheet" href="live.css">\n</head>')
R('  <p class="st"><span id="stan">','  <div id="lq"></div>\n  <p class="st"><span id="stan">')
R('<main>\n','''<main>
<section id="s-live"><h2><i class="dotl"></i>Na żywo</h2><div id="lc" style="min-height:410px"></div><p class="sm mute" id="ln" style="margin-top:4px"></p></section>
''')
R('  <div class="vs" id="earnb" hidden>','  <div class="vs" id="lcal"><h3>Publikacje na żywo</h3><div id="lcalw" class="frame" style="min-height:460px"></div></div>\n  <div class="vs" id="earnb" hidden>')
R('  <h2 id="maph"></h2>\n','  <h2 id="maph"></h2>\n  <div class="flt" id="lmapt" role="group" aria-label="Źródło heatmapy"><button data-m="l">Na żywo</button><button data-m="z">Zapisana</button></div>\n  <div id="lmap" style="min-height:600px"></div>\n')
R('<p class="sm mute" id="foot"','''<section id="s-newsy">
  <h2>Wiadomości</h2>
  <div class="flt" id="nwf" role="group" aria-label="Zakres wiadomości" hidden></div>
  <div class="card" id="nws"></div>
  <p class="sm mute" id="nwt" style="margin-top:8px"></p>
</section>
<p class="sm mute" id="foot"''')
R("ETF=['kurs','mapa','wolumen','aktywne','sektory']","ETF=['kurs','mapa','wolumen','aktywne','sektory','newsy']")
R("banki:'Banki',","banki:'Banki',newsy:'Newsy',")
R("'kalendarz','banki']","'kalendarz','banki','newsy']",2);R("'kalendarz','prognozy']","'kalendarz','prognozy','newsy']")
R("if(b)$('s-'+b.dataset.s).scrollIntoView","if(b)$('s-'+(b.dataset.s===tabs[0]&&pair!=='SETUPY'?'live':b.dataset.s)).scrollIntoView")
R("  foot();\n  if(isI(p))return index(p);","  foot();dispatchEvent(new CustomEvent('majors:show',{detail:{pair:p,cs:CS()}}));\n  if(isI(p))return index(p);")
R("return L.map(l=>l.h).join('')+F.arts","return L.map(l=>l.h).join('')+'<p class=\"sm mute art\">Odległości liczone od zapisanego kursu, nie od notowania na żywo.</p>'+F.arts")
R("const get=n=>fetch(","addEventListener('majors:map',()=>K&&isE(pair)&&treemap());\nconst get=n=>fetch(")
R("Promise.all([...['market'","const load=()=>Promise.all([...['market'")
R(".then(r=>{[M,C,B,X,I,K]=r;",".then(r=>{const sg=JSON.stringify(r);if(sg===load.s)return;load.s=sg;[M,C,B,X,I,K]=r;")
R("  let ow=0;const ro=new ResizeObserver","  if(load.r)return;load.r=1;let ow=0;const ro=new ResizeObserver")
R("}).catch(()=>{$('stan').textContent='Nie udało się wczytać danych. Odśwież stronę.'});","}).catch(e=>{console.error(e);if(!M)$('stan').textContent='Nie udało się wczytać danych. Odśwież stronę.'});\nload();addEventListener('majors:reload',load);")
# zakładka „Ogólna”: siła walut (sila.js, fx.json)
R('<button data-g="3">Setupy</button>','<button data-g="4">Ogólna</button><button data-g="3">Setupy</button>')
R("GN=['Majors','Crossy','Indeksy','Setupy'],PAIRS=[...GROUPS.flat(),'SETUPY'],lastIn=['EUR/USD','GBP/AUD','DXY','SETUPY']","GN=['Majors','Crossy','Indeksy','Setupy','Ogólna'],PAIRS=[...GROUPS.flat(),'SETUPY','SILA'],lastIn=['EUR/USD','GBP/AUD','DXY','SETUPY','SILA']")
R("p!=='SETUPY'&&(!isI(p)","p!=='SETUPY'&&p!=='SILA'&&(!isI(p)")
R("uwagi:'Uwagi'};","uwagi:'Uwagi',sila:'Siła'};")
R("SETUPY:['kupno','sprzedaz','uwagi']};","SETUPY:['kupno','sprzedaz','uwagi'],SILA:['sila']};")
R("function show(p){\n","""function show(p){
  document.body.classList.toggle('og',p==='SILA');
  if(p==='SILA'){pair=p;mem.set('para',p);layout(p);for(const b of $('seg').children){b.setAttribute('aria-pressed',b.dataset.g==='4');if(b.dataset.g==='2')b.hidden=!I}
    $('pair').textContent='Siła walut';$('px').textContent=$('pxl').textContent='';dispatchEvent(new Event('majors:sila'));return}
""")
R("if(pair==='SETUPY')return;","if(pair==='SETUPY'||pair==='SILA')return;")
R('<section id="s-newsy">','''<section id="s-sila" hidden>
  <div class="sg"><div class="sh"><h2>Od początku tygodnia</h2><span class="sm mute num" id="hw"></span></div><div class="card"><div class="sgp" id="gw"></div><div class="slg" id="lw" role="group" aria-label="Legenda: tydzień"></div></div></div>
  <div class="sg"><div class="sh"><h2 id="td">Od początku dnia</h2><span class="sm mute num" id="hd"></span></div><div class="card"><div class="sgp" id="gd"></div><div class="slg" id="ld" role="group" aria-label="Legenda: dzień"></div></div></div>
  <p class="sm mute" style="margin-top:12px">Dotknij waluty w legendzie, aby ją wyróżnić. Przesuń palcem po wykresie, aby zobaczyć wartości z wybranej godziny.</p>
  <p class="sm mute" id="sn2" style="margin-top:8px"></p>
</section>
<section id="s-newsy">''')
R('</script>\n</body>','</script>\n</body>'); i=h.rindex('<script>\n{'); h=h[:i]+'<script src="live.js"></script>\n<script src="sila.js"></script>\n'+h[i:]
(W/'index.html').write_text(h,'utf-8');data(A/'data',W)
