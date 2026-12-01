from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import json
import os
import shutil
import subprocess
import tempfile
import sys

root = Path(__file__).resolve().parents[1]
student_id = sys.argv[1] if len(sys.argv) > 1 else 'StudentID'
if not student_id or any(not (c.isascii() and (c.isalnum() or c in '_-')) for c in student_id):
    raise SystemExit('Invalid student ID')
output = root / 'submission' / f'{student_id}_Lab4.zip'
output.parent.mkdir(exist_ok=True)
excluded_dirs = {'node_modules', '.git', '.gradle', '.cxx', 'build', 'Pods', 'artifacts', 'submission', '__pycache__'}
excluded_files = {'local.properties', 'service-account-key.json', 'google-services.json', '.DS_Store'}
files = []
def collect(directory):
    for item in sorted(directory.iterdir()):
        if item.is_symlink():
            continue
        if item.is_dir():
            if item.name not in excluded_dirs:
                collect(item)
        elif item.name not in excluded_files and 'service-account' not in item.name and not item.name.startswith('.env') and item.suffix.lower() not in {'.mp4', '.zip', '.rar', '.log', '.hprof', '.pem', '.key', '.p12', '.jks'}:
            if item.suffix.lower() == '.json':
                try:
                    data = json.loads(item.read_text(encoding='utf-8-sig'))
                    if isinstance(data, dict) and (data.get('private_key') or data.get('type') == 'service_account' or ('project_info' in data and 'client' in data)):
                        continue
                except (ValueError, UnicodeError):
                    pass
            files.append(item)
collect(root)
with ZipFile(output, 'w', ZIP_DEFLATED) as archive:
    for item in files:
        archive.write(item, Path('Lab4') / item.relative_to(root))
print(f'Created {output} ({len(files)} source files). Firebase credentials excluded.')

# The PDF uses a .rar filename. Create a real RAR as well when WinRAR is installed.
rar_program = shutil.which('rar')
if not rar_program:
    for directory in (os.environ.get('ProgramFiles', ''), os.environ.get('ProgramFiles(x86)', '')):
        candidate = Path(directory) / 'WinRAR' / 'Rar.exe'
        if directory and candidate.is_file():
            rar_program = str(candidate)
            break
if rar_program:
    rar_output = output.with_suffix('.rar')
    with tempfile.NamedTemporaryFile(mode='w', encoding='utf-8', suffix='.txt', dir=output.parent, delete=False) as file_list:
        for item in files:
            file_list.write(str(Path(root.name) / item.relative_to(root)) + '\n')
        list_path = Path(file_list.name)
    try:
        if rar_output.exists():
            rar_output.unlink()
        subprocess.run([rar_program, 'a', '-ma5', '-m5', '-idq', str(rar_output), '@' + str(list_path)], cwd=root.parent, check=True)
        subprocess.run([rar_program, 't', '-idq', str(rar_output)], check=True)
        print(f'Created and verified {rar_output}')
    finally:
        list_path.unlink(missing_ok=True)
else:
    print('WinRAR CLI is not installed; ZIP created. Use WinRAR if the teacher requires RAR.')
