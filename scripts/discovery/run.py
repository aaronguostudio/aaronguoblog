"""Exercise the built portfolio, retain comparable private evidence and surface regressions."""
import argparse
from contextlib import contextmanager, nullcontext
from datetime import datetime, timezone
import hashlib
import json
import os
from pathlib import Path
import shutil
import socket
import subprocess
import sys
import tempfile
import time
from urllib.parse import urlsplit
from urllib.request import urlopen
from uuid import uuid4

from feedback import next_actions, signal_lines
from bing import load_export
from audit import PRODUCTION

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
COMPLETE = {"pass", "findings"}


def git(*args):
    run = subprocess.run(["git", *args], cwd=ROOT, capture_output=True, text=True, check=False)
    return run.stdout.strip() if run.returncode == 0 else ""


def current_revision():
    head = git("rev-parse", "--short=12", "HEAD")
    return head + ("+working-tree" if git("status", "--porcelain") else "") if head else "unknown"


def private_dir(path):
    target = Path(path).expanduser().resolve()
    if target == ROOT or ROOT in target.parents:
        raise ValueError("Choose a private history directory outside the website checkout.")
    target.mkdir(mode=0o700, parents=True, exist_ok=True)
    return target


def local_origin(value):
    parsed = urlsplit(value)
    if (parsed.scheme != "http" or parsed.hostname not in {"127.0.0.1", "::1", "localhost"}
            or parsed.username or parsed.password or parsed.path not in {"", "/"} or parsed.query or parsed.fragment):
        raise ValueError("Use an HTTP loopback origin, for example http://127.0.0.1:8801")
    return value.rstrip("/")


@contextmanager
def built_site():
    entry = ROOT / ".output/server/index.mjs"
    if not entry.is_file():
        raise ValueError("Build the website with pnpm run build or supply --base-url.")
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        port = sock.getsockname()[1]
    url = f"http://127.0.0.1:{port}"
    modules = ROOT / "node_modules"
    env = {**os.environ, "NITRO_HOST": "127.0.0.1", "NITRO_PORT": str(port), "NODE_ENV": "production",
           "NODE_PATH": os.pathsep.join(map(str, [modules / ".pnpm/node_modules", modules]))}
    with tempfile.TemporaryFile() as log:
        server = subprocess.Popen(["node", str(entry)], cwd=ROOT, env=env, stdout=log, stderr=log)
        try:
            until = time.monotonic() + 35
            while time.monotonic() < until and server.poll() is None:
                try:
                    with urlopen(url + "/content-index/en.json", timeout=2) as response:
                        if json.load(response).get("language") == "en":
                            break
                except (OSError, ValueError):
                    pass
                time.sleep(0.2)
            else:
                raise RuntimeError("The built site did not serve its English content catalog on loopback.")
            yield url
        finally:
            server.terminate()
            try:
                server.wait(timeout=5)
            except subprocess.TimeoutExpired:
                server.kill()
                server.wait()


def evaluate(command, base):
    try:
        result = subprocess.run(command + ["--base-url", base], cwd=ROOT, capture_output=True,
                                text=True, timeout=300)
        data = json.loads(result.stdout)
        valid = (data.get("version") == 1 and isinstance(data.get("metrics"), dict)
                 and isinstance(data.get("issues"), list)
                 and all(isinstance(v, dict) and all(isinstance(v.get(k), str) for k in ("id", "path", "detail", "action"))
                         for v in data["issues"]))
        if not valid:
            raise ValueError("Checker output did not match the report contract.")
        if result.returncode in (0, 1) and bool(data["issues"]) != bool(result.returncode):
            raise ValueError("Checker exit status disagrees with its findings.")
        state = {0: "pass", 1: "findings"}.get(result.returncode, "incomplete")
        return {**data, "state": state}
    except (OSError, ValueError, subprocess.TimeoutExpired) as exc:
        return {"state": "incomplete", "metrics": {}, "issues": [{"id": "checker-error", "path": "/",
                "detail": str(exc), "action": "Run the named checker directly against the local preview."}]}


def completed(stage):
    return stage["state"] in COMPLETE and stage.get("coverageComplete", True)


def previous_complete(history, suite):
    return max((r for r in history if r["suite"] == suite and r["stages"] and
                all(completed(s) for s in r["stages"].values())),
               key=lambda r: r["id"], default=None)


