# 代码考古（git + 仓库内）

## 这一来源包含什么

- 提交历史（信息、日期、作者、diff）
- PR 正文、评审评论与讨论线程（经 `gh`）
- 行内代码注释、TODO、FIXME、废弃说明
- ADR（架构决策记录），如果仓库保留的话
- 测试。名字与断言常编码促成改动的边界情况
- 同一批提交里一起改的相关文件（共同变更信号）
- 仓库里的 CHANGELOG 条目、发布说明
- 提交信息与 PR 正文里提到的 issue/工单编号

最可信、直接绑定到代码、也最完整的来源。经过仓库的一切都应该在这里。

## 怎么查

扩充种子提交列表：

```bash
# Full history of the file through renames
git log --follow --oneline -- <file>

# Pickaxe: commits that added or removed this exact text
git log -S '<exact_string_from_code>' -- <file>

# Or for patterns:
git log -G '<regex>' -- <file>

# Who wrote each line and when
git blame -L <start>,<end> <file>

# The full diff of a specific commit
git show <hash>

# Commits between two points affecting this file
git log <old>..<new> -p -- <file>
```

对每个有实质内容的提交，拉取 PR 上下文：

```bash
# Find the PR number from the merge commit or branch
git log -1 --format=%B <hash>

# Full PR context: body, review comments, linked issues
gh pr view <number> --json title,body,author,createdAt,mergedAt,labels,closingIssuesReferences,comments,reviews,files

# The --json reviews and comments fields are where the real signal is
```

找仓库外的旁证文档：

```bash
# ADRs often live in docs/adr/ or similar
rg -l -i 'architecture.decision' --glob '*.md'

# TODOs and FIXMEs near the target
rg -n -C2 '(TODO|FIXME|HACK|XXX|NOTE)' <target_file>

# Related tests. Names often encode the "why"
rg -l '<symbol>' --glob '*test*'
```

## 这里的好证据长什么样

- PR 正文解释了要解决的问题而不只是改动（「这修复了导致 X 的翻页 bug」）
- 一场讨论过备选方案的长评审线程
- 目标行附近解释非显然约束的行内注释
- 名字像 `test_handles_edge_case_when_X` 的测试，揭示了促成这段代码的边界情况
- 引用了工单或事故编号的提交信息
- 总结了用户可见理由的 CHANGELOG 条目

## 常见坑

- **squash 合并的平地。** 仓库如果 squash PR，分支历史里的单个提交就丢了。退回 PR 正文与评论。
- **误导性的提交信息。** 「小重构」有时藏着有意的行为改动。看 diff，不看信息。
- **照搬的模式。** 作者可能抄了一个自己没理解为什么的模式。查这个模式是否更早出现在代码库里，去调查**那个**提交。
- **机器人提交与自动合并。** Dependabot、Renovate 和自动回合并通常不带动机。找意图时跳过它们。
- **把代码当意图的证据。** 代码本身不是它为什么存在的证据。证据来自提交信息、PR、注释、测试、文档。不要拿「函数叫 X」当意图的证据。

## 要返回什么

每个与问题有关的提交 / PR / 注释，附上：

- 原句（引用）
- hash / PR 编号 / file:line
- 作者与日期
- 是直接（明确回答问题）还是旁证
