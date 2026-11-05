#!/usr/bin/env python3
"""Install the committed skill snapshot without downloads; back up changed installs."""
import argparse
import datetime
import filecmp
import os
from pathlib import Path
import shutil
import sys

ROOT = Path(__file__).resolve().parent.parent

def same(a, b):
    if not b.is_dir() or b.is_symlink():
        return False
    cmp = filecmp.dircmp(a, b, ignore=['__pycache__', '.DS_Store'])
    return not (cmp.left_only or cmp.right_only or cmp.funny_files) and all(
        filecmp.cmp(a / n, b / n, shallow=False) for n in cmp.common_files
    ) and all(same(a / n, b / n) for n in cmp.common_dirs)

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--target', type=Path, default=Path(os.environ.get('CODEX_HOME', str(Path.home()/'.codex'))) / 'skills')
    parser.add_argument('--check', action='store_true', help='Compare only; never write')
    args = parser.parse_args()
    target = args.target.expanduser().absolute()
    sources = sorted(ROOT.glob('plugins/*/skills/*/SKILL.md'))
    names = [p.parent.name for p in sources]
    if len(names) != len(set(names)):
        raise ValueError('Duplicate skill folder names')
    runtime = ROOT/'plugins/friskill-motion/tools/motiscope'
    pairs = [(p.parent, target/p.parent.name) for p in sources]
    pairs.append((runtime, target.parent/'fri-skill-tools/motiscope'))
    changed = [(src, dst) for src, dst in pairs if not same(src, dst)]
    if args.check:
        for _, dst in changed:
            print(f'DIFFERENT {dst}')
        if not changed:
            print(f'OK: {len(sources)} skills and Motiscope runtime match')
        return bool(changed)
    # Check every destination before copying, so restricted sessions fail early.
    bin_dir = target.parent/'bin'
    for dst in [dst for _, dst in changed] + [bin_dir/'motiscope']:
        probe = dst if dst.exists() else dst.parent
        while not probe.exists():
            probe = probe.parent
        if not os.access(probe, os.W_OK):
            raise PermissionError(f'Not writable: {probe}. Run this installer in your local terminal.')
    stamp = datetime.datetime.now().strftime('%Y%m%d-%H%M%S-%f')
    backup = target.parent/'fri-skill-backups'/stamp
    for src, dst in changed:
        dst.parent.mkdir(parents=True, exist_ok=True)
        if dst.exists() or dst.is_symlink():
            old = backup/dst.relative_to(target.parent)
            old.parent.mkdir(parents=True, exist_ok=True)
            shutil.move(str(dst), str(old))
        shutil.copytree(src, dst, ignore=shutil.ignore_patterns('__pycache__', '*.pyc', '.DS_Store'))
    bin_dir.mkdir(parents=True, exist_ok=True)
    link = bin_dir/'motiscope'
    runtime_bin = target.parent/'fri-skill-tools/motiscope/bin/motiscope'
    if link.exists() or link.is_symlink():
        if not (link.is_symlink() and link.resolve() == runtime_bin.resolve()):
            backup.mkdir(parents=True, exist_ok=True)
            shutil.move(str(link), str(backup/'motiscope-bin'))
        else:
            link.unlink()
    link.symlink_to(os.path.relpath(runtime_bin, bin_dir))
    print(f'Installed {len(sources)} skills into {target}; {len(changed)} directories updated')
    print(f'Motiscope CLI: {link}')
    print(f'Add to your shell PATH if needed: export PATH="{bin_dir}:$PATH"')
    if backup.exists():
        print(f'Backups: {backup}')
    missing = [name for name in ('ffmpeg','ffprobe') if not shutil.which(name)]
    if missing:
        print('Missing optional video analysis dependencies: '+', '.join(missing))
        print('macOS: brew install ffmpeg; Debian/Ubuntu: sudo apt install ffmpeg')
    return 0

if __name__ == '__main__':
    try:
        sys.exit(main())
    except (OSError, ValueError) as exc:
        print(f'Installation failed: {exc}', file=sys.stderr)
        sys.exit(1)
