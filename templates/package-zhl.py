"""Package the verified preview and its portable sources without local files."""
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
import subprocess
import json
from tempfile import TemporaryDirectory

root = Path(__file__).resolve().parents[1]
name = 'ZHL原型模板_V1.0'
src = root / 'templates' / name
preview = root / 'docs/zhl-v1'
script = "console.log(JSON.stringify([...require('./build.cjs').render(process.argv[1]).files]))"
preview.mkdir(parents=True, exist_ok=True)
with TemporaryDirectory() as directory:
    out = Path(directory)
    assets = json.loads(subprocess.check_output(['node', '-e', script, str(out)], cwd=src))
    files = ['README.md','AGENTS.md', 'build.cjs', 'shell.html', 'style.css', 'player.js', 'prototype.json',
             'starter.json', 'starter.html', 'zhl-ui.css']
    paths = [(f, src / f) for f in files] + [('index.html', out / 'index.html')]
    paths += [(f, src / f) for f in sorted(assets)]
    with ZipFile(preview / (name + '.zip'), 'w') as archive:
        for relative, source in paths:
            info = ZipInfo(name + '/' + relative)
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            archive.writestr(info, source.read_bytes(), compress_type=ZIP_DEFLATED)
