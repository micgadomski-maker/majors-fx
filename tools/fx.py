#!/usr/bin/env python3
"""Godzinowe kursy 8 walut do zakładki „Ogólna”: fx.py <plik wyjściowy> [starsze pliki fx.json...]
Źródło: api.exchangerate.fun (darmowe, bez klucza, odświeżane co godzinę). API podaje tylko kurs bieżący,
więc historia tygodnia powstaje z kolejnych przebiegów: stary plik + nowy odczyt.
fx.py --wait: czeka, aż źródło poda kurs z bieżącej godziny (zwykle 10–30 minut po pełnej), najdłużej do 35. minuty.
Wiersz: [czas unix, EUR, GBP, JPY, CHF, AUD, NZD, CAD], ile jednostek waluty za 1 USD."""
import datetime as D,json,math,pathlib,sys,time,urllib.request as U
from zoneinfo import ZoneInfo
URL='https://api.exchangerate.fun/latest?base=USD';CC=['EUR','GBP','JPY','CHF','AUD','NZD','CAD'];PL,NY=ZoneInfo('Europe/Warsaw'),ZoneInfo('America/New_York')
def closed(t):
    '''rynek FX: od niedzieli 17:00 do piątku 17:00 czasu Nowego Jorku (w Polsce zwykle 23:00)'''
    d=D.datetime.fromtimestamp(t,NY);w,h=d.weekday(),d.hour+d.minute/60
    return w==5 or w==4 and h>17 or w==6 and h<17
def starts(t):
    '''początek tygodnia rynkowego i dnia (0:00 w Polsce) dla odczytu t'''
    n=D.datetime.fromtimestamp(t,NY);s=(n-D.timedelta(days=(n.weekday()+1)%7)).replace(hour=17,minute=0,second=0,microsecond=0)
    return int(s.timestamp()),int(D.datetime.fromtimestamp(t,PL).replace(hour=0,minute=0,second=0,microsecond=0).timestamp())
def good(r): return len(r)==8 and all(isinstance(x,(int,float)) and x>0 for x in r) and 100<r[3]<250 and all(.3<r[i]<3 for i in(1,2,4,5,6,7))
def wait():
    while True:
        n=time.time();h=int(n//3600)*3600
        if closed(n) or n-h>=2100: return print('bez czekania' if n-h>=2100 else 'rynek zamknięty')
        try:
            t=int(json.loads(U.urlopen(U.Request(URL,headers={'User-Agent':'MajorsFX personal dashboard'}),timeout=20).read())['timestamp'])
            if t>=h: return print('jest kurs z bieżącej godziny')
            print(D.datetime.fromtimestamp(n,PL).strftime('%H:%M'),'jest jeszcze kurs z',D.datetime.fromtimestamp(t,PL).strftime('%H:%M'),flush=True)
        except Exception as e: print(f'UWAGA: {type(e).__name__}',flush=True)
        time.sleep(150)
def main():
    rows={}
    for a in sys.argv[2:]:
        try:
            for r in json.loads(pathlib.Path(a).read_text('utf-8'))['rows']:
                if good(r): rows.setdefault(int(r[0]),r)
        except Exception as e: print(f'UWAGA {a}: {type(e).__name__}')
    try:
        q=U.urlopen(U.Request(URL,headers={'User-Agent':'MajorsFX personal dashboard','Origin':'https://micgadomski-maker.github.io'}),timeout=20)
        print('odczyt z przeglądarki (CORS):',q.headers.get('Access-Control-Allow-Origin') or 'nie');j=json.loads(q.read())
        r=[int(j['timestamp'])]+[float(j['rates'][c]) for c in CC];last=rows[max(rows)] if rows else None
        jump=max(abs(math.log(r[i]/last[i])) for i in range(1,8)) if last else 0
        if not good(r): print('UWAGA: odczyt poza zakresem, pomijam',r)
        elif closed(r[0]): print('Rynek zamknięty, bez nowego odczytu')
        elif jump>.05: print(f'UWAGA: skok {jump:.1%} wobec poprzedniego odczytu, pomijam')
        else: print('nowy odczyt' if r[0] not in rows else 'odczyt już jest',D.datetime.fromtimestamp(r[0],PL));rows[r[0]]=r
    except Exception as e: print(f'UWAGA {URL}: {type(e).__name__} {e}')
    if not rows: sys.exit('Brak kursów.')
    m=max(t for t in rows if not closed(t));R=[rows[t] for t in sorted(rows) if t>m-9*86400 and not closed(t)]
    pathlib.Path(sys.argv[1]).write_text(json.dumps({'cc':CC,'week':starts(m)[0],'day':starts(m)[1],'rows':R},separators=(',',':')),'utf-8');print(sys.argv[1],len(R),'wierszy')
if __name__=='__main__': wait() if '--wait' in sys.argv else main()
