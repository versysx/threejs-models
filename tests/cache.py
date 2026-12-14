import json, hashlib, subprocess, sys, tempfile, os
from pathlib import Path
script = Path(__file__).resolve().parents[1] / "scripts/polyhaven.py"
with tempfile.TemporaryDirectory() as directory:
    folder = Path(directory) / "models/oak"
    folder.mkdir(parents=True)
    (folder / "a.gltf").write_bytes(b"sample")
    record = {"file": "models/oak/a.gltf"}
    (folder.parent / "credits.json").write_text(json.dumps({"oak":record}))
    record["files"] = {"a.gltf":hashlib.md5(b"sample").hexdigest()}
    (folder / "1k.manifest.json").write_text(json.dumps(record))
    def run(slug):
        return subprocess.run([sys.executable,str(script),"get",slug],cwd=directory,
            env={**os.environ,"POLYHAVEN_API":"http://127.0.0.1:1"},capture_output=True, text=True)
    assert "Cached" in run("oak").stdout
    assert "Invalid slug" in run("../oak").stderr
    (folder / "a.gltf").write_bytes(b"bad")
    assert run("oak").returncode != 0
print("Cache hit, invalid slug and damaged cache verified.")
