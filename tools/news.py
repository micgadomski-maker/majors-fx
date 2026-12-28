#!/usr/bin/env python3
"""Pobiera nagłówki z RSS i zapisuje news.json: news.py <plik wyjściowy> [stary news.json albo pliki .xml do próby]
Bierze tylko tytuł, link i czas; oznacza pary i waluty, których dotyczy nagłówek."""
import datetime as D,email.utils as E,html,json,pathlib,re,sys,urllib.request as U,xml.etree.ElementTree as X
# ActionForex: RSS do użytku niekomercyjnego, z podaniem źródła i linkiem do artykułu. FXStreet odmawia dostępu z GitHuba (403), więc go nie odpytujemy.
FEEDS=[('ActionForex','https://www.actionforex.com/feed/')]
PAIRS='EUR/USD GBP/USD AUD/USD NZD/USD USD/CHF USD/JPY GBP/AUD GBP/NZD EUR/AUD EUR/NZD EUR/CAD GBP/CAD'.split()
KW={'EUR':r'\beuro?\b|EUR|eurozone|euro area|\bECB\b|Lagarde|German|France|French','GBP':r'GBP|pound|sterling|\bBoE\b|Bank of England|\bUK\b|Bailey|gilt',
'JPY':r'JPY|\byen\b|\bBoJ\b|Bank of Japan|Ueda|Japan','CHF':r'CHF|swiss|\bSNB\b|franc\b','AUD':r'AUD|aussie|australia|\bRBA\b','NZD':r'NZD|kiwi|new zealand|\bRBNZ\b','CAD':r'CAD\b|loonie|canad|\bBoC\b',
'USD':r'USD|dollar index|\bDXY\b|greenback|us dollar|\bfed\b|\bFOMC\b|\bNFP\b|nonfarm|treasury|\bUS (?:CPI|PCE|GDP|jobless|retail|ISM|inflation|data)','DXY':r'dollar index|\bDXY\b|greenback|us dollar(?! \w*/)|dollar (?:strength|weak|rall|slip|gain|fall|ris)',
'US500':r's&p ?500|\bSPX\b|wall street|us stocks|equit|stock (?:market|futures)|\bdow\b','QQQ':r'nasdaq|\bQQQ\b|tech stocks|\bNDX\b'}
KW={k:re.compile(v,re.I) for k,v in KW.items()};now=D.datetime.now(D.timezone.utc)
def tags(t,b=''):
    k=[p for p in PAIRS if re.search(p.replace('/','/?'),t,re.I)]
    k+=[c for c,r in KW.items() if r.search(t)]
    if re.search(r'new zealand dollar|australian dollar|canadian dollar',t,re.I) and 'DXY' in k and not re.search(r'us dollar|\bDXY\b|dollar index',t,re.I): k.remove('DXY')
    return sorted(set(k))
def parse(src,raw):
    out=[]
    for i in X.fromstring(raw).iter('item'):
        g=lambda n:(i.findtext(n) or '').strip()
        t=re.sub(r'\s+',' ',html.unescape(re.sub('<[^>]+>','',g('title'))));u=g('link');d=g('pubDate')
        try: w=E.parsedate_to_datetime(d); w=w.replace(tzinfo=w.tzinfo or D.timezone.utc).astimezone(D.timezone.utc)
        except Exception: continue
        if t and u.startswith('https://') and D.timedelta(0)<=now-w+D.timedelta(minutes=10)<D.timedelta(days=5): out.append({'t':w.strftime('%Y-%m-%dT%H:%M:%SZ'),'h':t[:220],'u':u,'s':src,'k':tags(t)})
    return out
def main():
    out=pathlib.Path(sys.argv[1]);old=[];L=[];ok=0
    xml=[a for a in sys.argv[2:] if a.endswith('.xml')]
    for a in sys.argv[2:]:
        if a.endswith('.json') and pathlib.Path(a).exists():
            try: old=json.loads(pathlib.Path(a).read_text('utf-8'))['items']
            except Exception: pass
    for s,u in ([(pathlib.Path(a).stem,a) for a in xml] or FEEDS):
        try:
            raw=pathlib.Path(u).read_bytes() if xml else U.urlopen(U.Request(u,headers={'User-Agent':'MajorsFX personal RSS reader','Accept':'application/rss+xml, application/xml'}),timeout=20).read()
            x=parse(s,raw);L+=x;ok+=1;print(f'{s}: {len(x)} nagłówków')
        except Exception as e: print(f'UWAGA {s} {u}: {type(e).__name__} {e}')
    seen=set();R=[]
    for i in sorted(L+old,key=lambda i:i['t'],reverse=True):
        q=re.sub(r'\W','',i['h'].lower())
        if i['u'] in seen or q in seen or now-D.datetime.fromisoformat(i['t'].replace('Z','+00:00'))>D.timedelta(days=5): continue
        seen|={i['u'],q};R.append(i)
    if not R: sys.exit('Brak nagłówków; strona pokaże moduł TradingView.')
    out.write_text(json.dumps({'t':now.strftime('%Y-%m-%dT%H:%M:%SZ'),'items':R[:250]},ensure_ascii=False,separators=(',',':')),'utf-8');print(f'{out}: {len(R[:250])} nagłówków, kanały {ok}')
if __name__=='__main__': main()
