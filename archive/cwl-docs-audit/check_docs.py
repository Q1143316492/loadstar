#!/usr/bin/env python3
"""文档漂移机械检查：死链、缺失文件、结构问题、陈旧差、疑似路径。

只依赖标准库。P0 命中时退出码 1，干净时 0，用法错误时 2。

用法:
    python check_docs.py [路径 ...] [--root DIR] [--json] [--quiet]
"""

import argparse
import json
import os
import re
import subprocess
import sys
from pathlib import Path
from urllib.parse import unquote

FENCE_RE = re.compile(r"^\s{0,3}(`{3,}|~{3,})")
HEADING_RE = re.compile(r"^\s{0,3}(#{1,6})\s+(.*?)\s*#*\s*$")
LINK_RE = re.compile(r"(!?)\[([^\]]*)\]\(\s*(<[^>]*>|(?:[^()\s]|\([^()]*\))+)?(?:\s+\"[^\"]*\")?\s*\)")
REF_DEF_RE = re.compile(r"^\s{0,3}\[([^\]]+)\]:\s*(\S+)", re.M)
INLINE_CODE_RE = re.compile(r"(`+)(.+?)\1")
NPM_RUN_RE = re.compile(r"\b(?:npm|pnpm|yarn)\s+run\s+([A-Za-z0-9:_.-]+)")
MAKE_RE = re.compile(r"(?<![\w-])make\s+([A-Za-z0-9_.-]+)")
PATH_TOKEN_RE = re.compile(r"^[\w./\\-]+\.[A-Za-z0-9]{1,6}$")

DEFAULT_IGNORE_DIRS = {".git", "node_modules", "vendor", "dist", "build", "target", ".venv", "site-packages"}
SKIP_SCHEMES = ("http://", "https://", "mailto:", "tel:", "data:", "ftp://")


def strip_comments(text):
    """把 HTML 注释替换成等长空白（保留换行），行号不变。"""
    return re.sub(r"<!--.*?-->", lambda m: re.sub(r"[^\n]", " ", m.group(0)), text, flags=re.S)


def strip_fences(lines):
    """返回 [(lineno, text)]，跳过围栏代码块。围栏行本身与块内行都不返回。"""
    out = []
    fence = None
    for i, line in enumerate(lines, 1):
        m = FENCE_RE.match(line)
        if m:
            marker = m.group(1)
            if fence is None:
                fence = marker
            elif marker[0] == fence[0] and len(marker) >= len(fence):
                fence = None
            continue
        if fence is None:
            out.append((i, line))
    return out


def split_link_target(target):
    """去掉尖括号、fragment 与 query，返回 (路径, 是否有 fragment)。"""
    t = target.strip()
    if t.startswith("<") and t.endswith(">"):
        t = t[1:-1]
    has_fragment = "#" in t
    t = t.split("#", 1)[0].split("?", 1)[0]
    return unquote(t), has_fragment


def is_remote(target):
    return target.lower().startswith(SKIP_SCHEMES) or target.startswith("#")


def find_upward(start, name):
    cur = start.resolve()
    for parent in [cur, *cur.parents]:
        candidate = parent / name
        if candidate.exists():
            return candidate
    return None


def repo_root_of(path):
    try:
        r = subprocess.run(
            ["git", "-C", str(path), "rev-parse", "--show-toplevel"],
            capture_output=True, text=True, check=True,
        )
        return Path(r.stdout.strip())
    except (subprocess.CalledProcessError, FileNotFoundError, OSError):
        return None


_git_time_cache = {}


def last_commit_time(repo_root, file_path):
    key = (str(repo_root), str(file_path))
    if key in _git_time_cache:
        return _git_time_cache[key]
    try:
        rel = Path(file_path).resolve().relative_to(repo_root.resolve()).as_posix()
        r = subprocess.run(
            ["git", "-C", str(repo_root), "log", "-1", "--format=%ct", "--", rel],
            capture_output=True, text=True, check=True,
        )
        value = int(r.stdout.strip()) if r.stdout.strip() else None
    except (subprocess.CalledProcessError, ValueError, FileNotFoundError, OSError):
        value = None
    _git_time_cache[key] = value
    return value


def iter_markdown(root, ignore_dirs, ignore_globs):
    root = Path(root)
    if root.is_file():
        yield root
        return
    for dirpath, dirnames, filenames in os.walk(root):
        dirnames[:] = sorted(d for d in dirnames if d not in ignore_dirs and not d.startswith("."))
        for name in sorted(filenames):
            if not name.lower().endswith(".md"):
                continue
            p = Path(dirpath) / name
            if any(p.match(g) for g in ignore_globs):
                continue
            yield p


def resolve_target(path, rel, repo_root):
    """链接目标按文档目录解析；绝对路径按仓库根。"""
    target_path = path.parent / rel
    if rel.startswith("/"):
        target_path = (repo_root or path.parent) / rel.lstrip("/")
    return target_path


