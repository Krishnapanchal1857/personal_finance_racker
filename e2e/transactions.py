from playwright.sync_api import sync_playwright
import time, json
ts=int(time.time()); email=f"tx{ts}@example.com"; email2=f"tx{ts}b@example.com"
res=[]
def ok(label, cond):
    res.append(bool(cond)); print(('PASS ' if cond else 'FAIL ')+label)
BASE='http://localhost:4173'
def register(pg, name, em):
    pg.goto(BASE+'/register'); pg.fill('input[autocomplete=name]',name); pg.fill('input[type=email]',em)
    pg.fill('input[autocomplete=new-password]','Passw0rdOK'); pg.click('button[type=submit]'); pg.wait_for_selector('text=at a glance')
def api(pg, method, path, body=None):
    return pg.evaluate("""async ([m,p,b]) => { const r = await fetch('http://localhost:5056/api'+p,{method:m,headers:{'Content-Type':'application/json',Authorization:'Bearer '+localStorage.getItem('auth_token')},body:b?JSON.stringify(b):undefined}); return {status:r.status, body: await r.json()}; }""",[method,path,body])
with sync_playwright() as p:
    b=p.chromium.launch(); ctx=b.new_context(bypass_csp=True, viewport={'width':1280,'height':900}); pg=ctx.new_page()
    errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
    register(pg,'Tx User',email)
    pg.click('aside >> text=Transactions'); pg.wait_for_selector('text=No transactions yet'); ok('empty state for new user', True)
    pg.click('aside >> text=Add Transaction'); pg.wait_for_selector('h1:has-text("Add transaction")')
    pg.click('button[type=submit]'); pg.wait_for_timeout(200)
    txt=pg.inner_text('main'); ok('empty form shows title/amount/category errors', 'Title is required' in txt and 'Amount is required' in txt and 'Choose a category' in txt)
    pg.fill('input[placeholder="e.g. Groceries"]','Groceries'); pg.fill('input[inputmode=decimal]','12.345'); pg.select_option('select','Food'); pg.click('button[type=submit]'); pg.wait_for_timeout(200)
    ok('3-decimal amount rejected', 'max 2 decimals' in pg.inner_text('main'))
    pg.fill('input[inputmode=decimal]','1,250.50'); pg.click('button:has-text("Income")'); 
    ok('switching type clears category', pg.input_value('select')=='')
    pg.click('button[aria-pressed]:has-text("Expense")'); pg.select_option('select','Food'); pg.click('button[type=submit]')
    pg.wait_for_selector('text=Transaction added.'); pg.wait_for_selector('h1:has-text("Transactions")'); ok('add expense -> history + toast', True)
    row=pg.locator('li:has-text("Groceries")'); ok('amount shown as ₹1,250.50 with minus sign', '−₹1,250.50' in row.inner_text())
    # seed 13 more via API (stored in paise)
    data=[('Salary Dec',5000000,'income','Salary','2026-12-01'),('Freelance logo',800000,'income','Freelancing','2026-11-25'),('Rent Nov',1500000,'expense','Rent','2026-11-01'),('Metro card',50000,'expense','Transportation','2026-11-20'),('Movie night',70000,'expense','Entertainment','2026-12-05')]+[(f'Misc {i}',10000+i,'expense','Bills','2026-10-%02d'%(i+1)) for i in range(8)]
    for t,a,ty,c,d in data: api(pg,'POST','/transactions',{'title':t,'amount':a,'type':ty,'category':c,'date':d,'description':''})
    pg.reload(); pg.wait_for_selector('li'); 
    ok('10 rows on page 1', pg.locator('ul > li').count()==10)
    ok('pagination text', '14 transactions' in pg.inner_text('main') and 'page 1 of 2' in pg.inner_text('main'))
    pg.click('button:has-text("Next")'); pg.wait_for_selector('text=page 2 of 2'); ok('next page works (4 rows)', pg.locator('ul > li').count()==4)
    pg.click('button:has-text("Previous")'); pg.wait_for_selector('text=page 1 of 2')
    pg.fill('input[type=search]','metro'); pg.wait_for_selector('text=1 transaction ·'); ok('search filters', pg.locator('ul > li').count()==1)
    pg.fill('input[type=search]','.*'); pg.wait_for_selector('text=No matching transactions'); ok('regex chars treated literally (no results)', True)
    pg.click('main >> button:has-text("Clear filters") >> nth=0'); pg.wait_for_selector('text=14 transactions')
    pg.select_option('label:has-text("Type") >> xpath=following::select[1]','income') if False else None
    selects=pg.locator('main select')
    selects.nth(0).select_option('income'); pg.wait_for_selector('text=2 transactions'); ok('type filter income = 2', True)
    cat_opts=selects.nth(1).locator('option').all_inner_texts(); ok('category list narrows to income categories', 'Salary' in cat_opts and 'Food' not in cat_opts)
    selects.nth(1).select_option('Salary'); pg.wait_for_selector('text=1 transaction ·'); ok('category filter', True)
    pg.click('main >> button:has-text("Clear filters") >> nth=0'); pg.wait_for_selector('text=14 transactions')
    dates=pg.locator('input[type=date]'); dates.nth(0).fill('2026-12-01'); dates.nth(1).fill('2026-12-31'); pg.wait_for_selector('text=3 transactions'); ok('date range filter (Dec) = 3', True)
    dates.nth(0).fill('2027-01-01'); pg.wait_for_timeout(400); ok('inverted range shows error', 'is after' in pg.inner_text('main'))
    pg.click('main >> button:has-text("Clear filters") >> nth=0'); pg.wait_for_selector('text=14 transactions')
    selects.nth(2).select_option('oldest'); pg.wait_for_timeout(600); first=pg.locator('ul > li').first.inner_text(); ok('oldest first', 'Misc 0' in first)
    pg.click('main >> button:has-text("Clear filters") >> nth=0'); pg.wait_for_selector('text=14 transactions')
    # edit
    pg.fill('input[type=search]','Groceries'); pg.wait_for_selector('text=1 transaction ·')
    pg.click('a[aria-label="Edit Groceries"]'); pg.wait_for_selector('h1:has-text("Edit transaction")')
    ok('edit form prefilled', pg.input_value('input[inputmode=decimal]')=='1250.50' and pg.input_value('select')=='Food')
    pg.fill('input[inputmode=decimal]','999'); pg.click('button:has-text("Save changes")'); pg.wait_for_selector('text=Transaction updated.')
    pg.fill('input[type=search]','Groceries'); pg.wait_for_selector('li:has-text("₹999.00")'); ok('edit saved and shown', True)
    # delete
    pg.click('button[aria-label="Delete Groceries"]'); pg.wait_for_selector('[role=alertdialog]')
    ok('confirm dialog opens, cancel focused', pg.evaluate("document.activeElement.textContent")=='Cancel')
    pg.keyboard.press('Escape'); pg.wait_for_timeout(200); ok('Escape closes dialog, row kept', pg.locator('[role=alertdialog]').count()==0 and pg.locator('li:has-text("Groceries")').count()==1)
    pg.click('button[aria-label="Delete Groceries"]'); pg.click('[role=alertdialog] >> button:has-text("Cancel")'); ok('cancel keeps row', pg.locator('li:has-text("Groceries")').count()==1)
    pg.click('button[aria-label="Delete Groceries"]'); pg.click('[role=alertdialog] >> button:has-text("Delete")'); pg.wait_for_selector('text=Transaction deleted.'); pg.wait_for_selector('text=No matching transactions'); ok('delete confirmed', True)
    pg.click('main >> button:has-text("Clear filters") >> nth=0'); pg.wait_for_selector('text=13 transactions')
    pg.screenshot(path='/tmp/tx-desktop.png')
    # isolation via UI
    tid=api(pg,'GET','/transactions?limit=1')['body']['items'][0]['_id']
    m=b.new_context(bypass_csp=True, viewport={'width':390,'height':844}); mp=m.new_page(); register(mp,'Other User',email2)
    mp.goto(f'{BASE}/transactions/{tid}/edit'); mp.wait_for_selector('text=Transaction not found'); ok("other user can't open someone else's transaction", True)
    r=api(mp,'DELETE',f'/transactions/{tid}'); ok('other user cannot delete via API (404)', r['status']==404)
    ok('other user list is empty', api(mp,'GET','/transactions')['body']['pagination']['total']==0)
    r2=api(pg,'GET',f'/transactions/{tid}'); ok('owner still has it', r2['status']==200)
    # mobile view of owner's list
    ctx_m=b.new_context(bypass_csp=True, viewport={'width':390,'height':844}); op=ctx_m.new_page()
    op.goto(BASE+'/login'); op.fill('input[type=email]',email); op.fill('input[type=password]','Passw0rdOK'); op.click('button[type=submit]'); op.wait_for_selector('text=at a glance')
    op.goto(BASE+'/transactions'); op.wait_for_selector('li'); op.screenshot(path='/tmp/tx-mobile.png')
    ok('mobile: no horizontal overflow', op.evaluate("document.documentElement.scrollWidth <= window.innerWidth"))
    op.goto(BASE+'/transactions/new'); op.screenshot(path='/tmp/tx-form-mobile.png'); ok('mobile form: no horizontal overflow', op.evaluate("document.documentElement.scrollWidth <= window.innerWidth"))
    print('page errors:', errs); print(f'{sum(res)}/{len(res)} passed'); b.close()
