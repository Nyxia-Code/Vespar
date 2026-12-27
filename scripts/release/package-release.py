"""Create deterministic, audited archives from dedicated Rolldown outputs."""
import hashlib
import json
from pathlib import Path
import subprocess
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
import tempfile

root = Path(__file__).resolve().parents[2]
paths = json.loads(subprocess.check_output(
    ['node', '-p', "JSON.stringify(require('./scripts/paths.cjs'))"], cwd=root))
version = json.loads((root / 'package.json').read_text())['version']
out = Path(paths['releases'])
out.mkdir(parents=True, exist_ok=True)
digests = []
for kind, label in [('github', 'GitHub'), ('store', 'ChromeStore')]:
    folder = Path(paths[kind])
    flags = ['--store'] if kind == 'store' else []
    def audit(directory):
        subprocess.run(['node', 'tests/audits/audit-package.cjs', str(directory), *flags], cwd=root, check=True)
    audit(folder)
    target = out / f'Vespar-{version}-{label}.zip'
    with tempfile.TemporaryDirectory(dir=out) as scratch:
        candidate = Path(scratch) / target.name
        with ZipFile(candidate, 'w') as archive:
            for item in sorted(folder.rglob('*')):
                if item.is_symlink():
                    raise ValueError(item)
                if item.is_file():
                    info = ZipInfo(item.relative_to(folder).as_posix(), date_time=(1980,1,1,0,0,0))
                    info.create_system = 3
                    info.external_attr = 0o100644 << 16
                    archive.writestr(info, item.read_bytes(), compress_type=ZIP_DEFLATED, compresslevel=9)
        extracted = Path(scratch) / 'check'
        with ZipFile(candidate) as archive:
            if archive.testzip() is not None:
                raise ValueError('Archive integrity failure')
            archive.extractall(extracted)
        audit(extracted)
        for item in extracted.rglob('*'):
            if item.is_file() and item.read_bytes() != (folder / item.relative_to(extracted)).read_bytes():
                raise ValueError(item)
        candidate.replace(target)
    digests.append(hashlib.sha256(target.read_bytes()).hexdigest()+'  '+target.name)
(out / f'Vespar-{version}-SHA256SUMS.txt').write_text(chr(10).join(digests)+chr(10),encoding='ascii',newline=chr(10))
print(*digests, sep=chr(10))
