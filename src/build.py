"""Builds index.html from src/app_template.html and data/*.json:  python src/build.py"""
import json, pathlib, sys, time

ROOT = pathlib.Path(__file__).resolve().parent.parent


def render(stamp):
    d = lambda n: json.loads((ROOT / "data" / (n + ".json")).read_text(encoding="utf8"))
    ls = d("lessons")
    seed = dict(build=stamp, terms=d("terms"), quiz=d("quiz"), modules=d("modules"), cats=d("cats"),
                lessons=ls.get("lessons", []), uq=ls.get("questions", []))
    t = (ROOT / "src" / "app_template.html").read_text(encoding="utf8")
    return t.replace("__SEED__", json.dumps(seed, ensure_ascii=False, separators=(",", ":")))


if __name__ == "__main__":
    (ROOT / "index.html").write_text(render(time.strftime("%Y-%m-%d")), encoding="utf8")
    print("built index.html")
