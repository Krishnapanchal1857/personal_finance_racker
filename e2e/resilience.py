from playwright.sync_api import sync_playwright
import time, json
ts=int(time.time()); email=f"err{ts}@example.com"
res=[]
def ok(label, cond):
    res.append(bool(cond)); print(('PASS ' if cond else 'FAIL ')+label)
BASE='http://localhost:4173'
with sync_playwright() as p:
    b=p.chromium.launch(); ctx=b.new_context(bypass_csp=True, viewport={'width':1280,'height':900}); pg=ctx.new_page()
    errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(BASE+'/register'); pg.fill('input[autocomplete=name]','Err User'); pg.fill('input[type=email]',email); pg.fill('input[autocomplete=new-password]','Passw0rdOK'); pg.click('button[type=submit]'); pg.wait_for_selector('text=at a glance')
    ok('page title set per route', pg.title()=='Dashboard · Ledgerly')
    pg.click('aside >> text=Budgets'); pg.wait_for_selector('h1:has-text("Budgets")'); ok('title updates on navigation', pg.title()=='Budgets · Ledgerly')
    ok('focus moves to main content after navigation', pg.evaluate("document.activeElement && document.activeElement.id")=='main')
    # skip link
    pg.goto(BASE+'/settings'); pg.wait_for_selector('h1:has-text("Settings")'); pg.keyboard.press('Tab'); 
    ok('skip link is first tab stop', pg.evaluate("document.activeElement.textContent.trim()")=='Skip to main content')
    pg.keyboard.press('Enter'); ok('skip link focuses main', pg.evaluate("document.activeElement.id")=='main')
    # 1) real render crash -> boundary, shell survives, navigation recovers
    pg.route('**/api/transactions?*', lambda r: r.fulfill(status=200, content_type='application/json', body=json.dumps({'success':True,'items':[{'_id':'1','title':'Broken','amount':100,'type':'income','category':'Salary','date':None,'description':''}],'pagination':{'page':1,'limit':10,'total':1,'pages':1}})))
    pg.click('aside >> text=Transactions'); pg.wait_for_selector('text=Something went wrong')
    ok('render crash shows fallback inside the layout', pg.locator('aside >> text=Dashboard').count()>=1 and pg.locator('main [role=alert]').count()==1)
    pg.click('aside >> text=Budgets'); pg.wait_for_selector('h1:has-text("Budgets")'); ok('navigating away recovers automatically', pg.locator('text=Something went wrong').count()==0)
    pg.unroute('**/api/transactions?*')
    pg.click('aside >> text=Transactions'); pg.wait_for_selector('text=No transactions yet'); ok('page works again once the data is fine', True)
    # 2) offline: one toast, error state, retry
    ctx.set_offline(True)
    pg.click('aside >> text=Dashboard'); pg.wait_for_selector('text=Couldn\'t load your dashboard'); pg.wait_for_timeout(500)
    n=pg.locator('[role=status]:has-text("Network error")').count()
    ok('exactly one network-error toast for simultaneous failed requests', n==1)
    ok('error state with retry shown', pg.locator('button:has-text("Try again")').count()==1)
    ctx.set_offline(False); pg.click('button:has-text("Try again")'); pg.wait_for_selector('text=Financial overview'); ok('retry recovers once back online', True)
    # offline on a mutation
    pg.click('aside >> text=Add Transaction'); pg.fill('input[placeholder="e.g. Groceries"]','Offline tx'); pg.fill('input[inputmode=decimal]','10'); pg.select_option('select','Food')
    ctx.set_offline(True); pg.click('button[type=submit]'); pg.wait_for_selector('main [role=alert]'); pg.wait_for_timeout(300)
    ok('offline submit: form keeps input and shows an inline error', pg.input_value('input[placeholder="e.g. Groceries"]')=='Offline tx' and 'Network error' in pg.inner_text('main'))
    ok('offline submit: still only one toast', pg.locator('[role=status]:has-text("Network error")').count()==1)
    ctx.set_offline(False); pg.click('button[type=submit]'); pg.wait_for_selector('text=Transaction added.'); ok('resubmit after reconnect succeeds', True)
    # 3) expired session
    pg.route('**/api/budgets?*', lambda r: r.fulfill(status=401, content_type='application/json', body=json.dumps({'success':False,'message':'Your session has expired. Please sign in again.'})))
    pg.click('aside >> text=Budgets'); pg.wait_for_url('**/login'); pg.wait_for_selector('text=Your session has expired')
    ok('expired session: redirected to login with a clear toast', pg.locator('[role=status]:has-text("session has expired")').count()==1)
    ok('expired session: token cleared', pg.evaluate("!localStorage.getItem('auth_token')"))
    # 4) 404 route inside layout
    pg.unroute('**/api/budgets?*')
    pg.fill('input[type=email]',email); pg.fill('input[type=password]','Passw0rdOK'); pg.click('button[type=submit]'); pg.wait_for_selector('h1:has-text("Budgets")')
    pg.goto(BASE+'/does-not-exist'); pg.wait_for_selector('text=Page not found'); ok('404 page keeps the app shell and sets title', pg.title()=='Page not found · Ledgerly' and pg.locator('aside >> text=Dashboard').count()>=1)
    print('page errors:', errs); print(f'{sum(res)}/{len(res)} passed'); b.close()
