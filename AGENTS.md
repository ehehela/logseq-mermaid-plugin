# Mermaid 插件开发与验证

只在隔离的 Logseq DB 会话中验证插件。Markdown 版不在验证范围内。启动、调试和清理会话遵循`logseq-test-env`的[自动化指南](../logseq-test-env/AUTOMATION.md)。

## 构建与验证

使用 Node.js 22.12 或更新版本和 Bun。从仓库根目录运行：

```powershell
bun install --frozen-lockfile
bunx tsc --noEmit
bun run build
```

从同一目录启动共享会话，并导入唯一的测试图谱 [tests/fixtures/Demo.zip](tests/fixtures/Demo.zip)：

```powershell
$run = & ../logseq-test-env/logseq-test.ps1 -Name mermaid -PluginPath (Get-Location).Path
node ../logseq-test-env/import-graph.cjs $run.DebugLog tests/fixtures/Demo.zip 'Mermaid Fixture'
if ($LASTEXITCODE -ne 0) { throw 'Test graph import failed' }
```

在导入的图谱中打开「Mermaid DB 验收」页，点击 `Mindmap/` 块的 Mermaid 渲染按钮，确认出现可正常显示的图表缩略图。需要观察界面时，启动时加 `-ShowWindow`。重新构建后，在该会话中重载插件再验证。

## Git 操作

提交仅限本地仓库，推送仅限远程 fork。不向上游提交 PR，也不将本项目的改动合并到上游。

## 提交消息

使用约定式提交（Conventional Commits）。标题采用 `<type>: <description>`，需要注明范围时使用 `<type>(<scope>): <description>`。例如 `test: migrate regression tests to the shared Logseq environment`。
