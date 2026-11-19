<#
.SYNOPSIS
  Measures the metrics tracked by docs/docs/core-system-improvement-plan.md.

.DESCRIPTION
  Every status claim in the core system improvement plan is asserted against the
  working tree. Historically those measurements were re-run by hand from the
  plan's Appendix A, which is how the plan drifted out of date (and how several
  sections ended up quoting figures from superseded revisions).

  Run from the repository root:

      powershell -NoProfile -ExecutionPolicy Bypass -File tools\audit-core-system.ps1

  Then update the numbers in the plan. The plan is only as honest as its last
  audit: if you change one of these areas, re-run this and update the entry.
#>

$ErrorActionPreference = 'Stop'

function Section($name) {
    Write-Output ""
    Write-Output "== $name =="
}

function Metric($label, $value) {
    Write-Output ("{0,-46} {1}" -f $label, $value)
}

# Number of files matching the include filters under a path.
function Count-Files($path, $include) {
    @(Get-ChildItem -Recurse -Include $include -Path $path -File -ErrorAction SilentlyContinue).Count
}

# Number of regex occurrences across every file matching the include filters.
function Count-Matches($path, $include, $pattern) {
    $total = 0
    Get-ChildItem -Recurse -Include $include -Path $path -File -ErrorAction SilentlyContinue | ForEach-Object {
        $text = [System.IO.File]::ReadAllText($_.FullName)
        $total += [regex]::Matches($text, $pattern).Count
    }
    return $total
}

# Number of matching LINES - the coarser method used by earlier revisions of the
# plan, kept so that deltas stay comparable with the historical figures.
function Count-Lines($path, $include, $pattern) {
    @(Get-ChildItem -Recurse -Include $include -Path $path -File -ErrorAction SilentlyContinue |
        Select-String -Pattern $pattern).Count
}

# Number of distinct files containing at least one match.
function Count-FilesWith($path, $include, $pattern) {
    @(Get-ChildItem -Recurse -Include $include -Path $path -File -ErrorAction SilentlyContinue |
        Select-String -Pattern $pattern |
        Group-Object Path).Count
}

$js = 'resources\js'
$ts = @('*.ts')
$tsx = @('*.tsx')
$tsAndTsx = @('*.ts', '*.tsx')

Section 'Frontend size'
Metric '.tsx files (resources/js)'      (Count-Files $js $tsx)
Metric '.ts files (resources/js)'       (Count-Files $js $ts)
Metric '.tsx files (Pages)'             (Count-Files "$js\Pages" $tsx)
Metric '.tsx files (Components)'        (Count-Files "$js\Components" $tsx)
Metric '.tsx files (Components/ui)'     (Count-Files "$js\Components\ui" $tsx)
Metric 'hooks (Hooks)'                  (Count-Files "$js\Hooks" $tsAndTsx)
Metric 'layouts (Layouts)'              (Count-Files "$js\Layouts" $tsx)
Metric 'type files (types)'             (Count-Files "$js\types" $ts)

Section 'Type safety'
Metric 'as any LINES  in Pages'         (Count-Lines "$js\Pages" $tsAndTsx 'as any')
Metric 'as any MATCHES in Pages'        (Count-Matches "$js\Pages" $tsAndTsx 'as any')
Metric 'as any LINES  in Components'    (Count-Lines "$js\Components" $tsAndTsx 'as any')
Metric 'as any MATCHES in Components'   (Count-Matches "$js\Components" $tsAndTsx 'as any')
Metric 'bare usePage() in Pages'        (Count-Matches "$js\Pages" $tsAndTsx 'usePage\(\s*\)')
Metric 'files w/ bare usePage()'        (Count-FilesWith "$js\Pages" $tsAndTsx 'usePage\(\s*\)')
Metric '(props as any)'                 (Count-Matches $js $tsAndTsx '\(props as any\)')