def compare(previous, current):
    change = {"added": [], "resolved": [], "ongoing": [], "uncompared": []}
    for name, new in current.items():
        old = previous.get(name)
        if not old or not completed(new) or not completed(old):
            change["uncompared"].append(name)
            continue
        before = {(i["id"], i["path"]): i for i in old["issues"]}
        after = {(i["id"], i["path"]): i for i in new["issues"]}
        for bucket, keys, values in (("added", after.keys() - before.keys(), after),
                                     ("resolved", before.keys() - after.keys(), before),
                                     ("ongoing", before.keys() & after.keys(), after)):
            change[bucket].extend({"stage": name, **values[k]} for k in sorted(keys))
    return change


def history_at(folder):
    records = []
    for path in sorted(folder.glob("*/result.json")):
        if path.parent.name.startswith("."):
            continue
        data = json.loads(path.read_text())
        if data.get("version") == 1:
            records.append(data)
    return records


def report_text(run):
    stages = run["stages"]
    target = run.get("target", "local")
    lines = ["# 搜索与引用检查", "", f"受测站点 {target}  ", f"检查时间 {run['startedAt']}  ", f"受测版本 `{run['siteRevision']}`  ",
             f"检查程序 `{run['testerRevision']}`  ", f"可比较的上一轮 `{run['previous'] or '首次建立基线'}`", ""]
    for name, result in stages.items():
        lines += [f"## {name} · {result['state']}", ""]
        lines += [f"- {key} · {value}" for key, value in result["metrics"].items()]
        for i in result["issues"]:
            lines += [f"- `{i['path']}` **{i['id']}** · {i['detail']} {i['action']}"]
        for c in result.get("cases", []):
            if "query" in c:
                rank = c.get("rank")
                place = f"第 {rank} 位" if rank else "未命中"
                lines += [f"- {c['query']} → `{c.get('expectedPath', '')}` · {place}"]
        lines.append("")
    if run["previous"]:
        lines += ["## 与上一轮比较", ""]
        for key, title in (("added", "新增"), ("resolved", "已修复"), ("ongoing", "仍存在")):
            items = run["change"][key]
            lines += [f"- {title} {len(items)} 项"] + [f"  - `{i['path']}` · {i['id']}" for i in items]
        if run["change"]["uncompared"]:
            lines += ["- 证据不足，暂缓比较 " + ", ".join(run["change"]["uncompared"])]
    lines += ["", "## 下一轮", ""]
    if run["actions"]:
        for a in run["actions"]:
            lines += [f"- `{a['path']}` · {a['evidence']} {a['action']}"]
    else:
        lines += ["本轮检查全部通过且没有新的候选页面。下次内容变更时继续复测。"]
    lines += ["", "## 已上线网站的观察窗口", "", *signal_lines(run.get("signals"))]
    bing = run["bingCitations"]
    if bing["state"] == "imported":
        lines += [f"Bing AI Performance · {bing['start']} – {bing['end']} · {len(bing['pages'])} 个导出页面。"]
        lines += [f"- `{row['path']}` · {row['citations']} 次引用" for row in bing["pages"][:5]]
    else:
        lines += ["Bing AI Performance · 尚无引用次数数据。"]
    return "\n".join(lines) + "\n"


