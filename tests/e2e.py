"""Essai du jeu dans Chromium et WebKit, servi sous /puissance-4/ comme sur GitHub Pages.

Voir AGENTS.md pour la commande. Un dossier en argument recoit des captures d'ecran.
"""
import functools
import http.server
import pathlib
import shutil
import sys
import tempfile
import threading
import time

from playwright.sync_api import expect, sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
SHOTS = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else None


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def serve():
    site = pathlib.Path(tempfile.mkdtemp())
    shutil.copytree(ROOT, site / "puissance-4", ignore=shutil.ignore_patterns(".git"))
    handler = functools.partial(Quiet, directory=str(site))
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return f"http://127.0.0.1:{server.server_port}/puissance-4/"


def check(browser, url, name, options):
    context = browser.new_context(**options)
    page = context.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: m.type == "error" and errors.append(m.text))
    page.on("response", lambda r: r.status >= 400 and errors.append(f"{r.status} {r.url}"))
    page.goto(url)
    columns = page.locator(".column")
    status = page.locator("#status")
    tokens = page.locator(".cell.p1, .cell.p2")
    press = (lambda i: columns.nth(i).tap()) if options.get("has_touch") else (lambda i: columns.nth(i).click())
    expect(columns).to_have_count(7)

    width = page.evaluate("document.documentElement.scrollWidth")
    assert width <= page.viewport_size["width"], f"{name} : debordement horizontal ({width})"

    grid = page.locator("#board").bounding_box()
    bottom = grid["y"] + grid["height"]
    assert bottom <= page.viewport_size["height"], f"{name} : grille coupee ({bottom})"

    # Contre l'ordinateur, a chaque niveau : un coup, puis la reponse.
    for level in ["facile", "moyen", "difficile"]:
        page.select_option("#level", level)
        expect(tokens).to_have_count(0)
        start = time.time()
        press(3)
        expect(tokens).to_have_count(2, timeout=20000)
        expect(status).to_have_text("À vous de jouer")
        print(f"  {name} {level} : reponse en {time.time() - start:.1f} s")

    # Changer pendant que l'ordinateur reflechit : son coup ne doit pas arriver.
    press(2)
    page.click("#new-game")
    page.wait_for_timeout(1500)
    expect(tokens).to_have_count(0)

    # A la partie suivante, l'ordinateur commence.
    for _ in range(30):
        if page.locator("#board.over").count():
            break
        before = tokens.count()
        free = next(i for i in [0, 1, 2, 3, 4, 5, 6]
                    if columns.nth(i).locator(".cell:not(.p1):not(.p2)").count())
        press(free)
        page.wait_for_function(
            "n => document.querySelectorAll('.cell.p1, .cell.p2').length >= n + 2"
            " || document.querySelector('#board.over')", arg=before, timeout=20000)
    expect(status).to_contain_text("Touchez la grille pour rejouer")
    page.click("#new-game")
    expect(tokens).to_have_count(1, timeout=20000)
    expect(page.locator(".cell.p2")).to_have_count(1)

    # A deux : victoire, score, puis nouvelle partie commencee par l'autre.
    page.select_option("#mode", "deux")
    expect(page.locator("#level")).to_be_hidden()
    for col in [0, 1, 0, 1, 0, 1, 0]:
        press(col)
    expect(status).to_contain_text("Rouge gagne")
    expect(page.locator(".cell.win")).to_have_count(4)
    expect(page.locator("#score-1")).to_have_text("1")
    if SHOTS:
        page.wait_for_timeout(500)
        page.screenshot(path=str(SHOTS / f"{name}.png"))
    press(4)  # toucher la grille relance
    expect(tokens).to_have_count(0)
    expect(status).to_have_text("Au tour de Jaune")

    # Colonne pleine : un coup de plus est ignore.
    for _ in range(7):
        press(5)
    expect(tokens).to_have_count(6)
    expect(status).to_have_text("Au tour de Jaune")

    # Clavier.
    page.keyboard.press("1")
    expect(tokens).to_have_count(7)
    page.keyboard.press("ArrowRight")
    page.keyboard.press("Enter")
    expect(tokens).to_have_count(8)

    assert not errors, f"{name} : {errors}"
    print(f"{name} : OK")
    context.close()


url = serve()
with sync_playwright() as p:
    phone = dict(p.devices["iPhone 13"])
    phone.pop("default_browser_type")
    cases = [
        (p.chromium, "ordinateur", {"viewport": {"width": 1280, "height": 800}}),
        (p.chromium, "petit-telephone", {"viewport": {"width": 320, "height": 568}, "has_touch": True, "is_mobile": True}),
        (p.chromium, "telephone-couche", {"viewport": {"width": 844, "height": 390}, "has_touch": True}),
        (p.webkit, "iphone-webkit", phone),
        (p.firefox, "firefox", {"viewport": {"width": 1024, "height": 768}}),
    ]
    for engine, name, options in cases:
        browser = engine.launch()
        check(browser, url, name, options)
        browser.close()