def exists_near(path, rel, repo_root):
    """P2 用的宽松解析：文档目录及其上级（到仓库根）任一存在即算存在。"""
    if (path.parent / rel).exists():
        return True
    if repo_root and (repo_root / rel).exists():
        return True
    cur = path.parent
    limit = repo_root or path.parent.parent.parent
    while True:
        if (cur / rel).exists():
            return True
        if cur.parent == cur or (repo_root and cur.resolve() == limit.resolve()):
            break
        cur = cur.parent
    return False


def check_file(path, repo_root, staleness_days, allow_missing):
    issues = []
    try:
        text = path.read_text(encoding="utf-8")
    except UnicodeDecodeError:
        issues.append(dict(file=str(path), line=1, level="P0", rule="encoding",
                           message="文件不是 UTF-8", target=""))
        return issues

    lines = strip_comments(text).splitlines()
    body = strip_fences(lines)

    headings = []          # (level, text, lineno)
    seen_refs = {}         # ref id -> line
    ref_targets = []       # (lineno, kind, target, ref id)
    targets = []           # (lineno, kind, target)

    for lineno, line in body:
        spans = [(m.start(), m.end()) for m in INLINE_CODE_RE.finditer(line)]

        def in_code(pos):
            return any(a <= pos < b for a, b in spans)

        h = HEADING_RE.match(line)
        if h:
            headings.append((len(h.group(1)), h.group(2).strip(), lineno))
            line = HEADING_RE.sub("", line)
            spans = [(m.start(), m.end()) for m in INLINE_CODE_RE.finditer(line)]
        for m in LINK_RE.finditer(line):
            if in_code(m.start()):
                continue
            kind = "image" if m.group(1) else "link"
            raw = m.group(3) or ""
            text_part = m.group(2).strip()
            if not raw or (not text_part and kind == "link"):
                issues.append(dict(file=str(path), line=lineno, level="P0", rule="empty-link",
                                   message="空链接（缺目标或缺文字）", target=raw))
                continue
            targets.append((lineno, kind, raw))
        for m in REF_DEF_RE.finditer(line):
            ref = m.group(1).strip().lower()
            if ref in seen_refs:
                issues.append(dict(file=str(path), line=lineno, level="P0", rule="dup-ref",
                                   message=f"重复的引用定义 [{ref}]（首次在 {seen_refs[ref]} 行）",
                                   target=ref))
            else:
                seen_refs[ref] = lineno
            ref_targets.append((lineno, "link", m.group(2), ref))

    # 标题跳级
    prev_level = 0
    for level, title, lineno in headings:
        if prev_level and level > prev_level + 1:
            issues.append(dict(file=str(path), line=lineno, level="P0", rule="heading-jump",
                               message=f"标题从 h{prev_level} 跳到 h{level}「{title}」", target=""))
        prev_level = level

    # 同父节下重复标题（同级别同文字）：父节不同不算重复
    seen_titles = {}
    stack = []  # [(level, text)]
    for level, title, lineno in headings:
        while stack and stack[-1][0] >= level:
            stack.pop()
        parent = stack[-1][1] if stack else ""
        key = (parent, level, title)
        if key in seen_titles:
            issues.append(dict(file=str(path), line=lineno, level="P0", rule="dup-heading",
                               message=f"「{parent or '根'}」下重复标题 h{level}「{title}」"
                                       f"（首次在 {seen_titles[key]} 行）",
                               target=""))
        else:
            seen_titles[key] = lineno
        stack.append((level, title))

    # 链接目标
    pkg_scripts = None
    pkg_path = find_upward(path.parent, "package.json")
    if pkg_path:
        try:
            pkg_scripts = set(json.loads(pkg_path.read_text(encoding="utf-8")).get("scripts", {}))
        except (ValueError, OSError):
            pkg_scripts = None
    make_targets = None
    makefile = find_upward(path.parent, "Makefile")
    if makefile:
        make_text = makefile.read_text(encoding="utf-8", errors="replace")
        make_targets = set(re.findall(r"^([A-Za-z0-9_.-]+)\s*:(?!=)", make_text, re.M))

    for lineno, kind, raw, _ref in ref_targets + [(l, k, r, None) for (l, k, r) in targets]:
        if is_remote(raw):
            continue
        rel, _ = split_link_target(raw)
        if not rel:
            continue
        if any(Path(rel).match(g) for g in allow_missing):
            continue
        target_path = resolve_target(path, rel, repo_root)
        if not target_path.exists():
            issues.append(dict(file=str(path), line=lineno, level="P0", rule="missing-target",
                               message=f"{'图片' if kind == 'image' else '链接'}目标不存在：{rel}",
                               target=rel))
            continue
        if repo_root and staleness_days >= 0:
            doc_t = last_commit_time(repo_root, path)
            tgt_t = last_commit_time(repo_root, target_path)
            if doc_t and tgt_t and tgt_t > doc_t + staleness_days * 86400:
                issues.append(dict(file=str(path), line=lineno, level="P1", rule="stale",
                                   message=f"链接目标比本文档新 {int((tgt_t - doc_t) / 86400)} 天，文档可能未跟进",
                                   target=rel))

    # 行内代码里的命令与疑似路径
    for lineno, line in body:
        for m in INLINE_CODE_RE.finditer(line):
            token = m.group(2).strip()
            npm = NPM_RUN_RE.search(token)
            if npm and pkg_scripts is not None and npm.group(1) not in pkg_scripts:
                issues.append(dict(file=str(path), line=lineno, level="P0", rule="npm-script",
                                   message=f"package.json 里没有 script：{npm.group(1)}", target=token))
            mk = MAKE_RE.search(token)
            if mk and make_targets is not None and mk.group(1) not in make_targets:
                issues.append(dict(file=str(path), line=lineno, level="P0", rule="make-target",
                                   message=f"Makefile 里没有目标：{mk.group(1)}", target=token))
            if PATH_TOKEN_RE.match(token) and "/" in token and not is_remote(token):
                rel, _ = split_link_target(token)
                if any(Path(rel).match(g) for g in allow_missing):
                    continue
                if not exists_near(path, rel, repo_root):
                    issues.append(dict(file=str(path), line=lineno, level="P2", rule="path-token",
                                       message=f"反引号里的路径不存在：{rel}", target=rel))
    return issues


