"""Compatibility entry point. The production build is maintained in build.mjs."""
import subprocess

subprocess.run(["node", "build.mjs"], check=True)
