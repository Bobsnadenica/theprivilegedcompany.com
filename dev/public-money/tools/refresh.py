"""Download and check the council scans and statistical PDF outside the repository."""
import hashlib
import json
from pathlib import Path
import subprocess
import sys

root=Path(__file__).resolve().parents[1]
cache=Path(sys.argv[1]).resolve()
if cache.is_relative_to(root.parents[1]):
    raise SystemExit('Изберете кеш извън хранилището.')
cache.mkdir(parents=True,exist_ok=True)
sources={s['id']:s for s in json.loads((root/'data/capital.json').read_text())['sources']}
for key,entry in json.loads((root/'tools/originals.json').read_text()).items():
    path=cache/entry['file']
    if not path.exists():
        tmp=path.with_suffix('.partial')
        subprocess.run(['curl','-fsSL','--retry','2','--max-time','240','-o',str(tmp),sources[key]['url']],check=True)
        if not tmp.read_bytes().startswith(b'%PDF'):
            raise ValueError(f'{key} не е PDF')
        tmp.replace(path)
    if entry['sha256']!=hashlib.sha256(path.read_bytes()).hexdigest():
        raise ValueError(f'Променен документ {key}. Проверете оригинала и извлечените редове.')
    print(key,'OK')
subprocess.run([sys.executable,str(root/'tools/capital.py')],check=True)