def capture(folder, name, snapshot):
    target = folder / name
    target.mkdir(mode=0o700, exist_ok=True)
    filename = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%S.%fZ") + "-" + uuid4().hex[:6] + ".json"
    with tempfile.NamedTemporaryFile(mode="w", dir=target, prefix=".pending-", delete=False) as output:
        json.dump(snapshot, output, ensure_ascii=False, indent=2)
    os.replace(output.name, target / filename)
    print(target / filename)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    target = parser.add_mutually_exclusive_group()
    target.add_argument("--base-url", help="Existing HTTP loopback preview. Default starts .output locally.")
    target.add_argument("--production", action="store_true", help="Read the official public site over HTTPS.")
    parser.add_argument("--preserve-urls", type=Path, help="Private map of old URLs to expected canonical destinations.")
    parser.add_argument("--revision", help="Known revision of the served preview, if independently established.")
    parser.add_argument("--just-built", action="store_true", help="Called immediately after building this checkout.")
    parser.add_argument("--history", default=os.getenv("DISCOVERY_HISTORY") or git("config", "--get", "portfolio.discoveryHistory")
                        or str(Path(os.getenv("XDG_STATE_HOME", Path.home() / ".local/state")) / "aaron-portfolio/discovery"))
    parser.add_argument("--allow-missing-browser", action="store_true", help="Record an unavailable native browser without blocking the normal build gate.")
    parser.add_argument("--collect-outcomes", action="store_true", help="Refresh the separate private, read-only online observations.")
    parser.add_argument("--bing-csv", type=Path, help="Import a private Bing AI Performance Pages CSV for the selected dates.")
    parser.add_argument("--start", help="Inclusive start date of the Bing export.")
    parser.add_argument("--end", help="Inclusive end date of the Bing export.")
    args = parser.parse_args()
    if args.just_built and (args.base_url or args.production):
        parser.error("--just-built is only for the build started by this checkout.")
    folder = private_dir(args.history)
    if args.bing_csv:
        if args.collect_outcomes:
            parser.error("Use a separate command for an offline export and an online refresh.")
        capture(folder, "bing", load_export(args.bing_csv, args.start, args.end))
        return 0
    if args.collect_outcomes:
        credential_file = os.getenv("DISCOVERY_ENV_FILE") or git("config", "--get", "portfolio.discoveryEnvFile")
        command = ["node", str(HERE / "outcomes.mjs")] + ([credential_file] if credential_file else [])
        result = subprocess.run(command, cwd=ROOT, capture_output=True, text=True, timeout=200)
        if result.returncode:
            raise RuntimeError("Online signals could not be read; check the configured credential file and network.")
        snapshot = json.loads(result.stdout)
        if not any(w["referrals"]["state"] == "observed" for w in snapshot["windows"]):
            raise ValueError("No observed referral window. Check Rybbit credentials and access. Previous observations were retained.")
        capture(folder, "signals", snapshot)
        return 0
    sources = ["audit.py", "browser.mjs", "questions.json"]
    target = PRODUCTION if args.production else "local"
    digest = hashlib.sha256(b"report-v1" + target.encode() + b"".join((HERE / f).read_bytes() for f in sources))
    if args.preserve_urls:
        digest.update(args.preserve_urls.read_bytes())
    suite = digest.hexdigest()[:16]
    started = datetime.now(timezone.utc)
    run_id = started.strftime("%Y%m%dT%H%M%S.%fZ") + "-" + uuid4().hex[:6]
    previous = previous_complete(history_at(folder), suite)
    tester = current_revision()
    if args.production:
        site = nullcontext(PRODUCTION)
    elif args.base_url:
        site = nullcontext(local_origin(args.base_url))
    else:
        site = built_site()
    with site as base:
        http = [sys.executable, str(HERE / "audit.py")]
        if args.preserve_urls:
            http += ["--preserve-urls", str(args.preserve_urls.resolve())]
        stages = {"http": evaluate(http, base),
                  "browser": evaluate(["node", str(HERE / "browser.mjs")], base)}
    run = {"version": 1, "id": run_id, "startedAt": started.isoformat(), "suite": suite, "target": target,
           "testerRevision": tester, "siteRevision": args.revision or (tester if args.just_built else "unspecified"),
           "previous": previous["id"] if previous else None, "stages": stages,
           "change": compare(previous["stages"] if previous else {}, stages)}
    snapshots = sorted((folder / "signals").glob("*.json"))
    run["signals"] = json.loads(snapshots[-1].read_text()) if snapshots else None
    imports = sorted((folder / "bing").glob("*.json"))
    if imports:
        # A newly imported older export must not replace the most recent observation window.
        latest = max((json.loads(p.read_text()) for p in imports), key=lambda obs: (obs["end"], obs["start"]))
        run["bingCitations"] = latest
    else:
        run["bingCitations"] = {"state": "unmeasured"}
    run["actions"] = next_actions(stages, run["signals"])
    work = Path(tempfile.mkdtemp(dir=folder, prefix=".pending-"))
    try:
        (work / "result.json").write_text(json.dumps(run, ensure_ascii=False, indent=2) + "\n")
        (work / "review.md").write_text(report_text(run))
        work.rename(folder / run_id)
    finally:
        if work.exists():
            shutil.rmtree(work)
    for name, stage in stages.items():
        print(f"{name}: {stage['state']} · {len(stage['issues'])} findings · {json.dumps(stage['metrics'], ensure_ascii=False)}")
    print(folder / run_id / "review.md")
    if run["previous"]:
        print("Changes:", ", ".join(f"{k} {len(v)}" for k, v in run["change"].items()))
    if any(s["state"] == "incomplete" and not (n == "browser" and args.allow_missing_browser and s["issues"] and all(i["id"] in {"browser-unavailable", "webmcp-unavailable"} for i in s["issues"]))
           for n, s in stages.items()):
        return 2
    return int(any(s["state"] == "findings" for s in stages.values()))


if __name__ == "__main__":
    try:
        sys.exit(main())
    except (OSError, ValueError, RuntimeError) as e:
        print(f"Discovery check could not run: {e}", file=sys.stderr)
        sys.exit(2)
