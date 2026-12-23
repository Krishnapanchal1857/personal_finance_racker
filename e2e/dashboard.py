from playwright.sync_api import sync_playwright
import time, datetime
ts=int(time.time()); email=f"dash{ts}@example.com"
res=[]
def ok(label, cond):
    res.append(bool(cond)); print(('PASS ' if cond else 'FAIL ')+label)
BASE='http://localhost:4173'
today=datetime.date.today(); first=today.replace(day=1); prev_last=first-datetime.timedelta(days=1); prev=prev_last.replace(day=1)
cur=lambda d: first.replace(day=d).isoformat(); prv=lambda d: prev.replace(day=d).isoformat()
def api(pg, method, path, body=None):
    return pg.evaluate("""async ([m,p,b]) => { const r = await fetch('http://localhost:5056/api'+p,{method:m,headers:{'Content-Type':'application/json',Authorization:'Bearer '+localStorage.getItem('auth_token')},body:b?JSON.stringify(b):undefined}); return {status:r.status, body: await r.json()}; }""",[method,path,body])
def txt(pg): return pg.inner_text('main')
with sync_playwright() as p:
    b=p.chromium.launch(); ctx=b.new_context(bypass_csp=True, viewport={'width':1280,'height':900}); pg=ctx.new_page()
    errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(BASE+'/register'); pg.fill('input[autocomplete=name]','Dash Board'); pg.fill('input[type=email]',email)
    pg.fill('input[autocomplete=new-password]','Passw0rdOK'); pg.click('button[type=submit]'); pg.wait_for_selector('h1:has-text("Dash")')
    pg.wait_for_selector('text=No transactions yet'); t=txt(pg)
    ok('greeting uses first name', 'Dash' in pg.inner_text('h1') and 'Board' not in pg.inner_text('h1'))
    ok('empty dashboard: zero balance + empty state', '₹0.00' in t and 'Add income to see your savings rate' in t)
    ok('no fake percentages without history', t.count('Not enough history')>=4)
    ok('empty overview message', 'Nothing recorded this month or last month yet' in t)
    seed=[('Nov freelance',800000,'income','Freelancing',prv(25)),('Nov rent',1500000,'expense','Rent',prv(1)),('Nov metro',50000,'expense','Transportation',prv(20)),
          ('Dec salary',5000000,'income','Salary',cur(1)),('Dec groceries',120000,'expense','Food',cur(3)),('Dec movie',70000,'expense','Entertainment',cur(5))]
    for t_,a,ty,c,d in seed: assert api(pg,'POST','/transactions',{'title':t_,'amount':a,'type':ty,'category':c,'date':d,'description':''})['status']==201
    pg.reload(); pg.wait_for_selector('text=Financial overview'); t=txt(pg)
    ok('total balance ₹40,600.00', '₹40,600.00' in t)
    ok('total income ₹58,000.00 / expenses ₹17,400.00', '₹58,000.00' in t and '₹17,400.00' in t)
    ok('savings = income - expenses, rate 70%', '70% of income saved' in t)
    ok('percent changes shown (641.3 / 525 / 87.7 / 741.3)', all(x in t for x in ['641.3%','525%','87.7%','741.3%']))
    ok('overview month figures', '₹50,000.00' in t and '₹1,900.00' in t and '₹48,100.00' in t)
    ok('spending trend text + top category', 'Spending is down 87.7%' in t and 'Food' in t and '₹1,200.00' in t)
    ok('recent list shows 5 latest, newest first', pg.locator('ul > li').count()==5 and 'Dec movie' in pg.locator('ul > li').first.inner_text())
    pg.screenshot(path='/tmp/dash-desktop.png', full_page=True)
    # delete from dashboard
    pg.click('button[aria-label="Delete Dec movie"]'); pg.click('[role=alertdialog] >> button:has-text("Delete")'); pg.wait_for_selector('text=Transaction deleted.')
    pg.wait_for_function("document.querySelector('main').innerText.includes('₹16,700.00')"); t=txt(pg)
    ok('delete updates totals immediately (expenses ₹16,700.00, month ₹1,200.00)', '₹16,700.00' in t and '₹1,200.00' in t and 'Dec movie' not in t)
    ok('balance now ₹41,300.00', '₹41,300.00' in t)
    # add via UI then return
    pg.click('aside >> text=Add Transaction'); pg.fill('input[placeholder="e.g. Groceries"]','Bonus'); pg.click('button[aria-pressed]:has-text("Income")')
    pg.fill('input[inputmode=decimal]','1000'); pg.select_option('select','Gifts'); pg.click('button[type=submit]'); pg.wait_for_selector('text=Transaction added.')
    pg.click('aside >> text=Dashboard'); pg.wait_for_function("document.querySelector('main').innerText.includes('₹59,000.00')"); t=txt(pg)
    ok('add updates dashboard (income ₹59,000.00, balance ₹42,300.00)', '₹59,000.00' in t and '₹42,300.00' in t)
    pg.click('text=View all'); pg.wait_for_selector('h1:has-text("Transactions")'); ok('"View all" opens history', pg.url.endswith('/transactions'))
    # currency preference changes symbol
    pg.click('aside >> text=Settings'); pg.select_option('select','USD'); pg.wait_for_selector('text=Currency preference saved.'); pg.click('aside >> text=Dashboard')
    pg.wait_for_selector('text=Financial overview'); ok('currency preference applied ($)', '$59,000.00' in txt(pg) or '$' in txt(pg))
    # dark + mobile
    pg.click('button[aria-label="Switch to dark mode"]'); pg.wait_for_timeout(300); pg.screenshot(path='/tmp/dash-dark.png')
    m=b.new_context(bypass_csp=True, viewport={'width':390,'height':844}); mp=m.new_page()
    mp.goto(BASE+'/login'); mp.fill('input[type=email]',email); mp.fill('input[type=password]','Passw0rdOK'); mp.click('button[type=submit]'); mp.wait_for_selector('text=Financial overview')
    ok('mobile: no horizontal overflow', mp.evaluate("document.documentElement.scrollWidth <= window.innerWidth")); mp.screenshot(path='/tmp/dash-mobile.png', full_page=True)
    # isolation: another user's dashboard is independent
    o=b.new_context(bypass_csp=True, ); op=o.new_page(); op.goto(BASE+'/register'); op.fill('input[autocomplete=name]','Other Person'); op.fill('input[type=email]',f"dash{ts}b@example.com")
    op.fill('input[autocomplete=new-password]','Passw0rdOK'); op.click('button[type=submit]'); op.wait_for_selector('text=No transactions yet'); ok('other user sees none of this data', '₹0.00' in op.inner_text('main'))
    print('page errors:', errs); print(f'{sum(res)}/{len(res)} passed'); b.close()
