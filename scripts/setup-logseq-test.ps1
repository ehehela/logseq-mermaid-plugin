param(
  [string]$LogseqInstall = (Join-Path ([Environment]::GetFolderPath('UserProfile')) 'AppData/Local/Programs/Logseq')
)

$ErrorActionPreference = 'Stop'
$project = Split-Path -Parent $PSScriptRoot
$testRoot = Join-Path $project '.test-env/logseq'
$runtime = Join-Path $testRoot 'runtime'
$app = Join-Path $runtime 'resources/app'
$preferences = Join-Path $testRoot 'home/.logseq/preferences.json'
$install = (Resolve-Path -LiteralPath $LogseqInstall).Path
$resources = Join-Path $install 'resources'

foreach ($file in @('Logseq.exe', 'resources/app.asar')) {
  if (!(Test-Path -LiteralPath (Join-Path $install $file) -PathType Leaf)) {
    throw "Logseq installation is missing $file."
  }
}

$directories = @($app, (Split-Path -Parent $preferences))
$directories += 'profile', 'logs', 'fixtures', 'home/logseq/graphs' | ForEach-Object { Join-Path $testRoot $_ }
New-Item -ItemType Directory -Force -Path $directories | Out-Null
Get-ChildItem -LiteralPath $install -File |
  Where-Object { $_.Name -eq 'Logseq.exe' -or $_.Extension -in '.dll', '.pak', '.dat', '.bin' -or $_.Name -eq 'vk_swiftshader_icd.json' } |
  Copy-Item -Destination $runtime -Force
Copy-Item -LiteralPath (Join-Path $install 'locales') -Destination $runtime -Recurse -Force
Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'logseq-test-bootstrap.cjs') -Destination (Join-Path $app 'bootstrap.cjs') -Force
@{
  name = 'logseq-mermaid-db-test'
  version = (Get-Item -LiteralPath (Join-Path $install 'Logseq.exe')).VersionInfo.FileVersion
  main = 'bootstrap.cjs'
  logseqResources = $resources
} | ConvertTo-Json | Set-Content -LiteralPath (Join-Path $app 'package.json') -Encoding utf8

Write-Output "Logseq DB test environment: $testRoot"
