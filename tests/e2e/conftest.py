"""Tests run in Chromium with the size of a phone, on the made-up text, so they do not need the password."""

import pathlib
import sys
import threading

import pytest
from playwright.sync_api import sync_playwright

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "tools"))
from sample_text import SAMPLE_PASSWORD  # noqa: E402
from serve import create_server  # noqa: E402

PHONE = {"width": 402, "height": 812}


def start_server(**options) -> str:
    server = create_server(sample=True, **options)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return f"http://localhost:{server.server_port}/"


class App:
    """The app in one browser context. Reads its state through its own modules."""

    def __init__(self, page, url):
        self.page = page
        self.url = url
        self.errors = []
        page.on("pageerror", lambda error: self.errors.append(str(error)))

    def open(self):
        self.page.goto(self.url)

    def unlock(self, password=SAMPLE_PASSWORD):
        self.page.fill("#lock input", password)
        self.page.tap("#lock button")

    def wait_until_ready(self):
        self.page.wait_for_selector(".card")
        self.page.wait_for_function("!document.documentElement.classList.contains('boot')")

    def start(self):
        self.open()
        self.unlock()
        self.wait_until_ready()
        return self

    def restart(self):
        self.page.reload()
        self.wait_until_ready()

    def run(self, module: str, expression: str):
        """Evaluates an expression with the exports of a module: run('state/state.js', 'm.state.planId')."""
        return self.page.evaluate(f"import('/src/{module}').then((m) => {expression})")

    def leave_intro(self):
        """The first card is the introduction to Genesis; the buttons over the text are only on cards of text."""
        self.run("reader/pager.js", "m.turnBy(1)")
        self.page.wait_for_selector("#mark")

    def tab(self, name: str):
        self.page.tap(f"nav [data-page={name}]")

    def tap_covered(self, selector: str):
        """Taps a button that lies under the label for haptics (lib/haptics.js)."""
        self.page.tap(selector, force=True)
        self.page.wait_for_timeout(50)

    def swipe(self, dy: int):
        """Positive = to the next card."""
        self.page.evaluate(
            """async (dy) => {
              const target = document.querySelector('#feed'), y = 500;
              const fire = (type, y) => {
                const touch = new Touch({ identifier: 1, target, clientX: 200, clientY: y });
                const touches = type === 'touchend' ? [] : [touch];
                target.dispatchEvent(new TouchEvent(type, { bubbles: true, cancelable: true, touches, changedTouches: [touch] }));
              };
              fire('touchstart', y);
              for (let i = 1; i <= 5; i++) { fire('touchmove', y - dy * i / 5); await new Promise((r) => setTimeout(r, 16)); }
              fire('touchend', y - dy);
            }""",
            dy,
        )
        self.page.wait_for_timeout(450)

    def back(self):
        """The back button of Android."""
        self.page.go_back()
        self.page.wait_for_timeout(100)

    @property
    def where(self) -> str:
        return self.page.inner_text("#where")

    @property
    def toast(self) -> str:
        return self.page.text_content("#toast")


@pytest.fixture(scope="session")
def browser():
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch()
        yield browser
        browser.close()


@pytest.fixture(scope="session")
def url():
    return start_server()


@pytest.fixture
def new_app(browser):
    contexts = []

    def create(url):
        context = browser.new_context(viewport=PHONE, has_touch=True, is_mobile=True)
        context.set_default_timeout(10_000)
        contexts.append(context)
        return App(context.new_page(), url)

    yield create
    for context in contexts:
        context.close()


@pytest.fixture
def app(new_app, url):
    """The unlocked app on the introduction to Genesis. Fails the test when the page reported an error."""
    app = new_app(url).start()
    yield app
    assert app.errors == []
