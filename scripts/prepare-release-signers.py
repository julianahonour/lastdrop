"""Verify the existing deployment signer and prepare the controlled demo wallets."""

import getpass
import hmac
import json
import os
from pathlib import Path
import platform
import re
import secrets
import stat
import subprocess
import sys
import tempfile
import warnings

ROOT = Path(__file__).resolve().parent.parent
EXPECTED = "0x2dFA9a152F2C9441e96Ed5307733F717E3165426"
ADDRESS = re.compile(r"0x[0-9a-fA-F]{40}")
SIGNATURE = re.compile(rb"0x[0-9a-fA-F]{130}")


def public_address(path):
    value = path.read_text().strip()
    if not ADDRESS.fullmatch(value):
        raise ValueError(f"{path.name} does not contain a valid public address.")
    return value


def check_encrypted(path):
    mode = path.lstat().st_mode
    if not stat.S_ISREG(mode) or mode & 0o077:
        raise ValueError(f"{path.name} must be a private regular file.")
    key = json.loads(path.read_text())
    if key.get("version") != 3 or not key.get("crypto", {}).get("ciphertext"):
        raise ValueError(f"{path.name} is not an encrypted version 3 keystore.")


def check_signer(path, password, challenge):
    check_encrypted(path)
    signed = subprocess.run(
        [sys.executable, "scripts/sign-release-challenge.py", str(path), challenge],
        input=password, capture_output=True,
    )
    signature = signed.stdout.strip()
    if signed.returncode or not SIGNATURE.fullmatch(signature):
        raise ValueError(f"Could not unlock {path.name} to sign the local challenge. Verify its passphrase in the terminal.")
    recovered = subprocess.run(
        ["node", "--input-type=module", "-e", """
          import {recoverMessageAddress} from 'viem'
          import {readFileSync} from 'node:fs'
          const [message, signature]=JSON.parse(readFileSync(0,'utf8'))
          console.log(await recoverMessageAddress({message,signature}))
        """],
        input=json.dumps([challenge, signature.decode()]).encode(), capture_output=True,
    )
    address = recovered.stdout.decode().strip()
    if recovered.returncode or not ADDRESS.fullmatch(address):
        raise ValueError(f"Could not recover the signer address for {path.name}.")
    return address


def match_address(actual, expected, role):
    if actual.lower() != expected.lower():
        raise ValueError(f"The {role} signature does not match its recorded public address. Its keystore was preserved.")


def prompt(label):
    with warnings.catch_warnings():
        warnings.simplefilter("error", getpass.GetPassWarning)
        value = getpass.getpass(label).encode()
    if not value or b"\x00" in value or len(value) > 1024:
        raise ValueError("Enter a nonempty passphrase of at most 1024 UTF-8 bytes.")
    return value


def prepare_demo(directory, role, password, challenge, cast):
    key = directory / f"lastdrop-{role}"
    sidecar = key.with_suffix(".address")
    if key.exists() or key.is_symlink():
        address = check_signer(key, password, challenge)
    else:
        if sidecar.exists() or sidecar.is_symlink():
            raise ValueError(f"The {role} address exists without its keystore. Both paths were left untouched.")
        with tempfile.TemporaryDirectory(prefix=".lastdrop-staging-", dir=directory) as stage:
            result = subprocess.run(
                [cast, "wallet", "new", stage, key.name, "--json"],
                env={**os.environ, "CAST_PASSWORD": password.decode()},
                capture_output=True,
            )
            if result.returncode:
                raise ValueError(f"Foundry could not create the encrypted {role} wallet.")
            staged = Path(stage) / key.name
            staged.chmod(0o600)
            address = check_signer(staged, password, challenge)
            os.link(staged, key)
    if sidecar.exists() or sidecar.is_symlink():
        match_address(address, public_address(sidecar), role)
    else:
        with sidecar.open("x") as file:
            file.write(address + "\n")
    return address


def main():
    os.chdir(ROOT)
    os.umask(0o077)
    if not sys.stdin.isatty():
        raise ValueError("Run this command in an interactive Ubuntu terminal for hidden input.")
    directory = Path("keystores")
    if directory.is_symlink() or directory.stat().st_mode & 0o077:
        raise ValueError("The keystores directory must be private and must not be a symlink.")
    deployment = directory / "lastdrop-mainnet"
    match_address(public_address(deployment.with_suffix(".address")), EXPECTED, "deployment")
    check_encrypted(deployment)
    arch = {"x86_64": "amd64", "aarch64": "arm64"}[platform.machine()]
    cast = f"./node_modules/@foundry-rs/cast-linux-{arch}/bin/cast"
    if not os.access(cast, os.X_OK):
        raise ValueError("The repository's Foundry Cast binary is unavailable.")
    challenge = "LastDrop local signer check only. No transaction, permit or approval. Nonce: " + secrets.token_hex(24)
    original = prompt("Existing deployment passphrase (hidden): ")
    match_address(check_signer(deployment, original, challenge), EXPECTED, "deployment")
    print("Deployment signature verified.")
    existing = any((directory / f"lastdrop-{role}").exists() for role in ("holder", "buyer"))
    label = "Existing demo wallets passphrase" if existing else "New strong demo wallets passphrase"
    demo = prompt(f"{label} (hidden): ")
    if len(demo.decode()) < 16 or hmac.compare_digest(demo, original):
        raise ValueError("Use a demo passphrase of at least 16 characters, different from the deployment passphrase.")
    if not hmac.compare_digest(demo, prompt("Confirm demo passphrase (hidden): ")):
        raise ValueError("The demo passphrases differ.")
    del original
    holder = prepare_demo(directory, "holder", demo, challenge, cast)
    buyer = prepare_demo(directory, "buyer", demo, challenge, cast)
    if len({EXPECTED.lower(), holder.lower(), buyer.lower()}) != 3:
        raise ValueError("The three release wallet addresses must be distinct.")
    print(f"Deployer / merchant: {EXPECTED}\nHolder / seller: {holder}\nBuyer / recipient: {buyer}")


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, KeyError, getpass.GetPassWarning) as error:
        raise SystemExit(f"Signer setup stopped: {error}") from None
    except (EOFError, KeyboardInterrupt):
        raise SystemExit("Signer setup canceled.") from None
