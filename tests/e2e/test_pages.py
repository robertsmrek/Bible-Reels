"""Library, search, saved verses, settings, backup and sharing."""

import json

import pytest

PAGES = ["library", "saved", "progress", "plans", "settings", "backup", "about"]


@pytest.mark.parametrize("theme", ["dark", "light"])
def test_pages_open_and_fit_the_width(app, theme):
    app.run("state/state.js", f"{{ m.state.theme = '{theme}' }}")
    app.run("lib/appearance.js", "m.applyAppearance()")
    for name in PAGES:
        app.run("pages/router.js", f"m.openPage('{name}')")
        assert app.page.inner_text("#page").strip(), name
        assert app.page.evaluate(
            "page => page.scrollWidth <= page.clientWidth", app.page.query_selector("#page")
        ), name


def test_every_button_has_an_action(app):
    """A typo in a data-* attribute would leave a dead button."""
    source = app.page.evaluate("fetch('/src/pages/index.js').then((r) => r.text())")
    assert "registerPages" in source
    app.tab("library")
    for name, tab in (("discover", 2), ("old", 0), ("new", 1)):
        app.page.tap(f"[data-library-tab='{tab}']")
        without = app.page.evaluate(
            "[...page.querySelectorAll('button:not(#qx)')].filter((b) => !Object.keys(b.dataset).length).length"
        )
        assert without == 0, name


def test_open_chapter_from_library(app):
    app.tab("library")
    app.page.tap("[data-library-tab='1']")
    app.page.tap("text=Marek")
    app.page.tap("[data-chapter='3']")
    assert app.where == "Marek 4"


def test_search(app):
    app.tab("library")
    app.page.fill("#q", "Jn 3,16")
    app.page.tap(".hit:has-text('Ján 3,16')")
    assert app.where == "Ján 3"
    app.tab("library")
    app.page.fill("#q", "svetlo")
    app.page.wait_for_selector("h4:has-text('veršov')")
    assert app.page.locator(".hit mark").first.inner_text().lower().startswith("svetl")


def test_topic_story_and_way_back(app):
    app.tab("library")
    app.page.tap("[data-topic='0']")
    assert app.page.inner_text("#ref").startswith("Strach, 1 z")
    app.tab("library")
    app.page.tap("[data-group=parables]")
    app.page.locator("[data-story]").first.tap()
    app.run("reader/pager.js", "m.showPosition(999)")
    app.page.tap("[data-do=discover]")
    assert app.page.inner_text("h1") == "Podobenstvá"


def test_heart_and_note_are_saved(app):
    app.leave_intro()
    app.tap_covered("#mark")
    app.tap_covered("#pen")
    app.tap_covered("[data-color='2']")
    app.page.fill("#sheet textarea", "Moja <b>poznámka")
    app.page.tap("#sheet [data-label='']")
    app.page.fill(".newtag input", "rodina")
    app.page.tap("#sheet [data-a=x]")
    app.restart()
    app.tab("saved")
    assert app.page.locator(".saved-item").count() == 1
    text = app.page.inner_text(".saved-item")
    assert "Moja <b>poznámka" in text and "rodina" in text
    app.page.tap("[data-saved-kind=notes]")
    app.page.tap("[data-saved-label=rodina]")
    assert app.page.locator(".saved-item").count() == 1


def test_backup_and_restore_on_another_device(app, new_app, url):
    app.leave_intro()
    app.tap_covered("#mark")
    backup = app.run("state/serialize.js", "m.serialize()")
    other = new_app(url).start()
    other.run("pages/router.js", "m.openPage('backup')")
    other.page.fill("#bk", "nezmysel")
    other.page.tap("[data-restore-text]")
    assert other.toast == "Toto nie je platná záloha"
    other.page.fill("#bk", backup)
    other.page.tap("[data-restore-text]")
    assert other.toast == "Postup je obnovený"
    assert other.run("state/state.js", "m.state.hearts") == json.loads(backup)["mk"]
    assert other.errors == []


def test_sharing_studio(app):
    app.leave_intro()
    app.tap_covered("#share")
    app.page.tap("[data-act=pick]")
    app.page.tap("[data-pick='4']")
    app.page.tap("[data-act=picked]")
    for tab in ("background", "text", "colors", "verses"):
        app.page.tap(f"[data-tab={tab}]")
    app.page.tap("[data-tab=text]")
    app.page.tap("[data-value=square]")
    assert app.page.evaluate("document.querySelector('.view canvas').height") == 1080
    app.page.tap("#sheet [data-a=x]")
    assert app.page.is_hidden("#sheet")
    assert app.run("state/state.js", "m.state.shareStyle.ratio") == "square"


def test_silent_playing_turns_cards(app):
    app.leave_intro()
    app.run("state/state.js", "{ m.state.playPace = 40 }")
    app.tap_covered("#listen")
    app.page.wait_for_function(
        "document.querySelector('#ref').textContent.startsWith('Strana 2')", timeout=15_000
    )
    app.tap_covered("#listen")
    assert app.page.get_attribute("#listen", "aria-pressed") == "false"
