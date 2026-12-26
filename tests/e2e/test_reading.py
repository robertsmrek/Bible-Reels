"""Turning cards, counting of read verses, plans, the ribbon and jumps."""

SHOWN_LONG_AGO = (
    "Date.now = ((now) => () => now() + 60000)(Date.now)"  # the card was on the screen for a minute
)


def read_cards(app, count):
    for _ in range(count):
        app.page.evaluate(SHOWN_LONG_AGO)
        app.run("reader/pager.js", "m.turnBy(1)")
        app.page.wait_for_timeout(30)


def test_one_swipe_turns_one_card(app):
    position = "m.session.position"
    assert app.run("reader/session.js", position) == 0
    app.swipe(300)
    assert app.run("reader/session.js", position) == 1
    app.swipe(10)  # too short
    assert app.run("reader/session.js", position) == 1
    app.swipe(-300)
    assert app.run("reader/session.js", position) == 0


def test_skipped_cards_do_not_count_as_read(app):
    for _ in range(5):
        app.run("reader/pager.js", "m.turnBy(1)")
    assert app.run("state/reading.js", "m.readCount.all") == 0
    read_cards(app, 3)
    assert app.run("state/reading.js", "m.readCount.all") > 0


def test_progress_survives_restart(app):
    read_cards(app, 6)
    before = app.run("state/reading.js", "m.readCount.all")
    place = app.page.inner_text("#ref")
    app.restart()
    assert app.run("state/reading.js", "m.readCount.all") == before
    assert app.page.inner_text("#ref") == place


def test_every_text_fits_on_the_card(app):
    for size in (18, 22, 29):
        app.run("state/state.js", f"{{ m.state.fontSize = {size} }}")
        overflowing = app.page.evaluate(
            """async () => {
              const { showPosition, liveCards } = await import('/src/reader/pager.js');
              const { FREE_DECK } = await import('/src/reader/session.js');
              const bad = [];
              for (let p = 0; p < FREE_DECK.length; p += 97) {
                showPosition(p);
                const text = liveCards.get(p).element.querySelector('.txt');
                if (text.scrollHeight > text.clientHeight + 1) bad.push(p);
              }
              return bad;
            }"""
        )
        assert overflowing == []


def test_ribbon_moves_only_by_hand(app):
    app.page.tap("#ribbon")
    bookmark = app.run("state/state.js", "m.state.bookmark.g")
    app.run("reader/navigation.js", "m.jumpTo(20000)")
    read_cards(app, 8)
    assert app.run("state/state.js", "m.state.bookmark.g") == bookmark
    app.run("reader/navigation.js", "m.jumpTo(25000)")
    app.page.tap("#backto")
    assert app.where == "Genezis 1"


def test_way_back_after_a_visit(app):
    read_cards(app, 12)
    place = app.run("state/state.js", "m.state.readingPlace")
    app.run("reader/navigation.js", "m.jumpTo(20000)")
    assert "Späť na Genezis" in app.page.inner_text("#backto")
    app.page.tap("#backto")
    assert app.where.startswith("Genezis")
    assert app.run("state/state.js", "m.state.readingPlace") >= place
    assert app.page.is_hidden("#backto")


def test_day_of_a_plan(app):
    app.tab("progress")
    app.page.tap("[data-plans]")
    app.page.tap("[data-plan=evanjelia]")
    app.page.tap("[data-start-reading]")
    assert app.where == "Matúš 1"
    read_cards(app, app.run("reader/session.js", "m.session.deck.length - 1"))
    assert "Deň 1 z 30 máš za sebou" in app.page.inner_text(".card.done")
    app.restart()
    assert app.run("state/state.js", "m.state.planProgress.evanjelia.day") == 1


def test_enoch_does_not_count_into_the_bible(app):
    app.page.evaluate(
        """async () => {
          const { BOOKS } = await import('/src/text/library.js');
          const { markRead } = await import('/src/state/reading.js');
          for (let v = BOOKS.at(-1).firstVerse; v < BOOKS.at(-1).endVerse; v++) markRead(v);
        }"""
    )
    assert app.run("state/reading.js", "m.biblePercent()") == 0
