import subprocess
import sys

import conftest
import vault


def test_wrong_password_is_refused(new_app, url):
    app = new_app(url)
    app.open()
    app.unlock("zle heslo")
    app.page.wait_for_selector("text=Heslo nesedí")
    app.unlock()
    app.wait_until_ready()


def test_password_is_asked_only_once(app):
    app.restart()
    assert app.page.locator("#lock").count() == 0


def test_works_offline(new_app):
    app = new_app(conftest.start_server(service_worker=True)).start()
    app.page.evaluate("navigator.serviceWorker.ready")
    app.page.wait_for_function("navigator.serviceWorker.controller")
    app.page.context.set_offline(True)
    app.restart()
    assert app.where == "Genezis 1"
    assert app.errors == []


def test_service_worker_lists_the_current_files():
    command = [sys.executable, str(vault.ROOT / "tools/build_sw.py"), "--check"]
    result = subprocess.run(command, capture_output=True, text=True)
    assert result.returncode == 0, result.stderr
