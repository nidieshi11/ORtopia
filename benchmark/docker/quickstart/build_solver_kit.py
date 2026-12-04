"""Rebuild solver-kit-v1.tar.gz from the public quickstart and its P0012 example."""
import gzip
import io
from pathlib import Path
import tarfile


def build_kit(quickstart):
    docker = quickstart.parent
    files = {
        "compose.yaml": quickstart / "compose.yaml",
        "model.py": quickstart / "model.py",
        "run_solver.py": quickstart / "run_solver.py",
        "problem-zh.txt": quickstart / "p0012/problem-zh.txt",
        "problem-en.txt": quickstart / "p0012/problem-en.txt",
        "instance.json": docker / "data/instance.json",
        "sample/evaluate.py": docker / "evaluate.py",
        "sample/data/instance.json": docker / "data/instance.json",
        "sample/data/reference.json": docker / "data/reference.json",
    }
    output = io.BytesIO()
    with gzip.GzipFile(filename="", mode="wb", fileobj=output, mtime=0, compresslevel=9) as gz:
        with tarfile.open(fileobj=gz, mode="w", format=tarfile.USTAR_FORMAT) as tar:
            for name, source in sorted(files.items()):
                data = source.read_bytes()
                entry = tarfile.TarInfo(name)
                entry.size = len(data)
                entry.mode = 0o644
                tar.addfile(entry, io.BytesIO(data))
    return output.getvalue()


if __name__ == "__main__":
    quickstart = Path(__file__).resolve().parent
    destination = quickstart / "solver-kit-v1.tar.gz"
    destination.write_bytes(build_kit(quickstart))
    print(destination)