Section 'Routing'
Metric 'raw route( calls (frontend)'    (Count-Matches $js $tsAndTsx '(?<!safe)route\(')
Metric 'safeRoute( calls (frontend)'    (Count-Matches $js $tsAndTsx 'safeRoute\(')
Metric 'raw route( in nav config'       (Count-Matches "$js\config\navigation" $tsAndTsx '(?<!safe)route\(')
Metric 'safeRoute( in nav config'       (Count-Matches "$js\config\navigation" $tsAndTsx 'safeRoute\(')
Metric 'nav section builders'           (Count-Files "$js\config\navigation\sections" $tsAndTsx)
Metric 'route module files'             (Count-Files 'routes\modules' @('*.php'))
Metric '->name( calls in routes/'       (Count-Matches 'routes' @('*.php') '->name\(')
Metric 'unique route names'             (@(Get-ChildItem -Recurse -Include '*.php' -Path 'routes' -File -ErrorAction SilentlyContinue |
                                            Select-String -Pattern "->name\('([^']+)'\)" -AllMatches |
                                            ForEach-Object { $_.Matches } |
                                            ForEach-Object { $_.Groups[1].Value } |
                                            Sort-Object -Unique).Count)

Section 'Backend'
Metric 'controller classes (.php)'      (Count-Files 'app\Http\Controllers' @('*.php'))
Metric 'service files (app/Services)'   (Count-Files 'app\Services' @('*.php'))
Metric 'config files (config/)'         (Count-Files 'config' @('*.php'))
Metric 'events (app/Events)'            (Count-Files 'app\Events' @('*.php'))
Metric 'listeners (app/Listeners)'      (Count-Files 'app\Listeners' @('*.php'))

$publicMethods = Count-Matches 'app\Http\Controllers' @('*.php') 'public function'
$typedMethods = Count-Matches 'app\Http\Controllers' @('*.php') 'public function\s+\w+\s*\([^)]*\)\s*:\s*[\\\?\w\|]+'
Metric 'controller public methods'      $publicMethods
Metric '  with explicit return type'    $typedMethods
Metric '  without return type'          ($publicMethods - $typedMethods)
if ($publicMethods -gt 0) {
    Metric '  typed percentage'         ("{0}%" -f [math]::Round($typedMethods / $publicMethods * 100, 1))
}

Section 'Hygiene'

# Root scratch filter. The original filter matched only ^(debug|diag|fix|check)_
# and ^test_admin - the six names core-system Phase 7.2 removed - and went on
# reporting "0 stray debug files" while 27 scratch files named tmp_*, *_out.txt,
# tsc_*, build_*, scope-* and one redirected shell command ("an migrate --force
# --no-interaction") sat at the root. It measured the old symptom's NAME, not
# the symptom. This filter covers the class, including any root file whose name
# contains a space (the redirected-command shape, which no sane filename has).
#
# The identical pattern lives in tools/audit-module-plans.ps1 section 5. Two
# scripts measuring one directory must use one filter, or they will disagree
# about the same tree and a reader cannot tell which is wrong.
$scratchPattern = '^(debug|diag|fix|check|test_admin|tmp_|build_|eslint_|tsc_|k9_|full_|scope-|route_list|an )|_out\.txt$|^\(1\)|[ ]'
$scratch = @(Get-ChildItem -Path '.' -File -ErrorAction SilentlyContinue |
    Where-Object { $_.Name -match $scratchPattern })
Metric 'root scratch files'             $scratch.Count
$scratch | ForEach-Object { Write-Output ("    - {0}" -f $_.Name) }
Metric 'absolute-path literals in js'   (Count-Matches $js $tsAndTsx "['""]/(?!api/|build/)[a-z]")

Section 'Tooling'
$tooling = @('.eslintrc', '.eslintrc.json', '.eslintrc.js', '.eslintrc.cjs',
             'eslint.config.js', 'eslint.config.mjs', '.prettierrc',
             '.prettierrc.json', '.prettierrc.js', 'prettier.config.js',
             '.editorconfig')
$found = @($tooling | Where-Object { Test-Path $_ })
if ($found.Count -eq 0) {
    Metric 'lint / format / editor config' 'NONE PRESENT'
} else {
    $found | ForEach-Object { Metric $_ 'PRESENT' }
}

Section 'TypeScript config'
$tsconfig = Get-Content 'tsconfig.json' -Raw
$strict = if ($tsconfig -match '"strict"\s*:\s*true') { 'true' } else { 'false / absent' }
Metric 'tsconfig "strict"'              $strict
$noImplicit = if ($tsconfig -match '"noImplicitAny"\s*:\s*(true|false)') { $Matches[1] } else { 'not set explicitly' }
Metric 'tsconfig "noImplicitAny"'       $noImplicit

Write-Output ""
Write-Output "Audit complete. Update docs/docs/core-system-improvement-plan.md with these figures."
