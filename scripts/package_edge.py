"""Package only runtime files and required notices for Microsoft Edge Add-ons."""
from pathlib import Path
import json
import zipfile

root = Path(__file__).resolve().parents[1]
manifest = json.loads((root / "manifest.json").read_text(encoding="utf-8"))
version = manifest["version"]
files = [root / p for p in ("manifest.json", "popup.html", "LICENSE", "PRIVACY.md", "PRIVACY.en.md", "TERMS.md")]
for folder in ("src", "icons", "_locales"):
    files.extend(p for p in (root / folder).rglob("*") if p.is_file() and p.suffix in {".js", ".css", ".png", ".json"})
out = root / "dist" / f"Qbank-Collector-{version}.zip"
out.parent.mkdir(exist_ok=True)
with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as z:
    for p in sorted(files):
        z.write(p, p.relative_to(root).as_posix())
with zipfile.ZipFile(out) as z:
    assert z.testzip() is None
    assert "manifest.json" in z.namelist()
    assert all(not n.startswith(("docs/", "tests/", ".github/")) for n in z.namelist())
print(out)
