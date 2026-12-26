"""The back button of Android closes the top layer, never the whole app while something is open."""


def page_name(app):
    app.page.wait_for_timeout(100)  # the history is updated after the action
    return app.run("reader/session.js", "m.session.page")


def layers(app):
    app.page.wait_for_timeout(100)
    return app.page.evaluate("history.state?.depth || 0")


def test_back_goes_one_page_up(app):
    app.tab("progress")
    app.page.tap("[data-settings]")
    app.page.tap("[data-about]")
    assert page_name(app) == "about"
    for expected in ("settings", "progress", "home"):
        app.back()
        assert page_name(app) == expected
    assert layers(app) == 0


def test_back_closes_a_panel_first(app):
    app.leave_intro()
    app.page.tap("#who")
    assert layers(app) == 1
    app.back()
    assert app.page.is_hidden("#sheet")
    assert page_name(app) == "home"


def test_back_keeps_a_written_note(app):
    app.leave_intro()
    app.tap_covered("#pen")
    app.page.fill("#sheet textarea", "poznámka")
    page_name(app)
    app.back()
    assert app.page.is_hidden("#sheet")
    assert app.run("state/state.js", "Object.values(m.state.notes)[0].n") == "poznámka"


def test_back_in_the_choice_of_verses_returns_to_the_studio(app):
    app.leave_intro()
    app.tap_covered("#share")
    app.page.tap("[data-act=pick]")
    assert layers(app) == 2
    app.back()
    assert app.page.is_visible("#sheet canvas")
    app.back()
    assert app.page.is_hidden("#sheet")


def test_closing_in_the_app_leaves_nothing_in_the_history(app):
    app.tab("library")
    app.page.tap("[data-library-tab='1']")
    app.page.tap("text=Marek")
    assert layers(app) == 2
    app.page.tap("[data-chapter='3']")
    assert layers(app) == 0
    app.leave_intro()
    app.page.tap("#who")
    app.page.tap("[data-a=pick]")  # closes the panel and opens a page
    assert page_name(app) == "plans"
    assert layers(app) == 1
    app.back()
    assert page_name(app) == "home"


def test_history_is_repaired_after_reload(app):
    app.tab("progress")
    app.page.tap("[data-settings]")
    assert layers(app) == 2
    app.restart()
    assert page_name(app) == "home"
    app.page.wait_for_timeout(300)
    assert layers(app) == 0
