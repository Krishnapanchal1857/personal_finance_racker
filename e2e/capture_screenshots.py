import os
from playwright.sync_api import sync_playwright
BASE='http://localhost:4173'; OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'docs', 'screenshots')
def login(pg):
    pg.goto(BASE+'/login'); pg.fill('input[type=email]','demo@ledgerly.app'); pg.fill('input[type=password]','Demo12345'); pg.click('button[type=submit]'); pg.wait_for_selector('text=at a glance')
with sync_playwright() as p:
    b=p.chromium.launch()
    ctx=b.new_context(bypass_csp=True, viewport={'width':1280,'height':800}, device_scale_factor=1); pg=ctx.new_page(); login(pg)
    token=pg.evaluate("localStorage.getItem('auth_token')")
    def shot(page, route, name, wait, extra=1800, full=False):
        page.goto(BASE+route); page.wait_for_selector(wait); page.wait_for_timeout(extra); page.screenshot(path=f'{OUT}/{name}.png', full_page=full)
    shot(pg,'/','dashboard','text=Financial overview')
    shot(pg,'/transactions','transactions','ul > li')
    shot(pg,'/budgets','budgets','main h2', full=True)
    ctx2=b.new_context(bypass_csp=True, viewport={'width':1280,'height':1000}); ctx2.add_init_script(f"localStorage.setItem('auth_token','{token}')"); pa=ctx2.new_page()
    shot(pa,'/analytics','analytics','.recharts-pie-sector', 2200)
    ctx3=b.new_context(bypass_csp=True, viewport={'width':1280,'height':800}); ctx3.add_init_script(f"localStorage.setItem('auth_token','{token}'); localStorage.setItem('theme','dark')"); pd=ctx3.new_page()
    shot(pd,'/','dashboard-dark','text=Financial overview')
    ctx4=b.new_context(bypass_csp=True, viewport={'width':390,'height':844}, device_scale_factor=2); ctx4.add_init_script(f"localStorage.setItem('auth_token','{token}')"); pm=ctx4.new_page()
    shot(pm,'/','mobile-dashboard','text=Financial overview')
    shot(pm,'/budgets','mobile-budgets','main h2')
    b.close()
