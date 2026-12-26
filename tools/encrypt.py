"""Encrypts private/data.js and private/pronunciation.json into the files of the web.

python3 tools/encrypt.py        needed only after a change of the text, the introductions or the cutting of cards

The salt stays the same, so the key saved in the phones of the users stays valid and nobody has to enter the password
again. Files whose content has not changed are left as they are.

python3 tools/encrypt.py --new-password        everybody will have to enter the new password once
"""

import getpass
import hashlib
import json
import os
import sys

import vault
from cryptography.exceptions import InvalidTag

VOICE = vault.ROOT / "hlas"
VOICE_FILES = ["lili.json", "lili.onnx", "ort-wasm-simd.wasm", "ort.wasm.min.js", "worker.js"]


def encrypt_text(password: str) -> bytes:
    """Returns the key."""
    encrypted = vault.ENCRYPTED_TEXT.read_bytes()
    salt, sealed = encrypted[: vault.SALT_SIZE], encrypted[vault.SALT_SIZE :]
    key = vault.derive_key(password, salt)
    try:
        current = vault.unseal(sealed, key)
    except InvalidTag:
        raise SystemExit("Heslo nesedí s data.enc. Na zmenu hesla je prepínač --new-password.")
    text = vault.PLAIN_TEXT.read_bytes()
    if text != current:
        vault.ENCRYPTED_TEXT.write_bytes(salt + vault.seal(text, key))
        print("data.enc: nový text")
    return key


def encrypt_pronunciation(key: bytes) -> str:
    """The name depends on the content, so that phones notice a change. Returns the name."""
    pronunciation = vault.PLAIN_PRONUNCIATION.read_bytes()
    name = f"vyslovnost-{hashlib.sha256(pronunciation + key).hexdigest()[:10]}.enc"
    if not (VOICE / name).exists():
        for old in VOICE.glob("vyslovnost-*.enc"):
            old.unlink()
        (VOICE / name).write_bytes(vault.seal(pronunciation, key))
        print(name)
    return name


def write_voice_pack(pronunciation: str):
    """Sizes are used for the progress of the download."""
    files = {name: (VOICE / name).stat().st_size for name in [*VOICE_FILES, pronunciation]}
    pack = {"pronunciation": pronunciation, "files": files}
    (VOICE / "pack.json").write_text(json.dumps(pack, indent=2) + "\n")


def encrypt_with_new_password() -> bytes:
    """Returns the new key."""
    password = getpass.getpass("Nové heslo: ")
    if len(password) < 8 or password != getpass.getpass("Ešte raz: "):
        raise SystemExit("Heslá sa nezhodujú alebo sú kratšie ako 8 znakov.")
    salt = os.urandom(vault.SALT_SIZE)
    key = vault.derive_key(password, salt)
    vault.ENCRYPTED_TEXT.write_bytes(salt + vault.seal(vault.PLAIN_TEXT.read_bytes(), key))
    return key


if __name__ == "__main__":
    is_new = "--new-password" in sys.argv
    key = encrypt_with_new_password() if is_new else encrypt_text(vault.get_password())
    write_voice_pack(encrypt_pronunciation(key))
    print("Hotovo. Teraz spusti tools/build_sw.py.")