def main(argv=None):
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
        sys.stderr.reconfigure(encoding="utf-8")
    ap = argparse.ArgumentParser(description="文档漂移机械检查")
    ap.add_argument("paths", nargs="*", default=["."], help="要检查的文件或目录")
    ap.add_argument("--root", help="文档根；相对路径按它解析")
    ap.add_argument("--json", action="store_true", help="输出 JSON")
    ap.add_argument("--quiet", action="store_true", help="只输出问题，不输出汇总")
    ap.add_argument("--ignore-dirs", default="", help="额外忽略的目录名，逗号分隔")
    ap.add_argument("--ignore-glob", default="", help="忽略的文件 glob，逗号分隔")
    ap.add_argument("--allow-missing", default="", help="允许缺失的目标 glob，逗号分隔")
    ap.add_argument("--staleness-days", type=int, default=30, help="陈旧差阈值；-1 关闭")
    ap.add_argument("--config", help="JSON 配置文件；命令行参数优先")
    args = ap.parse_args(argv)

    cfg = {}
    if args.config:
        try:
            cfg = json.loads(Path(args.config).read_text(encoding="utf-8"))
        except (OSError, ValueError) as exc:
            print(f"error: 读不了配置文件 {args.config}：{exc}", file=sys.stderr)
            return 2

    def setting(name, default):
        value = getattr(args, name)
        if value != ap.get_default(name):
            return value
        return cfg.get(name, default)

    roots = [Path(p) for p in (args.paths or cfg.get("paths") or ["."])]
    root_arg = setting("root", None)
    if root_arg:
        roots = [(Path(root_arg) / p).resolve() if not Path(p).is_absolute() else Path(p) for p in roots]
    extra_dirs = setting("ignore_dirs", "")
    ignore_dirs = DEFAULT_IGNORE_DIRS | (
        set(extra_dirs) if isinstance(extra_dirs, list) else {d for d in extra_dirs.split(",") if d})
    glob_arg = setting("ignore_glob", "")
    ignore_globs = glob_arg if isinstance(glob_arg, list) else [g for g in glob_arg.split(",") if g]
    miss_arg = setting("allow_missing", "")
    allow_missing = miss_arg if isinstance(miss_arg, list) else [g for g in miss_arg.split(",") if g]
    staleness_days = setting("staleness_days", 30)

    files = []
    for r in roots:
        if not r.exists():
            print(f"error: 路径不存在：{r}", file=sys.stderr)
            return 2
        files.extend(iter_markdown(r, ignore_dirs, ignore_globs))
    files = sorted(set(files))

    repo_roots = {}
    all_issues = []
    for f in files:
        key = f.parent
        if key not in repo_roots:
            repo_roots[key] = repo_root_of(f.parent)
        all_issues.extend(check_file(f, repo_roots[key], staleness_days, allow_missing))

    p0 = [i for i in all_issues if i["level"] == "P0"]
    p1 = [i for i in all_issues if i["level"] == "P1"]
    p2 = [i for i in all_issues if i["level"] == "P2"]

    if args.json:
        print(json.dumps(dict(files=len(files), p0=len(p0), p1=len(p1), p2=len(p2),
                              issues=all_issues), ensure_ascii=False, indent=2))
    else:
        for i in sorted(all_issues, key=lambda x: (x["file"], x["line"])):
            print(f"{i['file']}:{i['line']}: {i['level']} {i['rule']} {i['message']}")
        if not args.quiet:
            print(f"\n{len(files)} 个文件：P0 {len(p0)}，P1 {len(p1)}，P2 {len(p2)}",
                  file=sys.stderr)
    return 1 if p0 else 0


if __name__ == "__main__":
    sys.exit(main())
