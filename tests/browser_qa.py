"""Real-browser offline QA and unedited, deterministic screenshots of actual matches."""
import hashlib
import json
import sys
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
ARTIFACTS = ROOT / '.makefun-kit'
SHOTS = ROOT / 'screenshots'
ARTIFACTS.mkdir(exist_ok=True)
SHOTS.mkdir(exist_ok=True)


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


server = ThreadingHTTPServer(('127.0.0.1', 0), partial(QuietHandler, directory=str(ROOT / 'game')))
Thread(target=server.serve_forever, daemon=True).start()
ORIGIN = f'http://127.0.0.1:{server.server_port}'


def state(page):
    return page.evaluate('bellforgeQA.snapshot()')


def start(page, **options):
    page.evaluate('(options) => { bellforgeQA.start(options); bellforgeQA.pause(); }', options)


def step(page, frames, p1=None, p2=None):
    page.evaluate('({frames, p1, p2}) => bellforgeQA.step(frames, {p1, p2})', {'frames': frames, 'p1': p1 or {}, 'p2': p2 or {}})


def approach(page):
    step(page, 80, {'axis': 1}, {'axis': -1})


def snapshot(page, name, png=False):
    page.mouse.move(0, 0)
    page.evaluate('document.activeElement?.blur(); bellforgeQA.render()')
    page.evaluate('Promise.all(document.getAnimations().map(animation => animation.finished.catch(() => {})))')
    if png:
        path = ARTIFACTS / name
        page.screenshot(path=str(path), type='png', animations='disabled')
    else:
        path = SHOTS / name
        page.screenshot(path=str(path), type='jpeg', quality=86, animations='disabled')
        assert path.stat().st_size <= 262144, (name, path.stat().st_size)
    return hashlib.sha256(path.read_bytes()).hexdigest()


def capture_set(page, pass_index):
    # Cover: an earned hit-confirm chain, frozen during the real heavy impact.
    start(page, p1=2, p2=1, stage=0, mode='versus', costume1=1, weapon1=1, costume2=1, weapon2=1)
    approach(page)
    step(page, 1, {'light': True})
    for _ in range(30):
        if state(page)['stats']['hits']:
            break
        step(page, 1)
    step(page, 1, {'heavy': True})
    for _ in range(70):
        if state(page)['stats']['hits'] >= 2:
            break
        step(page, 1)
    assert state(page)['stats']['hits'] >= 2, 'light to heavy hit confirm failed'
    # The hitstop frame retains both the real active pose and actual hit particles.
    hashes = [snapshot(page, '01-clash.jpg')]
    snapshot(page, f'cover-pass-{pass_index}.png', png=True)

    # Second matchup and stage: Brine reverses Luma's approach, then throws her guard.
    start(page, p1=2, p2=3, stage=1, mode='versus', costume1=2, weapon1=2, costume2=3, weapon2=1)
    approach(page)
    step(page, 1, {}, {'heavy': True})
    step(page, 5)
    step(page, 1, {'special': True})
    step(page, 20)
    step(page, 70)
    step(page, 30, {'axis': 1}, {'guard': True})
    step(page, 1, {'throw': True}, {'guard': True})
    for _ in range(25):
        if state(page)['stats']['throws']:
            break
        step(page, 1, {}, {'guard': True})
    assert state(page)['stats']['throws'] >= 1, 'throw should beat guard'
    # Earn a full super meter through actual combat, then capture its third full-screen impact.
    for _ in range(35):
        current = state(page)
        if current['phase'] == 'fight' and current['fighters'][0]['meter'] >= 100:
            break
        if current['phase'] == 'roundEnd':
            step(page, 215)
        elif current['phase'] == 'intro':
            step(page, 45)
        else:
            approach(page); step(page, 1, {'heavy': True}); step(page, 72)
    assert state(page)['fighters'][0]['meter'] >= 100
    step(page, 1, {'special': True})
    for _ in range(115):
        if state(page)['stats']['superHits'] >= 3:
            break
        step(page, 1)
    assert state(page)['stats']['superHits'] == 3
    hashes.append(snapshot(page, '02-bellbreak.jpg'))

    # Character selection shows all four original silhouettes and all selectable options.
    page.click('#select-button')
    hashes.append(snapshot(page, '03-roster.jpg'))
    page.locator('#select-dialog .close').click()

    # Win a real first-to-two match. No health, timer, result or pose is fabricated.
    start(page, p1=0, p2=1, stage=2, mode='versus')
    for _ in range(90):
        current = state(page)
        if current['phase'] == 'matchEnd':
            break
        if current['phase'] == 'roundEnd':
            step(page, 180)
            continue
        approach(page)
        step(page, 1, {'heavy': True})
        step(page, 68)
    assert state(page)['phase'] == 'matchEnd', 'real match must finish with a winner'
    assert state(page)['fighters'][0]['wins'] == 2
    step(page, 12)
    hashes.append(snapshot(page, '04-victory.jpg'))
    snapshot(page, f'victory-pass-{pass_index}.png', png=True)
    (ARTIFACTS / f'victory-state-{pass_index}.json').write_text(json.dumps(state(page), sort_keys=True, indent=2), encoding='utf-8')
    return hashes


