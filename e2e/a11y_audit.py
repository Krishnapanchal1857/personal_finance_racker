import os
import sys, time, datetime, json, collections
from playwright.sync_api import sync_playwright
AXE=open(os.path.join(os.path.dirname(__file__), '..', 'client', 'node_modules', 'axe-core', 'axe.min.js')).read()
BASE='http://localhost:4173'; ts=int(time.time()); email=f"aud{ts}@example.com"
first=datetime.date.today().replace(day=1).isoformat()
prev=(datetime.date.today().replace(day=1)-datetime.timedelta(days=1)).replace(day=10).isoformat()
ROUTES=['/','/transactions','/transactions/new','/budgets','/analytics','/settings']
def api(pg, method, path, body=None):
    return pg.evaluate("""async ([m,p,b]) => { const r = await fetch('http://localhost:5056/api'+p,{method:m,headers:{'Content-Type':'application/json',Authorization:'Bearer '+localStorage.getItem('auth_token')},body:b?JSON.stringify(b):undefined}); return {status:r.status, body: await r.json()}; }""",[method,path,body])
def audit(pg, label, results):
    pg.evaluate(AXE)
    r=pg.evaluate("""async()=>{const r=await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','best-practice']}});return r.violations.map(v=>({id:v.id,impact:v.impact,help:v.help,nodes:v.nodes.map(n=>n.target.join(' ')+' :: '+(n.failureSummary||'').split('\\n').slice(1,2).join(' ').slice(0,140))}))}""")
    for v in r: results[(v['id'],v['impact'],v['help'])].append((label, v['nodes']))
with sync_playwright() as p:
    b=p.chromium.launch(); results=collections.defaultdict(list)
    for theme in ['light','dark']:
        for vp,(w,h) in {'desktop':(1280,900),'mobile':(390,844)}.items():
            ctx=b.new_context(bypass_csp=True, viewport={'width':w,'height':h}); pg=ctx.new_page()
            pg.goto(BASE+'/login'); pg.evaluate(f"localStorage.setItem('theme','{theme}')"); pg.reload(); pg.wait_for_selector('h1')
            audit(pg, f'{theme}/{vp}/login', results)
            pg.goto(BASE+'/register'); pg.wait_for_selector('h1'); audit(pg, f'{theme}/{vp}/register', results)
            em=f"aud{ts}{theme}{vp}@example.com"
            pg.fill('input[autocomplete=name]','Audit User'); pg.fill('input[type=email]',em); pg.fill('input[autocomplete=new-password]','Passw0rdOK'); pg.click('button[type=submit]'); pg.wait_for_selector('text=at a glance')
            for t_,a,ty,c,d in [('Salary',5000000,'income','Salary',first),('Groceries',420000,'expense','Food',first),('Rent',1500000,'expense','Rent',prev),('Movie',70000,'expense','Entertainment',first)]:
                api(pg,'POST','/transactions',{'title':t_,'amount':a,'type':ty,'category':c,'date':d,'description':'note'})
            m=int(first[5:7]); y=int(first[:4])
            api(pg,'POST','/budgets',{'category':'Food','amount':500000,'month':m,'year':y}); api(pg,'POST','/budgets',{'category':'Entertainment','amount':50000,'month':m,'year':y}); api(pg,'POST','/budgets',{'category':'Overall','amount':3000000,'month':m,'year':y})
            for r in ROUTES:
                pg.goto(BASE+r); pg.wait_for_selector('main'); pg.wait_for_timeout(1500); audit(pg, f'{theme}/{vp}{r}', results)
            ctx.close()
    b.close()
for (vid,impact,help_),items in sorted(results.items(), key=lambda kv: kv[0][1] or ''):
    print(f'\n[{impact}] {vid}: {help_}  (pages: {len(items)})')
    seen=set()
    for label,nodes in items[:40]:
        for n in nodes[:3]:
            key=n.split(' :: ')[0]
            if key in seen: continue
            seen.add(key); print('   ',label,'->',n[:200])
        if len(seen)>=6: break
print('\nTOTAL rule violations:', len(results))
