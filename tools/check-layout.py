#!/usr/bin/env python3
"""Every package is where docs/layout.md says, has what it must have, and is listed in PACKAGES.md.
python tools/check-layout.py      Exit 1 when something is wrong."""
import os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SIDES = ("frey", "solbit")
KINDS = ('apps', 'plugins', 'skills', 'mcp', 'styles', 'examples', '_shared')
NAME = re.compile(r"^[a-z0-9][a-z0-9.-]*$")


def main():
    wrong, packages = [], []
    for side in SIDES:
        base = os.path.join(ROOT, side)
        if not os.path.isdir(base):
            wrong.append(f"{side}/ is missing")
            continue
        for kind in sorted(os.listdir(base)):
            path = os.path.join(base, kind)
            if not os.path.isdir(path):
                continue
            if kind not in KINDS:
                wrong.append(f"{side}/{kind}/: not one of {', '.join(KINDS)}")
                continue
            for name in sorted(os.listdir(path)):
                package = os.path.join(path, name)
                if not os.path.isdir(package):
                    continue
                rel = f"{side}/{kind}/{name}"
                if not NAME.match(name):
                    wrong.append(f"{rel}: the name may have only small letters, digits, '-' and '.'")
                if kind == "_shared":
                    needed = ("README.md", "LICENSE")
                else:
                    needed = ("README.md", "LICENSE")
                    packages.append(rel)
                for file in needed:
                    if not os.path.isfile(os.path.join(package, file)):
                        wrong.append(f"{rel}: no {file}")
    listed = set()
    index = os.path.join(ROOT, "PACKAGES.md")
    if os.path.isfile(index):
        with open(index, encoding="utf-8") as handle:
            listed = set(re.findall(r"`((?:frey|solbit)/[a-z_]+/[a-z0-9.-]+)`", handle.read()))
    else:
        wrong.append("PACKAGES.md is missing")
    for rel in packages:
        if rel not in listed:
            wrong.append(f"{rel}: not in PACKAGES.md")
    for rel in sorted(listed):
        if rel not in packages:
            wrong.append(f"PACKAGES.md lists {rel}, which is not there")
    for line in wrong:
        print(line)
    print(f"check-layout: {len(packages)} packages, " + ("all in order" if not wrong else f"{len(wrong)} wrong"))
    return 1 if wrong else 0


if __name__ == "__main__":
    sys.exit(main())
