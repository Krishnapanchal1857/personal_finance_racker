import time, datetime
from playwright.sync_api import sync_playwright
BASE='http://localhost:4173'; ts=int(time.time()); email=f"sweep{ts}@example.com"
first=datetime.date.today().replace(day=1).isoformat(); m=int(first[5:7]); y=int(first[:4])
ROUTES=['/','/transactions','/transactions/new','/budgets','/analytics','/settings','/nope']
VIEWPORTS={'360x740':(360,740),'390x844':(390,844),'768x1024':(768,1024),'820x1180':(820,1180),'1024x768':(1024,768),'1280x800':(1280,800),'1440x900':(1440,900)}
JS="""() => {
  const vw = document.documentElement.clientWidth, bad = [];
  if (document.documentElement.scrollWidth > vw) bad.push('PAGE scrollWidth '+document.documentElement.scrollWidth+' > '+vw);
  for (const el of document.querySelectorAll('body *')) {
    const cs = getComputedStyle(el); if (cs.position==='fixed' && el.closest('[inert]')) continue;
    if (el.closest('[inert]') || el.closest('.sr-only') || el.classList.contains('sr-only') || cs.display==='none' || cs.visibility==='hidden') continue;
    const r = el.getBoundingClientRect(); if (!r.width || !r.height) continue;
    if (r.right > vw + 1 || r.left < -1) { if (el.closest('svg') || el.closest('.recharts-wrapper')) continue; bad.push((el.tagName+'.'+String(el.className).slice(0,50))+' '+Math.round(r.left)+'..'+Math.round(r.right)); }
  }
  return bad.slice(0,5);
}"""
with sync_playwright() as p:
    b=p.chromium.launch(); c0=b.new_context(bypass_csp=True, ); pg=c0.new_page()
    pg.goto(BASE+'/register'); pg.fill('input[autocomplete=name]','A Very Long Name For Sweep Testing Purposes Only'); pg.fill('input[type=email]',email); pg.fill('input[autocomplete=new-password]','Passw0rdOK'); pg.click('button[type=submit]'); pg.wait_for_selector('text=at a glance')
    token=pg.evaluate("localStorage.getItem('auth_token')")
    def api(method, path, body=None):
        return pg.evaluate("""async ([m,p,b]) => { const r = await fetch('http://localhost:5056/api'+p,{method:m,headers:{'Content-Type':'application/json',Authorization:'Bearer '+localStorage.getItem('auth_token')},body:b?JSON.stringify(b):undefined}); return r.status; }""",[method,path,body])
    long_title='Extremely long transaction title that keeps going and going to test truncation behaviour properly 12345678'[:100]
    rows=[(long_title,9999999999,'income','Salary'),('Groceries',120000,'expense','Food'),('Rent',1500000,'expense','Rent'),('Movie',70000,'expense','Entertainment'),(long_title,5500000,'expense','Other Expenses')]
    for t,a,ty,c in rows: assert api('POST','/transactions',{'title':t,'amount':a,'type':ty,'category':c,'date':first,'description':'n'*400})==201
    for cat,amt in [('Overall',30000000),('Food',100000),('Rent',1000000),('Entertainment',50000)]: api('POST','/budgets',{'category':cat,'amount':amt,'month':m,'year':y})
    problems=0
    for name,(w,h) in VIEWPORTS.items():
        ctx=b.new_context(bypass_csp=True, viewport={'width':w,'height':h}); ctx.add_init_script(f"localStorage.setItem('auth_token','{token}')"); page=ctx.new_page()
        for r in ROUTES:
            page.goto(BASE+r); page.wait_for_selector('main h1, main h2'); page.wait_for_timeout(1300)
            bad=page.evaluate(JS)
            if bad: problems+=1; print(f'FAIL {name} {r}: {bad}')
            if name in ('768x1024','1024x768') and r in ('/','/transactions','/budgets'): page.screenshot(path=f'/tmp/sweep-{name}-{r.strip("/") or "dashboard"}.png')
        ctx.close()
    print('combinations checked:', len(VIEWPORTS)*len(ROUTES), '| with problems:', problems); b.close()
