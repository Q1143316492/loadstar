# 坏样例

![缺失的图](missing-image.png)

[缺失的链接](missing-file.md)

[空文字]()

[ ](also-missing.md)

## 同标题

## 同标题

#### 跳过二三级

[ref 式链接][ref-missing]

[ref-a]: ./a.md
[ref-missing]: ./nope-ref.md
[ref-a]: ./b.md

`npm run does-not-exist`

`make no-such-target`

`src/missing-dir/file.md`

```markdown
[围栏里的坏链接](fenced-missing.md)
`npm run fenced-script`
```
