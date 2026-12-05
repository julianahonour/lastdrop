"""Sign an explicitly non-transaction challenge with a Foundry keystore."""

import os
import platform
import subprocess
import sys

path, challenge = sys.argv[1:]
if not challenge.startswith("LastDrop local signer check only."):
    raise SystemExit("Unexpected challenge type")
password = sys.stdin.buffer.read(1025)
if not password or len(password) > 1024:
    raise SystemExit("Invalid password input")
with os.fdopen(os.memfd_create("lastdrop-passphrase"), "w+b") as secret:
    secret.write(password)
    secret.flush()
    secret.seek(0)
    arch = {"x86_64": "amd64", "aarch64": "arm64"}[platform.machine()]
    cast = f"./node_modules/@foundry-rs/cast-linux-{arch}/bin/cast"
    result = subprocess.run(
        [cast, "wallet", "sign", "--keystore", path,
         "--password-file", f"/proc/self/fd/{secret.fileno()}", challenge],
        pass_fds=(secret.fileno(),),
        capture_output=True,
        check=False,
    )
    if result.returncode and password.decode() != password.decode().strip():
        result = subprocess.run(
            ["node", "scripts/sign-release-exact.mjs", path, challenge],
            input=password, capture_output=True, check=False,
        )
    if result.returncode:
        raise SystemExit("Could not sign the local challenge")
    sys.stdout.buffer.write(result.stdout)
