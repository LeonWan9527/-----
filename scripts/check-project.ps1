<#
  Project auto-check script for family-helper mini-program
  Usage: powershell -File scripts/check-project.ps1
#>
param([switch]$Quick)

$base = Split-Path $PSScriptRoot -Parent
$errors = @()
$warnings = @()
$pass = 0
$total = 0

function Pass($msg) { $script:total++; $script:pass++; if (-not $Quick) { Write-Host "  [OK] $msg" -ForegroundColor Green } }
function Fail($msg) { $script:total++; $script:errors += $msg; Write-Host "  [FAIL] $msg" -ForegroundColor Red }
function Warn($msg) { $script:total++; $script:warnings += $msg; Write-Host "  [WARN] $msg" -ForegroundColor Yellow }

Write-Host ""
Write-Host "========== Project Check ==========" -ForegroundColor Cyan

# 1. Page file integrity (4 files per page)
Write-Host ""
Write-Host "--- 1. Page file integrity ---" -ForegroundColor Cyan
$aj = Get-Content "$base\app.json" -Raw
$pageMatches = [regex]::Matches($aj, '"(pages/[^"]+)"')
$pages = $pageMatches | ForEach-Object { $_.Groups[1].Value }

foreach ($p in $pages) {
  $missing = @()
  foreach ($ext in @('.js', '.json', '.wxml', '.wxss')) {
    if (-not (Test-Path "$base\$p$ext")) { $missing += $ext }
  }
  if ($missing.Count -eq 0) { Pass $p }
  else { Fail "$p missing: $($missing -join ', ')" }
}

# 2. require path resolution
Write-Host ""
Write-Host "--- 2. require paths ---" -ForegroundColor Cyan
$allJS = @(Get-ChildItem "$base\pages" -Recurse -Filter "*.js")
$allJS += @(Get-ChildItem "$base\utils" -Recurse -Filter "*.js")

foreach ($f in $allJS) {
  $content = Get-Content $f.FullName -Raw -ErrorAction SilentlyContinue
  if (-not $content) { continue }
  $reqs = [regex]::Matches($content, "require\(['" + '"' + "`x60]([^'" + '"' + "`x60]+)['" + '"' + "`x60]\)")
  foreach ($m in $reqs) {
    $rel = $m.Groups[1].Value
    if ($rel.StartsWith('.')) {
      $dir = Split-Path $f.FullName -Parent
      $abs = Join-Path $dir $rel
      if (-not (Test-Path "$abs.js") -and -not (Test-Path $abs)) {
        $short = $f.FullName.Replace($base, '')
        Fail "$short require('$rel') NOT FOUND"
      } else {
        $short = $f.FullName.Replace($base, '')
        Pass "$short -> $rel"
      }
    }
  }
}

# 3. JSON validity
Write-Host ""
Write-Host "--- 3. JSON validity ---" -ForegroundColor Cyan
$allJSON = @(Get-ChildItem "$base\pages" -Recurse -Filter "*.json")
$allJSON += @(Get-ChildItem "$base" -Filter "*.json")
$allJSON += @(Get-ChildItem "$base\cloudfunctions" -Recurse -Filter "package.json" -ErrorAction SilentlyContinue)

foreach ($f in $allJSON) {
  try {
    $raw = Get-Content $f.FullName -Raw -Encoding UTF8
    $null = $raw | ConvertFrom-Json
    Pass ($f.FullName.Replace($base, ''))
  } catch {
    # Retry with default encoding (UTF-16 LE)
    try {
      $raw2 = Get-Content $f.FullName -Raw
      $null = $raw2 | ConvertFrom-Json
      Pass ($f.FullName.Replace($base, ''))
    } catch {
      Fail ("$($f.FullName.Replace($base, '')) JSON error")
    }
  }
}

