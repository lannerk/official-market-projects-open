#!/usr/bin/env python3
"""Looks for what may not be in this repository: internal numbers, names of seats, paths of the home
projects, addresses of a private network, things shaped like keys.   python tools/check-clean.py [path...]
Exit 1 when something is found. Add a line to tools/clean-allow.txt (path<TAB>text) for a false alarm."""
import os, re, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RULES = [
    ("internal number", re.compile(r"(?<![A-Za-z0-9])(?:[KTB]-\d{3,4}|AD\d{2,3})(?![A-Za-z0-9])")),
    ("name of a seat", re.compile("监督席|审查席|开发席|维护席|研究席|帮手[0-9一二三四五六七八九]")),
    ("path of a home project", re.compile(r"claude-outputs[/\\]|ai[/\\](?:tasks|mail|state|rules)[/\\]|[A-Za-z]:\\projects\\|ops[/\\](?:scripts|verify)[/\\]|src[/\\](?:piev|frey|craft)[/\\]|product[/\\]requirements[/\\]")),
    ("private network address", re.compile(r"(?<![0-9.])(?:192\.168|10\.\d{1,3}|172\.(?:1[6-9]|2\d|3[01]))\.\d{1,3}\.\d{1,3}(?![0-9])")),
    ("looks like a key", re.compile(r"(?:sk-[A-Za-z0-9_-]{20,}|gh[pousr]_[A-Za-z0-9]{30,}|AKIA[0-9A-Z]{16}|-----BEGIN [A-Z ]*PRIVATE KEY-----)")),
]
SKIP = (".png", ".jpg", ".jpeg", ".gif", ".webp", ".ico", ".wasm", ".zip", ".gz", ".tgz", ".pdf", ".woff", ".woff2", ".ttf", ".exe", ".dll")
SELF = {"tools/check-clean.py"}


def tracked(paths):
    out = subprocess.run(["git", "-C", ROOT, "ls-files", "-co", "--exclude-standard", "--", *paths], capture_output=True, text=True, encoding="utf-8")
    return [line for line in out.stdout.splitlines() if line]


def allowed():
    path = os.path.join(ROOT, "tools", "clean-allow.txt")
    if not os.path.exists(path):
        return set()
    with open(path, encoding="utf-8") as handle:
        return {tuple(line.rstrip("\n").split("\t", 1)) for line in handle if "\t" in line and not line.startswith("#")}


def main():
    allow, found = allowed(), 0
    for rel in tracked(sys.argv[1:] or ["."]):
        if rel in SELF or rel.lower().endswith(SKIP):
            continue
        try:
            with open(os.path.join(ROOT, rel), encoding="utf-8") as handle:
                lines = handle.read().splitlines()
        except (UnicodeDecodeError, OSError):
            continue
        for number, line in enumerate(lines, 1):
            for what, rule in RULES:
                for hit in rule.finditer(line):
                    if (rel, hit.group(0)) in allow:
                        continue
                    found += 1
                    print(f"{rel}:{number}: {what}: {hit.group(0)}")
    print("check-clean: nothing found" if found == 0 else f"check-clean: {found} to take out")
    return 1 if found else 0


if __name__ == "__main__":
    sys.exit(main())