report = {}
try:
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(headless='--headed' not in sys.argv, args=['--disable-lcd-text', '--font-render-hinting=none'])
        page = browser.new_page(viewport={'width': 1280, 'height': 900}, device_scale_factor=1)
        errors, external, failed = [], [], []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.on('console', lambda message: errors.append(message.text) if message.type == 'error' else None)
        page.on('request', lambda request: external.append(request.url) if not request.url.startswith(ORIGIN) and not request.url.startswith('data:') else None)
        page.on('requestfailed', lambda request: failed.append(request.url))
        page.goto(ORIGIN + '/?qa=1', wait_until='networkidle')
        page.evaluate('document.fonts.ready')
        assert page.evaluate('document.fonts.check(\'700 24px Forge\') && document.fonts.check(\'16px Barlow\')')
        first = capture_set(page, 1)
        second = capture_set(page, 2)
        assert first[:3] == second[:3], {'first': first, 'second': second}
        assert (ARTIFACTS / 'cover-pass-1.png').read_bytes() == (ARTIFACTS / 'cover-pass-2.png').read_bytes()
        assert (ARTIFACTS / 'victory-state-1.json').read_bytes() == (ARTIFACTS / 'victory-state-2.json').read_bytes()

        # Browser events, rather than direct simulation commands, exercise the controls too.
        page.reload(wait_until='networkidle')
        page.keyboard.press('Enter')
        page.keyboard.down('KeyD')
        page.keyboard.down('ArrowLeft')
        page.wait_for_timeout(1100)
        page.keyboard.up('KeyD'); page.keyboard.up('ArrowLeft')
        assert abs(state(page)['fighters'][0]['x'] - state(page)['fighters'][1]['x']) < 120
        page.keyboard.press('KeyF'); page.wait_for_timeout(240)
        assert state(page)['fighters'][1]['hp'] < 1000, 'P1 real keyboard strike did not land'
        page.wait_for_timeout(500)
        page.keyboard.press('KeyJ'); page.wait_for_timeout(240)
        assert state(page)['fighters'][0]['hp'] < 1000, 'P2 real keyboard strike did not land'
        page.keyboard.press('Escape'); saved_tick = state(page)['tick']; page.wait_for_timeout(120); assert state(page)['tick'] == saved_tick
        page.keyboard.press('Escape'); page.wait_for_timeout(120); assert state(page)['tick'] > saved_tick
        page.keyboard.press('KeyM'); assert page.locator('#mute-button').get_attribute('aria-pressed') == 'true'
        page.click('#guide-button'); assert page.locator('#guide-dialog').evaluate('(node) => node.open'); page.click('#close-guide')
        page.click('#select-button'); page.select_option('#mode-select', 'training'); page.select_option('#stage-select', '1'); page.select_option('#p1-select', '3'); page.click('#start-selected'); page.wait_for_timeout(700)
        assert state(page)['mode'] == 'training'; assert state(page)['stage']['id'] == 'skyrail'

        # Narrow viewport and keyboard focus remain usable; no document overflow.
        page.set_viewport_size({'width': 600, 'height': 800})
        page.click('#select-button')
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        assert page.locator('#start-selected').is_visible()
        page.screenshot(path=str(ARTIFACTS / 'narrow.png'))
        page.locator('#select-dialog .close').click()
        report = {'browser': browser.version, 'headed': '--headed' in sys.argv, 'combat_checks': 20, 'screenshot_sha256': second, 'deterministic_cover_png': True, 'deterministic_final_simulation': True, 'victory_full_ui_pixel_match': first[3] == second[3], 'fonts_loaded': True, 'console_errors': errors, 'external_requests': external, 'failed_requests': failed, 'real_keyboard_both_players': True, 'pause_resume_mute_select': True, 'responsive_overflow': False}
        assert not errors and not external and not failed, report
        browser.close()
finally:
    server.shutdown()

(ARTIFACTS / 'browser-qa.json').write_text(json.dumps(report, indent=2), encoding='utf-8')
print(json.dumps(report, indent=2))
