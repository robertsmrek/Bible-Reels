"""Decrypts the text and the pronunciation into private/, for work on the content.

python3 tools/decrypt.py        needs the password; other changes of the app do not need this step
"""

import json

import vault
from cryptography.exceptions import InvalidTag


def main():
    encrypted = vault.ENCRYPTED_TEXT.read_bytes()
    key = vault.derive_key(vault.get_password(), encrypted[: vault.SALT_SIZE])
    try:
        text = vault.unseal(encrypted[vault.SALT_SIZE :], key)
    except InvalidTag:
        raise SystemExit("Heslo nesedí.")
    pack = json.loads((vault.ROOT / "hlas/pack.json").read_text())
    pronunciation = vault.unseal((vault.ROOT / "hlas" / pack["pronunciation"]).read_bytes(), key)

    vault.PRIVATE.mkdir(exist_ok=True)
    vault.PLAIN_TEXT.write_bytes(text)
    vault.PLAIN_PRONUNCIATION.write_bytes(pronunciation)
    print("Hotovo:", vault.PLAIN_TEXT, "a", vault.PLAIN_PRONUNCIATION)


if __name__ == "__main__":
    main()