# 4. Cloud function integrity
Write-Host ""
Write-Host "--- 4. Cloud functions ---" -ForegroundColor Cyan
$cfDir = "$base\cloudfunctions"
if (Test-Path $cfDir) {
  $cfDirs = Get-ChildItem $cfDir -Directory
  foreach ($cf in $cfDirs) {
    $hasIndex = Test-Path "$($cf.FullName)\index.js"
    $hasPkg = Test-Path "$($cf.FullName)\package.json"
    if ($hasIndex -and $hasPkg) { Pass "cloudfunctions/$($cf.Name)" }
    elseif (-not $hasIndex) { Fail "cloudfunctions/$($cf.Name) missing index.js" }
    elseif (-not $hasPkg) { Warn "cloudfunctions/$($cf.Name) missing package.json" }
  }
}

# 5. Data isolation check (pages/home must not call wx.cloud.database() directly)
Write-Host ""
Write-Host "--- 5. Data isolation ---" -ForegroundColor Cyan
$pageJS = @(Get-ChildItem "$base\pages\home" -Recurse -Filter "*.js" -ErrorAction SilentlyContinue)
$directDB = $false
foreach ($f in $pageJS) {
  $content = Get-Content $f.FullName -Raw
  if ($content -match "wx\.cloud\.database\(\)") {
    Fail ($f.FullName.Replace($base, '') + " has direct DB call")
    $directDB = $true
  }
}
if (-not $directDB) { Pass "No direct DB calls in pages/home" }

# 6. Home page entry check
Write-Host ""
Write-Host "--- 6. Entry check ---" -ForegroundColor Cyan
$indexJS = "$base\pages\index\index.js"
if (Test-Path $indexJS) {
  $content = Get-Content $indexJS -Raw
  if ($content -match "goToHome") { Pass "Index page has goToHome" }
  else { Fail "Index page missing goToHome" }
}

# 7. Utils exports check
Write-Host ""
Write-Host "--- 7. Utils exports ---" -ForegroundColor Cyan
$utilFiles = @(
  @{f="$base\utils\home-space.js"; expected=@('getCurrentUserId','getCurrentUserSpaceIds','getCurrentSpace','getCurrentSpaceStatus','getActiveInviteToken','generateInviteToken','joinByToken','exitCurrentSpace','getCurrentEntitlement')},
  @{f="$base\utils\home-store.js"; expected=@('getVisibleStores','getStoreDetail','saveStore','deleteStore','incrementVisitCount','decrementVisitCount','pickRandomStore','sortStoresByDistance','formatDistance','exportAllStores','importStoresBundle','shareStoresByCode','getShareBundle','cancelShareCode')},
  @{f="$base\utils\home-meal.js"; expected=@('getVisibleDishes','getRecentOrders','createMealOrder','reorderFromHistory','saveDish','deleteDish','deleteOrder','confirmOrderDone')},
  @{f="$base\utils\home-image.js"; expected=@('chooseAndUploadImage','getCompressQuality','thumbnail')},
  @{f="$base\utils\home-quota.js"; expected=@('getBaseQuotaByMemberCount','getFinalQuota')}
)

foreach ($uf in $utilFiles) {
  if (-not (Test-Path $uf.f)) { Fail ($uf.f.Replace($base, '') + " file missing"); continue }
  $content = Get-Content $uf.f -Raw
  $match = [regex]::Match($content, 'module\.exports\s*=\s*\{([^}]+)\}')
  if (-not $match.Success) { Fail ($uf.f.Replace($base, '') + " no module.exports found"); continue }
  $exported = [regex]::Matches($match.Groups[1].Value, '(\w+)') | ForEach-Object { $_.Groups[1].Value }
  $missing = $uf.expected | Where-Object { $exported -notcontains $_ }
  $extra = $exported | Where-Object { $uf.expected -notcontains $_ }
  if ($missing.Count -eq 0 -and $extra.Count -eq 0) { Pass ($uf.f.Replace($base, '')) }
  else {
    if ($missing.Count -gt 0) { Fail ($uf.f.Replace($base, '') + " missing exports: $($missing -join ', ')") }
    if ($extra.Count -gt 0) { Warn ($uf.f.Replace($base, '') + " extra exports: $($extra -join ', ')") }
  }
}

