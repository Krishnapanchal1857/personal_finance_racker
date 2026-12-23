from playwright.sync_api import sync_playwright
import time, datetime
ts=int(time.time()); email=f"bud{ts}@example.com"
res=[]
def ok(label, cond):
    res.append(bool(cond)); print(('PASS ' if cond else 'FAIL ')+label)
BASE='http://localhost:4173'
first=datetime.date.today().replace(day=1).isoformat()
def api(pg, method, path, body=None):
    return pg.evaluate("""async ([m,p,b]) => { const r = await fetch('http://localhost:5056/api'+p,{method:m,headers:{'Content-Type':'application/json',Authorization:'Bearer '+localStorage.getItem('auth_token')},body:b?JSON.stringify(b):undefined}); return {status:r.status, body: await r.json()}; }""",[method,path,body])
def add_tx(pg, title, amount, cat='Food'):
    pg.click('aside >> text=Add Transaction'); pg.wait_for_selector('h1:has-text("Add transaction")')
    pg.fill('input[placeholder="e.g. Groceries"]',title); pg.fill('input[inputmode=decimal]',str(amount)); pg.select_option('select',cat); pg.click('button[type=submit]')
    pg.wait_for_selector('text=Transaction added.')
def card(pg, name): return pg.locator('h2', has_text=name).locator('xpath=ancestor::section[1]')
with sync_playwright() as p:
    b=p.chromium.launch(); ctx=b.new_context(bypass_csp=True, viewport={'width':1280,'height':1000}); pg=ctx.new_page()
    errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(BASE+'/register'); pg.fill('input[autocomplete=name]','Budget User'); pg.fill('input[type=email]',email)
    pg.fill('input[autocomplete=new-password]','Passw0rdOK'); pg.click('button[type=submit]'); pg.wait_for_selector('text=at a glance')
    pg.click('aside >> text=Budgets'); pg.wait_for_selector('h1:has-text("Budgets")'); pg.wait_for_selector('text=No budgets for')
    ok('empty state with call to action', pg.locator('text=Set your first budget').count()==1)
    pg.click('text=Set your first budget'); pg.wait_for_selector('[role=dialog]')
    ok('dialog opens with focus inside', pg.evaluate("document.querySelector('[role=dialog]').contains(document.activeElement)"))
    pg.click('[role=dialog] >> button[type=submit]'); pg.wait_for_timeout(200)
    ok('empty form shows validation', 'Choose a category' in pg.inner_text('[role=dialog]') and 'amount is required' in pg.inner_text('[role=dialog]'))
    pg.fill('[role=dialog] input[inputmode=decimal]','abc'); pg.select_option('[role=dialog] select','Overall'); pg.click('[role=dialog] >> button[type=submit]'); pg.wait_for_timeout(200)
    ok('invalid amount rejected', 'valid amount' in pg.inner_text('[role=dialog]'))
    pg.keyboard.press('Escape'); pg.wait_for_timeout(200); ok('Escape closes dialog', pg.locator('[role=dialog]').count()==0)
    pg.click('button:has-text("Set budget")'); pg.select_option('[role=dialog] select','Overall'); pg.fill('[role=dialog] input[inputmode=decimal]','10000'); pg.click('[role=dialog] >> button[type=submit]')
    pg.wait_for_selector('text=Budget created.'); pg.wait_for_selector('h2:has-text("Overall monthly budget")')
    ok('overall budget created (0% used, ₹10,000.00 remaining)', '0% used' in card(pg,'Overall').inner_text() and '₹10,000.00 remaining' in card(pg,'Overall').inner_text())
    pg.click('button:has-text("Set budget")'); opts=pg.locator('[role=dialog] select option').all_inner_texts()
    ok('category list excludes already-budgeted Overall, includes Food, no income categories', 'Overall' not in opts and 'Food' in opts and 'Salary' not in opts)
    pg.select_option('[role=dialog] select','Food'); pg.fill('[role=dialog] input[inputmode=decimal]','5,000'); pg.click('[role=dialog] >> button[type=submit]'); pg.wait_for_selector('h2:has-text("Food budget")')
    ok('food budget created', True)
    # 70%
    api(pg,'POST','/transactions',{'title':'Groceries','amount':350000,'type':'expense','category':'Food','date':first,'description':''})
    pg.reload(); pg.wait_for_selector('h2:has-text("Food budget")'); c=card(pg,'Food budget').inner_text()
    ok('food 70% used, ₹1,500.00 remaining, on track', '70% used' in c and '₹1,500.00 remaining' in c and 'On track' in c)
    ok('progress bar exposes value', card(pg,'Food budget').locator('[role=progressbar]').get_attribute('aria-valuenow')=='70')
    # warning via UI
    add_tx(pg,'Veggies',600); pg.wait_for_selector("text=You've used 82%"); ok('warning toast at 82%', True)
    pg.click('aside >> text=Budgets'); pg.wait_for_selector('h2:has-text("Food budget")'); pg.wait_for_function("document.body.innerText.includes('Approaching limit')")
    ok('card shows Approaching limit', 'Approaching limit' in card(pg,'Food budget').inner_text())
    # exceeded via UI
    add_tx(pg,'Party snacks',1000); pg.wait_for_selector('text=Budget exceeded'); ok('exceeded toast', True)
    pg.click('aside >> text=Budgets'); pg.wait_for_selector('h2:has-text("Food budget")'); pg.wait_for_function("document.body.innerText.includes('over budget')")
    c=card(pg,'Food budget').inner_text()
    ok('food over budget: 102% used, ₹100.00 over', '102% used' in c and '₹100.00 over budget' in c and 'Over budget' in c)
    ok('banner lists exceeded budget', 'over the limit' in pg.inner_text('main') and 'Food' in pg.locator('[role=alert]').first.inner_text())
    ok('progress bar capped at 100', card(pg,'Food budget').locator('[role=progressbar]').get_attribute('aria-valuenow')=='100')
    ok('overall budget still on track (51%)', '51% used' in card(pg,'Overall').inner_text())
    pg.screenshot(path='/tmp/budgets-desktop.png', full_page=True)
    # edit
    pg.click('button[aria-label="Edit Food budget"]'); pg.wait_for_selector('[role=dialog]')
    ok('edit prefilled; category locked', pg.input_value('[role=dialog] input[inputmode=decimal]')=='5000.00' and pg.locator('[role=dialog] select').is_disabled())
    pg.fill('[role=dialog] input[inputmode=decimal]','8000'); pg.click('[role=dialog] >> button[type=submit]'); pg.wait_for_selector('text=Budget updated.')
    pg.wait_for_function("document.body.innerText.includes('63.8% used')"); ok('edit recalculates (63.8%, on track, banner gone)', 'On track' in card(pg,'Food budget').inner_text() and pg.locator('text=over the limit').count()==0)
    # month navigation
    pg.click('button[aria-label="Previous month"]'); pg.wait_for_selector('text=No budgets for'); ok('previous month has no budgets', True)
    ok('"Back to this month" appears', pg.locator('text=Back to this month').count()==1)
    pg.click('text=Back to this month'); pg.wait_for_selector('h2:has-text("Food budget")'); ok('returns to current month', True)
    # delete
    pg.click('button[aria-label="Delete Food budget"]'); pg.wait_for_selector('[role=alertdialog]'); pg.click('[role=alertdialog] >> button:has-text("Cancel")')
    ok('cancel keeps budget', pg.locator('h2:has-text("Food budget")').count()==1)
    pg.click('button[aria-label="Delete Food budget"]'); pg.click('[role=alertdialog] >> button:has-text("Delete")'); pg.wait_for_selector('text=Budget deleted.')
    pg.wait_for_function("document.querySelectorAll('main h2').length===1"); ok('delete removes only that budget; transactions untouched', api(pg,'GET','/transactions')['body']['pagination']['total']==3)
    # duplicate via API
    r=api(pg,'POST','/budgets',{'category':'Overall','amount':100,'month':int(first[5:7]),'year':int(first[:4])}); ok('duplicate budget rejected (409)', r['status']==409)
    # dark + mobile
    pg.click('button[aria-label="Switch to dark mode"]'); pg.wait_for_timeout(500); pg.screenshot(path='/tmp/budgets-dark.png', full_page=True)
    m=b.new_context(bypass_csp=True, viewport={'width':390,'height':844}); mp=m.new_page(); mp.goto(BASE+'/login'); mp.fill('input[type=email]',email); mp.fill('input[type=password]','Passw0rdOK'); mp.click('button[type=submit]'); mp.wait_for_selector('text=at a glance')
    mp.goto(BASE+'/budgets'); mp.wait_for_selector('main h2'); mp.click('button:has-text("Set budget")'); mp.wait_for_selector('[role=dialog]'); mp.screenshot(path='/tmp/budgets-mobile-dialog.png')
    ok('mobile: dialog fits viewport', mp.evaluate("document.documentElement.scrollWidth <= window.innerWidth")); mp.keyboard.press('Escape')
    mp.screenshot(path='/tmp/budgets-mobile.png', full_page=True); ok('mobile: no horizontal overflow', mp.evaluate("document.documentElement.scrollWidth <= window.innerWidth"))
    o=b.new_context(bypass_csp=True, ); op=o.new_page(); op.goto(BASE+'/register'); op.fill('input[autocomplete=name]','Other B'); op.fill('input[type=email]',f"bud{ts}b@example.com"); op.fill('input[autocomplete=new-password]','Passw0rdOK'); op.click('button[type=submit]'); op.wait_for_selector('text=at a glance')
    op.click('aside >> text=Budgets'); op.wait_for_selector('text=No budgets for'); ok("another user sees no budgets", True)
    print('page errors:', errs); print(f'{sum(res)}/{len(res)} passed'); b.close()
