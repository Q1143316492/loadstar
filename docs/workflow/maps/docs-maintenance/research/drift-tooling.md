# 文档漂移的机械检查：信号、工具与语言选型

> 每条结论标注「实测」（本机命令输出）或「推断」（工具文档/经验）。环境：Windows 11 + Git Bash，本仓 `D:\Workspace\lodestar`，2026-12-01。

## 结论先行

- 推荐**自写单文件 Python 3 脚本（仅标准库）**，放进每个仓库独立运行，不把 markdownlint / vale / lychee 作为前置依赖。
- 主检查：相对链接与图片存在性、npm script、Make 目标、少量 Markdown 结构 lint（P0，失败即非零退出）。
- 建议级：引用文件最后提交晚于文档的陈旧差（P1，只警告）；正文反引号里的仓库路径（P2，仅记录）。
- 不做：命令存在性、符号存在性——跨语言、高误报、收益低。
- 最大误报来源：正文中的示例路径/命令与占位符；其次是把格式化提交误判为陈旧。

## 1. 可机械检查的信号

下表除注明「实测」的行为外，「怎么查」「误报风险」「值不值得做」均为推断（据解析方式与真实文档形态）。

| 信号 | 怎么查 | 误报风险 | 值不值得做 |
| --- | --- | --- | --- |
| 相对链接/图片指向缺失文件 | 抽取 `[]()`、`![]()`、引用式定义；跳过 `http(s)`、`mailto`、`#`、`/` 开头（除非按仓库根解析）；去 `#fragment`、`?query`、解 `%20`，相对文档目录解析 | 低：代码围栏、占位符、待生成文件、Windows 大小写不敏感 | 值得，作为主检查 |
| 正文提到的仓库内路径 | 扫行内代码与正文中「含 `/` 且有扩展名/已知目录前缀」的 token | 高：示例路径、配置键、跨仓库引用、尚未创建的文件 | 仅作 info，配白名单 |
| npm script 不存在 | 向上找最近的 `package.json`，比对 `npm/pnpm/yarn run X` 的 `scripts` 键 | 低；多包仓库需就近匹配 | 值得（有 manifest 才跑） |
| Make 目标不存在 | 解析 `Makefile` 的 `^target:`，排除 `.PHONY`、变量、include | 中：模式规则、`make -C`、包含的片段 | 值得（有 Makefile 才跑） |
| 任意命令不存在 | `which`/`where` | 很高：文档常写「先安装 xxx」 | 不做 |
| 文档与引用代码的陈旧差 | 对每个本地链接目标执行 `git log -1 --format=%ct -- <file>`，与文档自身比较 | 高：格式化提交、批量重命名、稳定 API | 做，但只出建议、不挡门 |
| 符号/文件名不存在 | 文件名是路径检查的子集；符号需 ctags/LSP 或按语言 grep | 文件名高；符号跨语言、成本高 | v1 不做 |
| 结构 lint | 标题跳级、重复标题、空链接、重复引用定义、同文件锚点 | 低（个别属风格偏好） | 值得，规则现成 |

实测（`npx markdownlint-cli2@0.24.2`）：能报 MD001 标题跳级、MD024 重复标题、MD042 空链接、MD051 同文件锚点失效；**不报**指向缺失本地文件/图片的链接。
实测（`npx markdown-link-check`）：能报相对链接缺失、图片缺失、同文件锚点失效，并跳过围栏代码块内的链接；远程 URL 依赖网络、无缓存。

## 2. 工具比较

| 工具 | 安装成本 | 跨平台 | 覆盖上面哪些信号 |
| --- | --- | --- | --- |
| markdownlint-cli2 | Node；`npx` 零安装但首次需联网，或加入 devDependency（实测可拉取运行） | 好（需 Node） | 仅结构 lint + 同文件锚点；不查文件存在、manifest、陈旧 |
| vale | Go 单二进制；scoop/brew/直接下载；每仓需 `.vale.ini` 与词表 | 好 | 只查散文术语/风格，不查链接与路径（推断） |
| lychee | Rust 单二进制；scoop/brew/`cargo install`/release 下载 | 好 | 本地+远程链接、锚点、排除规则与 `--offline`；不查 script/Make/陈旧（推断） |
| markdown-link-check | Node；`npx` 可用；逐文件调用 | 好 | 链接与同文件锚点（实测）；无缓存、远程易抖、配置弱 |
| 自写 Python 脚本 | 只需 Python 3，无第三方包 | 好（唯一硬前提是 Python） | 以上全部可控，含 npm/Make/git；维护成本归自己 |

