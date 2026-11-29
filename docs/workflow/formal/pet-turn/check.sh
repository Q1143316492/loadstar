#!/usr/bin/env bash
# 一条命令跑完这套验证。
#
#   docs/workflow/formal/pet-turn/check.sh
#
# 退出码：0 = 模型自检通过、且真实代码符合性质
#         1 = 真实代码破坏了性质（看 repro 的输出）
#         2 = 模型自检失败或工具缺失（先修环境，不要当作产品结论）
set -uo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT="$(cd "$HERE/../../../.." && pwd)"
JAR="$ROOT/agent/server/wo-agent/.vendor/tla/tla2tools.jar"
PY="$ROOT/agent/server/wo-agent/.venv/Scripts/python.exe"
[ -x "$PY" ] || PY="$ROOT/agent/server/wo-agent/.venv/bin/python"

if [ ! -f "$JAR" ]; then
  cat >&2 <<'EOF'
缺 tla2tools.jar。它不进版本库（wo-agent 的 .gitignore 忽略 .vendor/）。
从 https://github.com/tlaplus/tlaplus/releases 下一个放到：
    agent/server/wo-agent/.vendor/tla/tla2tools.jar
本仓库验证时用的是 v1.7.4 的 jar（TLC2 Version 2.19 of 08 August 2024）。
EOF
  exit 2
fi
if ! command -v java >/dev/null 2>&1; then
  echo "缺 java（需要 Java 11+，本仓库验证时用 Temurin 21）。" >&2
  exit 2
fi

# git-bash 的 /d/... 路径 Java 不认，转成 Windows 路径再交给 TLC。
winpath() {
  if command -v cygpath >/dev/null 2>&1; then cygpath -w "$1"; else printf '%s' "$1"; fi
}

run_tlc() {
  java -cp "$(winpath "$JAR")" tlc2.TLC -workers 1 -cleanup -config "$(winpath "$1")" "$(winpath "$HERE/PetTurn.tla")" 2>&1
}

echo "=== 模型自检：坏变体必须报错，好变体必须通过 ==="
bad="$(run_tlc "$HERE/PetTurn.cfg")"
if ! grep -q "Invariant LimitWasSelfInflicted is violated" <<<"$bad"; then
  echo "模型自检失败：ResetPerTurn=FALSE 这一支没有报出 LimitWasSelfInflicted。" >&2
  echo "$bad" | tail -20 >&2
  exit 2
fi
echo "  坏变体（计数器随实例存活）→ 报出反例，符合预期"

good="$(run_tlc "$HERE/PetTurn-fixed.cfg")"
if ! grep -q "No error has been found" <<<"$good"; then
  echo "模型自检失败：ResetPerTurn=TRUE 这一支没有通过。" >&2
  echo "$good" | tail -20 >&2
  exit 2
fi
echo "  好变体（每轮清零）→ 通过，符合预期"

echo
echo "=== 真实代码：大脑是不是每轮清零工具计数 ==="
if [ ! -x "$PY" ]; then
  echo "缺 wo-agent 的 python（agent/server/wo-agent/.venv/Scripts/python.exe）。" >&2
  exit 2
fi
PYTHONUTF8=1 "$PY" "$HERE/repro_counter.py"
status=$?

echo
if [ "$status" -eq 0 ]; then
  echo "结论：性质成立。模型与代码一致（都对应 ResetPerTurn=TRUE 那一支）。"
else
  echo "结论：性质被破坏。模型里 ResetPerTurn=FALSE 的反例在真实代码上成立——"
  echo "      工具计数没有每轮清零，之前的轮次会吃掉后面的预算。"
fi
exit "$status"
