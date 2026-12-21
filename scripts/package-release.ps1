#Requires -Version 7.4
param(
  [Parameter(Mandatory)]
  [ValidatePattern('^fork-v(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$')]
  [string]$Tag,
  [Parameter(Mandatory)]
  [string]$OutputDirectory
)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$output = (New-Item -ItemType Directory -Path $OutputDirectory -Force).FullName
$archive = Join-Path $output 'logseq-mermaid-plugin.zip'
$stage = Join-Path $output ([guid]::NewGuid().ToString('N'))
$plugin = Join-Path $stage 'logseq-mermaid-plugin'
New-Item -ItemType Directory -Path $plugin | Out-Null
try {
  $manifest = Get-Content -LiteralPath (Join-Path $root 'package.json') -Raw | ConvertFrom-Json -AsHashtable
  $manifest.version = $Tag.Substring('fork-v'.Length)
  if (!(Test-Path -LiteralPath (Join-Path $root $manifest.logseq.main) -PathType Leaf)) {
    throw "Build the plugin before packaging. Missing $($manifest.logseq.main)."
  }

  foreach ($item in @('README.md', 'icon.svg', 'dist', 'mermaid')) {
    Copy-Item -LiteralPath (Join-Path $root $item) -Destination $plugin -Recurse
  }
  $manifest | ConvertTo-Json -Depth 20 | Set-Content -LiteralPath (Join-Path $plugin 'package.json')
  Compress-Archive -LiteralPath $plugin -DestinationPath $archive
  Write-Output $archive
} finally {
  if ((Resolve-Path -LiteralPath $stage).Path -eq $stage) {
    Remove-Item -LiteralPath $stage -Recurse -Force
  }
}
