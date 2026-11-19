# Design audit. Reports, per file, the presence of a multi-stop gradient utility,
# an inline SVG background, an inline linear-gradient, a local StatCard or
# ActionTile definition, and whether a page references PageHeader.
# Writes a report to tools/design-audit-out.txt.
# Referenced by docs/docs/design-contract.md section 10.2.
$ErrorActionPreference = 'Stop'

$root = (Get-Location).Path
$jsRoot = Join-Path $root 'resources\js'
$reportPath = Join-Path $root 'tools\design-audit-out.txt'

$lines = New-Object System.Collections.Generic.List[string]

function Write-Line([string] $text) {
    $lines.Add($text)
}

function Relative-Path([string] $full) {
    if ($full.StartsWith($jsRoot)) {
        return $full.Substring($jsRoot.Length + 1).Replace('\', '/')
    }
    return $full
}

$allFiles = Get-ChildItem -Path $jsRoot -Recurse -Include *.tsx, *.ts -File

function Report-Pattern([string] $title, [string] $pattern, [string[]] $include) {
    Write-Line ''
    Write-Line "== $title =="
    $hits = $allFiles |
        Where-Object { $include -eq $null -or ($include | Where-Object { $_.Path -like "*$_" }) } |
        Select-String -Pattern $pattern -List
    if (-not $hits) {
        Write-Line '  (none)'
        return
    }
    foreach ($hit in $hits) {
        Write-Line ("  " + (Relative-Path $hit.Path))
    }
}

Report-Pattern 'Multi-stop gradient utilities (bg-gradient-to-*)' 'bg-gradient-to-' $null
Report-Pattern 'Inline SVG background patterns (data:image/svg+xml)' 'data:image/svg\+xml' $null
Report-Pattern 'Inline style gradients (background.*linear-gradient)' 'linear-gradient' $null

Write-Line ''
Write-Line '== Local StatCard definitions (duplicate of Components/ui/StatCard) =='
$dupStat = $allFiles | Select-String -Pattern 'function StatCard|const StatCard\s*[:=]' -List
if ($dupStat) {
    foreach ($hit in $dupStat) { Write-Line ("  " + (Relative-Path $hit.Path)) }
} else {
    Write-Line '  (none)'
}

Write-Line ''
Write-Line '== Local ActionTile definitions =='
$dupTile = $allFiles | Select-String -Pattern 'function ActionTile|const ActionTile\s*[:=]' -List
if ($dupTile) {
    foreach ($hit in $dupTile) { Write-Line ("  " + (Relative-Path $hit.Path)) }
} else {
    Write-Line '  (none)'
}

Write-Line ''
Write-Line '== Pages that never reference PageHeader, grouped by module =='
$pagesRoot = Join-Path $jsRoot 'Pages'
$pageFiles = Get-ChildItem -Path $pagesRoot -Recurse -Include *.tsx -File
$missing = New-Object System.Collections.Generic.List[string]
foreach ($file in $pageFiles) {
    $content = Get-Content -Path $file.FullName -Raw
    if ($content -notmatch 'PageHeader') {
        $missing.Add((Relative-Path $file.FullName))
    }
}
Write-Line ("  total pages: " + $pageFiles.Count + ", missing PageHeader: " + $missing.Count)
$grouped = $missing | ForEach-Object { ($_ -split '/')[1] } | Group-Object | Sort-Object Count -Descending
foreach ($group in $grouped) {
    Write-Line ("  " + $group.Name + ": " + $group.Count)
}
Write-Line ''
Write-Line '  full list:'
foreach ($item in $missing) { Write-Line ("    " + $item) }

Set-Content -Path $reportPath -Value $lines -Encoding UTF8
Write-Output "Wrote $reportPath"