# 8. WXML illegal JS expressions (WeChat compiler rejects these)
Write-Host ""
Write-Host "--- 8. WXML expression check ---" -ForegroundColor Cyan
$wxmlFiles = @(Get-ChildItem "$base\pages" -Recurse -Filter "*.wxml")
$wxmlErrors = 0
foreach ($f in $wxmlFiles) {
  $content = Get-Content $f.FullName -Raw -ErrorAction SilentlyContinue
  if (-not $content) { continue }
  # Check for method calls / operators inside {{}} (WeChat compiler rejects these)
  if ($content -match '\{\{[^}]*\.toFixed\s*\(') {
    $wxmlErrors++
    $short = $f.FullName.Replace($base, '')
    Fail "$short contains .toFixed() in {{}} - format in JS, bind as data"
  }
  if ($content -match '\{\{[^}]*\.toPrecision\s*\(') {
    $wxmlErrors++
    $short = $f.FullName.Replace($base, '')
    Fail "$short contains .toPrecision() in {{}} - format in JS, bind as data"
  }
  # Method calls in {{}} (WeChat rejects: {{x.toFixed(1)}})
  # Bitwise OR pipe (not ||) in {{}} (WeChat rejects: {{x | 0}})
  if ($content -match '\{\{[^}]*[^\|]\|[^\|][^}]*0') {
    $wxmlErrors++
    $short = $f.FullName.Replace($base, '')
    Fail "$short contains bitwise pipe | in {{}} - move logic to JS"
  }
}
if ($wxmlErrors -eq 0) { Pass "No illegal JS expressions in WXML" }

# 9. JS setData key concatenation (WeChat compiler rejects this)
Write-Host ""
Write-Host "--- 9. JS setData pattern check ---" -ForegroundColor Cyan
$jsFiles = @(Get-ChildItem "$base\pages" -Recurse -Filter "*.js")
$jsErrors = 0
foreach ($f in $jsFiles) {
  $content = Get-Content $f.FullName -Raw -ErrorAction SilentlyContinue
  if (-not $content) { continue }
  # Check for string concatenation inside setData key: setData({ 'key' + var + 'rest': val })
  if ($content -match "setData\(\s*\{\s*'[^']*'\s*\+\s*[^:]+:") {
    $jsErrors++
    $short = $f.FullName.Replace($base, '')
    Fail "$short setData key uses string concat - build key as variable first"
  }
  # Check for .setData with + in key
  if ($content -match '\.setData\(\s*\{\s*"[^"]+"\s*\+\s*[^:]+:') {
    $jsErrors++
    $short = $f.FullName.Replace($base, '')
    Fail "$short setData key uses string concat - build key as variable first"
  }
}
if ($jsErrors -eq 0) { Pass "No illegal setData patterns" }

# Summary
Write-Host ""
Write-Host "========== Summary ==========" -ForegroundColor Cyan
Write-Host "Passed: $pass / $total" -ForegroundColor Green
if ($errors.Count -gt 0) {
  Write-Host "Errors: $($errors.Count)" -ForegroundColor Red
  $errors | ForEach-Object { Write-Host "  $_" -ForegroundColor Red }
}
if ($warnings.Count -gt 0) {
  Write-Host "Warnings: $($warnings.Count)" -ForegroundColor Yellow
  $warnings | ForEach-Object { Write-Host "  $_" -ForegroundColor Yellow }
}

if ($errors.Count -eq 0) {
  Write-Host ""
  Write-Host "All checks passed!" -ForegroundColor Green
} else {
  Write-Host ""
  Write-Host "$($errors.Count) errors to fix!" -ForegroundColor Red
}

exit ($errors.Count)
