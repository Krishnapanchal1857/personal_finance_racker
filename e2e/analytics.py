from playwright.sync_api import sync_playwright
import time, datetime
ts=int(time.time()); email=f"chart{ts}@example.com"
res=[]
def ok(label, cond):
    res.append(bool(cond)); print(('PASS ' if cond else 'FAIL ')+label)
BASE='http://localhost:4173'
today=datetime.date.today()
def month_day(offset, day):
    y=today.year; m=today.month+offset
    while m<=0: m+=12; y-=1
    return datetime.date(y,m,day).isoformat()
def api(pg, method, path, body=None):
    return pg.evaluate("""async ([m,p,b]) => { const r = await fetch('http://localhost:5056/api'+p,{method:m,headers:{'Content-Type':'application/json',Authorization:'Bearer '+localStorage.getItem('auth_token')},body:b?JSON.stringify(b):undefined}); return {status:r.status, body: await r.json()}; }""",[method,path,body])
with sync_playwright() as p:
    b=p.chromium.launch(); ctx=b.new_context(bypass_csp=True, viewport={'width':1280,'height':1000}); pg=ctx.new_page()
    errs=[]; pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type in ('error','warning') and 'ERR_NAME_NOT_RESOLVED' not in m.text else None)
    pg.goto(BASE+'/register'); pg.fill('input[autocomplete=name]','Chart User'); pg.fill('input[type=email]',email)
    pg.fill('input[autocomplete=new-password]','Passw0rdOK'); pg.click('button[type=submit]'); pg.wait_for_selector('text=at a glance')
    pg.click('aside >> text=Analytics'); pg.wait_for_selector('h1:has-text("Analytics")')
    pg.wait_for_selector('text=No expenses in this period'); t=pg.inner_text('main')
    ok('empty states for a new user (all 3 charts)', 'No expenses in this period' in t and 'No activity in the last six months' in t and 'No balance history yet' in t)
    seed=[('Salary',5000000,'income','Salary',month_day(0,1)),('Groceries',120000,'expense','Food',month_day(0,1)),('Movie',70000,'expense','Entertainment',month_day(0,1)),('Snacks',30000,'expense','Food',month_day(0,1)),
          ('Rent',1500000,'expense','Rent',month_day(-1,10)),('Freelance',800000,'income','Freelancing',month_day(-1,15)),
          ('Trip',400000,'expense','Travel',month_day(-3,5)),('Old bill',90000,'expense','Bills',month_day(-8,5))]
    for t_,a,ty,c,d in seed: assert api(pg,'POST','/transactions',{'title':t_,'amount':a,'type':ty,'category':c,'date':d,'description':''})['status']==201
    pg.reload(); pg.wait_for_selector('.recharts-pie-sector'); pg.wait_for_timeout(1200)
    t=pg.inner_text('main')
    ok('pie: 2 slices for this month (Food, Entertainment)', pg.locator('.recharts-pie-sector').count()==2)
    ok('pie: legend shows amounts and percentages', '₹1,500.00' in t and '68.2%' in t and '31.8%' in t)
    ok('pie: center total ₹2,200.00', '₹2,200.00' in pg.inner_text('main'))
    fills=pg.eval_on_selector_all('.recharts-pie-sector path','els=>els.map(e=>e.getAttribute("fill"))')
    ok('pie: distinct category colours (Food #F97316)', '#F97316' in fills and len(set(fills))==2)
    labels=pg.eval_on_selector_all('svg.recharts-surface text','els=>els.map(e=>e.textContent)')
    ok('pie: percentage labels drawn on slices', '68.2%' in labels and '31.8%' in labels)
    bx=pg.locator('svg text:has-text("%")').first.bounding_box(); pg.mouse.move(bx['x']+bx['width']/2, bx['y']+bx['height']/2); pg.wait_for_timeout(500)
    ok('pie: tooltip on hover', pg.locator('text=Share').count()>0)
    pg.mouse.move(5,5)
    # period switching
    pg.click('button:has-text("Last month")'); pg.wait_for_selector('text=Total spent'); pg.wait_for_function("document.querySelector('main').innerText.includes('₹15,000.00')")
    ok('period: last month = Rent 100% (₹15,000.00)', '100%' in pg.inner_text('main') and pg.locator('.recharts-pie-sector').count()==1)
    pg.click('button:has-text("Last 3 months")'); pg.wait_for_function("document.querySelector('main').innerText.includes('₹17,200.00')")
    ok('period: last 3 months total ₹17,200.00', True)
    pg.click('button:has-text("All time")'); pg.wait_for_function("document.querySelector('main').innerText.includes('₹22,100.00')")
    ok('period: all time total ₹22,100.00 (includes old data)', pg.locator('.recharts-pie-sector').count()==5)
    pg.click('button:has-text("This month")'); pg.wait_for_function("document.querySelectorAll('.recharts-pie-sector').length===2"); pg.wait_for_timeout(300)
    labels2=pg.eval_on_selector_all('svg.recharts-surface text','els=>els.map(e=>e.textContent)')
    ok('pie: labels still drawn after switching periods', '68.2%' in labels2 and '31.8%' in labels2)
    # bar chart
    pg.wait_for_selector('.recharts-bar'); 
    rows=pg.eval_on_selector_all('.sr-only table tbody tr','els=>els.map(e=>e.innerText.replace(/\\s+/g," "))')
    ok('bar: six months in accessible table', len(rows)==6)
    ok('bar: this month income ₹50,000.00 / expenses ₹2,200.00', '₹50,000.00' in rows[-1] and '₹2,200.00' in rows[-1])
    ok('bar: previous month income ₹8,000.00 / expenses ₹15,000.00', '₹8,000.00' in rows[-2] and '₹15,000.00' in rows[-2])
    ok('bar: older months without data are zero', '₹0.00' in rows[0] and '₹0.00' in rows[1])
    ok('bar: old data (8 months ago) excluded from 6-month window', not any('₹900.00' in r for r in rows))
    rects=pg.locator('.recharts-bar-rectangle path, .recharts-bar-rectangle rect')
    ok('bar: bars drawn', rects.count()>=4)
    box=pg.locator('.recharts-bar-rectangle').last.bounding_box()
    pg.mouse.move(box['x']+box['width']/2, box['y']+box['height']/2); pg.wait_for_timeout(400)
    ok('bar: tooltip shows Income / Expenses / Net', all(x in pg.inner_text('body') for x in ['Income','Expenses','Net']))
    pg.mouse.move(5,5)
    # line / area
    pg.wait_for_selector('.recharts-area-curve')
    ok('balance: line drawn', pg.locator('.recharts-area-curve').count()==1)
    sr=pg.locator('p.sr-only').first.inner_text()
    ok('balance: summary starts at opening −₹900.00 and ends at ₹35,900.00', '−₹900.00' in sr and '₹35,900.00' in sr)
    area=pg.locator('.recharts-area').bounding_box(); pg.mouse.move(area['x']+area['width']-40, area['y']+area['height']/2); pg.wait_for_timeout(400)
    ok('balance: tooltip on hover', pg.locator('text=Balance').count()>=2)
    pg.mouse.move(5,5)
    pg.screenshot(path='/tmp/analytics-desktop.png', full_page=True)
    # live update after adding a transaction
    api(pg,'POST','/transactions',{'title':'Pizza','amount':50000,'type':'expense','category':'Food','date':month_day(0,1),'description':''})
    pg.click('aside >> text=Dashboard'); pg.click('aside >> text=Analytics'); pg.wait_for_function("document.querySelector('main').innerText.includes('₹2,700.00')")
    ok('charts reflect newly added transaction (₹2,700.00)', True)
    # dark mode
    pg.click('button[aria-label="Switch to dark mode"]'); pg.wait_for_timeout(800); pg.screenshot(path='/tmp/analytics-dark.png', full_page=True)
    pg.wait_for_selector('.recharts-cartesian-axis-tick-value'); axis=pg.eval_on_selector('.recharts-cartesian-axis-tick-value','e=>getComputedStyle(e).fill'); ok('dark: axis text is light', axis!='rgb(100, 116, 139)')
    # mobile
    m=b.new_context(bypass_csp=True, viewport={'width':390,'height':844}); mp=m.new_page()
    mp.goto(BASE+'/login'); mp.fill('input[type=email]',email); mp.fill('input[type=password]','Passw0rdOK'); mp.click('button[type=submit]'); mp.wait_for_selector('text=at a glance')
    mp.goto(BASE+'/analytics'); mp.wait_for_selector('.recharts-pie-sector'); mp.wait_for_timeout(1200)
    ok('mobile: no horizontal overflow', mp.evaluate("document.documentElement.scrollWidth <= window.innerWidth")); mp.screenshot(path='/tmp/analytics-mobile.png', full_page=True)
    # isolation
    o=b.new_context(bypass_csp=True, ); op=o.new_page(); op.goto(BASE+'/register'); op.fill('input[autocomplete=name]','Other Chart'); op.fill('input[type=email]',f"chart{ts}b@example.com")
    op.fill('input[autocomplete=new-password]','Passw0rdOK'); op.click('button[type=submit]'); op.wait_for_selector('text=at a glance'); op.click('aside >> text=Analytics'); op.wait_for_selector('text=No expenses in this period'); ok("another user's charts are empty", True)
    print('console/page errors:', errs); print(f'{sum(res)}/{len(res)} passed'); b.close()