取舍：lychee 是「只查链接」里最强的，但为一条检查引入一个二进制、还要维护 `.lychee.toml`，不适合铺到多个工具链不一的仓库；markdownlint 值得在其他仓库按需单独加，但不覆盖路径类漂移。

## 3. 本机运行时（实测）

- `node v24.21.0`、`npm 11.6.0`，可直接运行；`npx` 首次会联网下载。
- `python 3.12.0`（`C:\Users\chenweilin\AppData\Local\Programs\Python\Python312\python.exe`），`py -3` 同样可用；`python -I` 加载标准库正常。注意 PATH 里还有 WindowsApps 的 `python.exe` 别名，若解释器未装会弹商店。
- `pwsh` **未安装**；Windows PowerShell 5.1 在，但只在 Windows 可用。
- `bash 5.2.26`（Git Bash/MSYS）、`git 2.45.1`；另有 cargo、go。
- 推断：macOS/Linux 上 `python3` 近乎默认（macOS 随命令行工具安装），Node 通常需另装；Windows 开发机常见 Python 或 Node，但不能假定。因此「任意仓库」只能押最可能预装的那个，并把探测写进审计流程。

## 4. 推荐方案

**语言**：Python 3（≥3.8），单文件，只用 `pathlib`、`re`、`json`、`subprocess`、`argparse`、`os`。Windows 调 `py -3`，Linux/macOS 调 `python3`；可选各三行的 `.cmd`/`.sh` 启动器。Node 在本机同样可用、能力相当，但无法假定任意仓库和 CI 装了 Node；Python3 在 Unix 侧更常见（推断），本机也已装（实测）。硬前提是目标机器有 Python——审计技能应先探测，缺失则退回人工清单。

**检查清单（按严重级）**

- P0（失败，退出码 1）：相对链接/图片缺失；空链接；同父级重复标题；标题跳级；重复引用定义。
- P0（存在清单才跑）：`npm|pnpm|yarn run <script>` 的 script 不存在；`make <target>` 目标不存在。
- P1（警告）：本地链接目标最后提交晚于文档且超过阈值（默认 30 天）；只列候选，不改。
- P2（信息）：反引号内疑似仓库路径不存在（依赖白名单压误报）。
- 跳过：跨文件锚点（解析成本高、收益低）、符号存在性、任意命令存在性。
- 降级：无 git 跳过 P1；无 `package.json`/`Makefile` 跳过对应项。

**可配置项**：`doc_roots`（支持多个文档根）；根相对链接的解析方式（默认相对文档目录，可开关按仓库根）；`ignore_dirs`（默认 `.git node_modules vendor dist build target .venv`）；`ignore_paths` glob、`ignore_urls` 正则、`allowed_missing`（计划中文件）；`staleness_days`；`tracked_only`（只认 git 跟踪文件）；各级严重度覆盖；`--json`（供 agent 读）、`--root`、`--quiet`。

**预计行数**：约 320–420 行（推断）——围栏感知的 Markdown 抽取（含行内代码、引用定义）约 120 行，检查约 150 行，配置与报告约 80 行。不引 Markdown 解析库会漏掉嵌套括号/尖括号目标等边角；按「漏报可接受、误报要少」取舍。

**误报治理**：最大来源是正文里的示例路径/命令与占位符（`docs/foo.md`、`{{path}}`、待创建文件），因此路径类只到 P2 且必须白名单；陈旧差把格式化/批量改动提交当漂移，故只警告不失败；Windows 大小写不敏感会放过 Linux 上会断的链接，可作为可选项做大小写敏感校验。
