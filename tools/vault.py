"""Encryption shared by the tools. The same format is read by start.js and src/playback/lili.js."""

import getpass
import gzip
import hashlib
import os
import pathlib

from cryptography.hazmat.primitives.ciphers.aead import AESGCM

ROOT = pathlib.Path(__file__).resolve().parent.parent
PRIVATE = ROOT / "private"  # in .gitignore: decrypted text, never commit it
ENCRYPTED_TEXT = ROOT / "data.enc"
PLAIN_TEXT = PRIVATE / "data.js"
PLAIN_PRONUNCIATION = PRIVATE / "pronunciation.json"

SALT_SIZE = 16
IV_SIZE = 12
PBKDF2_ITERATIONS = 600_000


def get_password() -> str:
    """From the variable BIBLIA_HESLO, else asks. It is never written anywhere."""
    return os.environ.get("BIBLIA_HESLO") or getpass.getpass("Heslo: ")


def derive_key(password: str, salt: bytes) -> bytes:
    return hashlib.pbkdf2_hmac("sha256", password.encode(), salt, PBKDF2_ITERATIONS, 32)


def seal(data: bytes, key: bytes) -> bytes:
    """IV + AES-GCM of the gzipped data."""
    iv = os.urandom(IV_SIZE)
    return iv + AESGCM(key).encrypt(iv, gzip.compress(data, 9, mtime=0), None)


def unseal(sealed: bytes, key: bytes) -> bytes:
    """Raises cryptography.exceptions.InvalidTag when the key is wrong."""
    return gzip.decompress(AESGCM(key).decrypt(sealed[:IV_SIZE], sealed[IV_SIZE:], None))
