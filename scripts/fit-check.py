# Does the main button of every set screen fit without scrolling? Run: npx vite --port 5199 --strictPort  &  python3 scripts/fit-check.py he
import sys, json
from playwright.sync_api import sync_playwright
lang = sys.argv[1] if len(sys.argv) > 1 else 'he'
H = 704  # Vitali's phone: 360 x 704 CSS px inside the installed app
MEASURE = """() => {
  const ov = document.querySelector('.overlay'); if (!ov) return null;
  const name = (ov.querySelector('h1')?.innerText || '').replace(/\\n/g, ' ');
  const btn = ov.querySelector('.screen .btn.big') || ov.querySelector('.screen .bigcard .btn.dark') || ov.querySelector('.screen .bigcard .btn');
  const sc = ov.querySelector('.screen');
  return { name, primaryBottom: btn ? Math.round(btn.getBoundingClientRect().bottom) : null, primaryTop: btn ? Math.round(btn.getBoundingClientRect().top) : null, btn: btn ? btn.innerText.replace(/\\n/g, ' ').slice(0, 24) : null, content: sc.scrollHeight, view: sc.clientHeight };
}"""
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path='/usr/bin/google-chrome')
    p = b.new_page(viewport={'width': 360, 'height': H}, device_scale_factor=2)
    def cue():
        for _ in range(2):
            if p.locator('.sheet .cuelist').count(): p.locator('.sheet .btn').first.click(); p.wait_for_timeout(420)
    base = f'http://localhost:5199/training-app/?demo=1&lang={lang}&stats=1'
    rows = []
    for day in 'ABCDE':
        p.goto(base); p.wait_for_timeout(600)
        p.evaluate("(d)=>localStorage.setItem('ta-picked', JSON.stringify({dayId:d}))", day); p.goto(base); p.wait_for_timeout(1700)
        p.locator('.fab').click(); p.wait_for_timeout(900); cue()
        n = 0
        while n < 16:
            n += 1
            # skip the per-exercise warm-up ladder so the working-set screen is measured too
            m = p.evaluate(MEASURE); m['step'] = f'{day}{n}'; rows.append(m)
            if p.locator('.overlay .link', has_text='דלג על החימום' if lang == 'he' else 'Skip the warm-up').count():
                p.locator('.overlay .link', has_text='דלג על החימום' if lang == 'he' else 'Skip the warm-up').click(); p.wait_for_timeout(400)
                m = p.evaluate(MEASURE); m['step'] = f'{day}{n}w'; rows.append(m)
            tabs2 = p.locator('.supertabs button')
            if tabs2.count() > 1:
                tabs2.nth(1).click(); p.wait_for_timeout(450); cue()
                m = p.evaluate(MEASURE); m['step'] = f'{day}{n}b'; rows.append(m)
            nxt = p.locator('.nextcard button.ib')
            if not nxt.count(): break
            nxt.click(); p.wait_for_timeout(600); cue()
    bad = [r for r in rows if r and r['primaryBottom'] and r['primaryBottom'] > H]
    print(len(rows), 'screens;', len(bad), 'with the main button below the fold (viewport', H, ')')
    for r in rows:
        if r and r['primaryBottom']: print(('  BELOW ' if r['primaryBottom'] > H else '  ok    '), r['step'].ljust(5), str(r['primaryBottom']).rjust(4), (r['name'] or '')[:30].ljust(31), '|', r['btn'])
    b.close()
