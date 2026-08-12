#!/usr/bin/env python3
"""Strip emoji characters from text files.

Usage:
    strip_emojis.py <path> [--ext .html,.css,.js] [--dry-run]

<path> can be a file or directory. Defaults to current directory.
By default targets .html .css .js files. Prints a per-file summary.
"""
from __future__ import annotations

import argparse
import re
import sys
from pathlib import Path


EMOJI_RANGES = (
    "\U0001F300-\U0001F5FF"   # Misc symbols & pictographs
    "\U0001F600-\U0001F64F"   # Emoticons
    "\U0001F680-\U0001F6FF"   # Transport & map
    "\U0001F700-\U0001F77F"   # Alchemical
    "\U0001F780-\U0001F7FF"   # Geometric Shapes Extended
    "\U0001F800-\U0001F8FF"   # Supplemental Arrows-C
    "\U0001F900-\U0001F9FF"   # Supplemental Symbols & Pictographs
    "\U0001FA00-\U0001FA6F"   # Chess, etc.
    "\U0001FA70-\U0001FAFF"   # Symbols & Pictographs Extended-A
    "\U0001FB00-\U0001FBFF"   # Symbols for Legacy Computing
    "\U0001F000-\U0001F02F"   # Mahjong
    "\U0001F0A0-\U0001F0FF"   # Playing cards
    "\U0001F100-\U0001F1FF"   # Enclosed alphanumeric / regional indicators
    "\U0001F200-\U0001F2FF"   # Enclosed ideographic
    "☀-➿"           # Misc symbols & dingbats
    "⌀-⏿"           # Misc technical (incl. ⌚)
    "⬀-⯿"           # Misc symbols & arrows
    "←-⇿"           # Arrows (selective — see SAFE_KEEP below)
    "■-◿"           # Geometric Shapes
    "✀-➿"           # Dingbats
)

# Strip emoji glyphs, plus variation selectors and ZWJ used in emoji sequences.
PATTERN = re.compile(
    f"[{EMOJI_RANGES}]"
    "|[︀-️]"      # Variation selectors
    "|‍"               # ZWJ
    "|[\U000E0020-\U000E007F]"  # Tag characters (used in flag sequences)
    "|[\U0001F3FB-\U0001F3FF]"  # Skin tone modifiers
)

# Characters we never want to strip even though they sit inside the ranges above.
# Arrows (←→↑↓) and basic geometric shapes can legitimately appear in code/UI.
SAFE_KEEP = set("←→↑↓↔↕")


def strip(text: str) -> tuple[str, int]:
    removed = 0

    def repl(match: re.Match) -> str:
        nonlocal removed
        char = match.group(0)
        if char in SAFE_KEEP:
            return char
        removed += 1
        return ""

    cleaned = PATTERN.sub(repl, text)
    # Collapse double spaces left between non-whitespace tokens (e.g., "foo  bar"
    # left behind by an emoji between two words). Lookarounds guard the leading
    # indentation so 4-space / 6-space indents are not flattened.
    cleaned = re.sub(r"(?<=\S)[ \t]{2,}(?=\S)", " ", cleaned)
    return cleaned, removed


def iter_targets(root: Path, exts: set[str]) -> list[Path]:
    if root.is_file():
        return [root]
    files: list[Path] = []
    for p in root.rglob("*"):
        if not p.is_file():
            continue
        if p.suffix.lower() not in exts:
            continue
        if any(part.startswith(".") for part in p.relative_to(root).parts):
            # Skip dotfiles/dotdirs (.git, .vscode, etc.)
            continue
        if "node_modules" in p.parts:
            continue
        files.append(p)
    return files


def main() -> int:
    ap = argparse.ArgumentParser(description="Strip emojis from text files.")
    ap.add_argument("path", nargs="?", default=".", help="File or directory (default: cwd)")
    ap.add_argument("--ext", default=".html,.css,.js",
                    help="Comma-separated extensions to include (default: .html,.css,.js)")
    ap.add_argument("--dry-run", action="store_true", help="Report only, do not write")
    args = ap.parse_args()

    root = Path(args.path).expanduser().resolve()
    if not root.exists():
        print(f"error: {root} does not exist", file=sys.stderr)
        return 1

    exts = {e if e.startswith(".") else f".{e}" for e in args.ext.split(",") if e.strip()}
    targets = iter_targets(root, exts)
    if not targets:
        print(f"no matching files under {root} (ext={','.join(sorted(exts))})")
        return 0

    total_removed = 0
    changed_files: list[tuple[Path, int]] = []
    for fp in targets:
        try:
            original = fp.read_text(encoding="utf-8")
        except UnicodeDecodeError:
            continue
        cleaned, removed = strip(original)
        if removed == 0:
            continue
        total_removed += removed
        changed_files.append((fp, removed))
        if not args.dry_run:
            fp.write_text(cleaned, encoding="utf-8")

    if not changed_files:
        print(f"no emojis found in {len(targets)} file(s) under {root}")
        return 0

    verb = "would remove" if args.dry_run else "removed"
    print(f"{verb} {total_removed} emoji char(s) across {len(changed_files)} file(s):")
    for fp, n in changed_files:
        rel = fp.relative_to(root) if root.is_dir() else fp.name
        print(f"  {rel}: {n}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
