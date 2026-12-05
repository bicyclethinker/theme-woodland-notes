"""Build an installable Halo theme ZIP from the working tree or a release snapshot."""
import argparse
import re
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo


def build(source, destination, tag):
    metadata = (source / "theme.yaml").read_text(encoding="utf-8")
    version = re.search(r"""^  version:\s*["']?(\d+\.\d+\.\d+)["']?\s*$""", metadata, re.M)[1]
    if tag is not None and tag != f"v{version}":
        raise ValueError(f"Tag {tag} does not match theme version {version}")
    required = ["theme.yaml", "settings.yaml", "README.md", "templates/index.html", "templates/post.html"]
    for name in required:
        if not (source / name).is_file():
            raise FileNotFoundError(name)
    files = [source / name for name in ("theme.yaml", "settings.yaml", "README.md", "navigation-annotations.yaml", "LICENSE")]
    files.extend((source / "templates").rglob("*"))
    destination.mkdir(parents=True, exist_ok=True)
    archive = destination / f"theme-woodland-notes-{version}.zip"
    with ZipFile(archive, "w") as bundle:
        for file in sorted(p for p in files if p.is_file()):
            entry = ZipInfo(file.relative_to(source).as_posix())
            entry.create_system = 3
            entry.external_attr = 0o100644 << 16
            bundle.writestr(entry, file.read_bytes(), compress_type=ZIP_DEFLATED, compresslevel=9)
    with ZipFile(archive) as bundle:
        if bundle.testzip() is not None:
            raise ValueError(f"Invalid ZIP: {archive}")
    print(archive)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", type=Path, default=Path(__file__).resolve().parents[1])
    parser.add_argument("--output", type=Path, default=Path("dist"))
    parser.add_argument("--tag")
    args = parser.parse_args()
    build(args.source, args.output, args.tag)
