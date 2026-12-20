# Windows Logseq DB 隔离测试

本机只安装了 Logseq DB 版。本项目的本机开发和验证范围为 DB 版，不对 Markdown（MD）版的功能负责，也不测试或验证该版本。

提交仅限本地仓库，推送仅限远程 fork。不向上游提交 PR，也不将本项目的改动合并到上游。

## 搭建环境

在项目根目录使用 PowerShell 7，运行 `./scripts/setup-logseq-test.ps1`。脚本默认使用本机用户目录下 `AppData/Local/Programs/Logseq` 中的 DB 版。若安装在别处，用 `-LogseqInstall` 指定包含 `Logseq.exe` 的目录。

脚本在 `.test-env/logseq` 中准备运行目录 `runtime`、用户数据目录 `profile` 和测试 home。更新宿主后，正常关闭本项目的隔离窗口，等对应进程退出，再运行搭建脚本。只使用本项目的隔离实例和测试图谱。

## 构建与启动

使用 Node.js 22.12 或更新版本和 Bun。在项目根目录运行：

```powershell
bun install --frozen-lockfile
bunx tsc --noEmit
bun run build
```

如需重启，先正常关闭标题为 **Logseq Mermaid DB Test** 的窗口，并等待该实例退出。然后在项目根目录运行：

```powershell
$testRoot = (Resolve-Path -LiteralPath '.test-env/logseq').Path
$runtime = Join-Path $testRoot 'runtime'
$profile = Join-Path $testRoot 'profile'
Start-Process -FilePath "$runtime/Logseq.exe" `
  -ArgumentList @('--remote-debugging-address=127.0.0.1', '--remote-debugging-port=0', ('--user-data-dir="' + $profile + '"')) `
  -WorkingDirectory $runtime -WindowStyle Hidden `
  -RedirectStandardOutput "$testRoot/isolated-out.log" `
  -RedirectStandardError "$testRoot/isolated-err.log"
```

## 测试与调试

1. 在隔离窗口中打开或新建 DB 测试图谱。图谱位于 `.test-env/logseq/home/logseq/graphs`，测试样本可放入 `.test-env/logseq/fixtures`。
2. 在隔离实例中启用插件和开发者模式，选择「加载未打包插件」，指向包含 `package.json` 和 `dist/index.html` 的仓库根目录。也可以在实例关闭后，将仓库根目录的绝对路径写入 `.test-env/logseq/home/.logseq/preferences.json` 的 `externals` 数组。
3. 每次更新构建产物后，在隔离实例中重载插件。
4. 从 `.test-env/logseq/isolated-err.log` 的 `DevTools listening on` 行读取本次启动的端口。访问 `http://127.0.0.1:<端口>/json/list`，使用对应的 `webSocketDebuggerUrl` 通过 CDP 查看页面、插件 iframe 和控制台。进程输出位于 `isolated-out.log`，窗口导航及加载错误位于 `lifecycle-trace.ndjson`。
