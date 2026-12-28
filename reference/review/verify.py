from playwright.sync_api import sync_playwright
from pathlib import Path
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=__import__('os').getenv('CHROME'),args=['--no-sandbox'])
 for w,h in [(1918,826),(1430,620),(1440,900),(390,844),(320,680),(820,900)]:
  p=b.new_page(viewport={'width':w,'height':h});errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.goto(Path('index.html').resolve().as_uri())
  def check():
   assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),(w,p.locator('main').inner_text())
  def tap(*actions):
   for a in actions:
    p.locator(f'[data-a="{a}"]').last.click(timeout=1800);check()
  def shot(name):
   if w in [390,1440,1918]:
    p.wait_for_timeout(320);p.screenshot(path=f'review/{w}-{name}.png',full_page=True)
  p.wait_for_function("document.images[0]?.naturalWidth > 0");p.evaluate("document.fonts.ready")
  if w>800: assert p.evaluate("document.documentElement.scrollHeight<=innerHeight+1"), w
  check();shot('cover');tap('lang','begin','guide','dismiss','lang');shot('play')
  p.keyboard.press('2');tap('help','update','retry','ref');p.reload();tap('lookup','notes','dismiss','room','issue','close');shot('compare')
  assert p.locator('.score').all_inner_texts()==['50','100']
  tap('log1','fork1-4','short'); assert p.locator('.score').all_inner_texts()==['100','85']
  tap('lang','history','log0','dismiss','retry','name','help','short','reset','erase')
  assert not errors,errors
  print(w,'passed')
