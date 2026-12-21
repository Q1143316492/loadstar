#!/usr/bin/env python3
"""check_docs.py 的夹具测试：坏样例必须报红，干净样例必须通过。"""

import json
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
CHECKER = HERE.parent / "check_docs.py"
BAD = HERE / ".fixtures" / "bad"
CLEAN = HERE / ".fixtures" / "clean"


def run(*args):
    r = subprocess.run([sys.executable, str(CHECKER), "--json", *args],
                       capture_output=True, text=True,
                       encoding="utf-8", errors="replace")
    try:
        data = json.loads(r.stdout)
    except ValueError:
        print("无法解析 JSON 输出：", r.stdout[:500], r.stderr[:500])
        raise SystemExit(1)
    return r.returncode, data


def rules(data):
    return {i["rule"] for i in data["issues"]}


failures = []


def expect(cond, message):
    print(("PASS  " if cond else "FAIL  ") + message)
    if not cond:
        failures.append(message)


code, bad = run(str(BAD))
expect(code == 1, "坏样例退出码为 1")
for rule in ["missing-target", "empty-link", "heading-jump", "dup-heading", "dup-ref",
             "npm-script", "make-target", "path-token"]:
    expect(rule in rules(bad), f"坏样例报出 {rule}")
expect(not any("fenced" in (i.get("target") or "") for i in bad["issues"]),
       "围栏代码块内的链接与命令不报")
expect("npm-script" not in {i["rule"] for i in bad["issues"] if "fenced" in (i.get("target") or "")},
       "围栏内的 npm script 不报")

code, clean = run(str(CLEAN))
expect(code == 0, "干净样例退出码为 0")
expect(not [i for i in clean["issues"] if i["level"] == "P0"],
       "干净样例没有 P0")

code, allowed = run(str(BAD), "--allow-missing", "src/missing-dir/file.md")
expect("path-token" not in rules(allowed), "白名单命中的 P2 不报")

code, no_stale = run(str(CLEAN), "--staleness-days", "-1")
expect(code == 0, "关闭陈旧差检查时干净样例仍通过")

# 不同父节下同名子标题不算重复
import tempfile
with tempfile.TemporaryDirectory() as td:
    (Path(td) / "dup.md").write_text(
        "# a\n\n## 节一\n\n### 例子\n\n## 节二\n\n### 例子\n", encoding="utf-8")
    code, dup = run(td)
    expect("dup-heading" not in rules(dup), "不同父节下的同名标题不报重复")

# 无 git 目录：陈旧差检查跳过，不崩
with tempfile.TemporaryDirectory() as td:
    (Path(td) / "other.md").write_text("# other\n", encoding="utf-8")
    (Path(td) / "doc.md").write_text("# doc\n\n[x](other.md)\n", encoding="utf-8")
    code, nogit = run(td)
    expect(code == 0, "无 git 目录退出码为 0")
    expect("stale" not in rules(nogit), "无 git 目录跳过陈旧差")

# 配置文件：键名与命令行参数一致，命令行优先
with tempfile.TemporaryDirectory() as td:
    cfg = Path(td) / "check.json"
    cfg.write_text(json.dumps({"allow_missing": ["src/missing-dir/file.md"]}), encoding="utf-8")
    code, from_cfg = run(str(BAD), "--config", str(cfg))
    expect("path-token" not in rules(from_cfg), "配置文件里的白名单生效")

print()
if failures:
    print(f"{len(failures)} 项失败")
    sys.exit(1)
print("全部通过")
