# Sync the built React SPA (frontend/dist) into the Django backend so the
# web service serves it from the same origin under /static/.
# Contract (identical to scripts/sync-spa.sh):
#   - fail loudly when frontend/dist/index.html is missing
#   - wipe and recreate backend/spa/static
#   - copy dist/assets -> backend/spa/static/assets
#   - copy every dist root artifact except index.html/_redirects
#     into backend/spa/static (enumerated dynamically)
#   - write dist/index.html -> backend/templates/spa/index.html with every
#     /assets/ and root-artifact reference rewritten to /static/...
# Idempotent: safe to re-run after every build.

$ErrorActionPreference = 'Stop'

$repo = Split-Path -Parent $PSScriptRoot
$dist = Join-Path (Join-Path $repo 'frontend') 'dist'
$spaStatic = Join-Path (Join-Path (Join-Path $repo 'backend') 'spa') 'static'
$spaTemplates = Join-Path (Join-Path (Join-Path $repo 'backend') 'templates') 'spa'

if (-not (Test-Path (Join-Path $dist 'index.html'))) {
    Write-Error 'frontend/dist/index.html missing - run npm run build first'
    exit 1
}

if (Test-Path $spaStatic) {
    Remove-Item -Recurse -Force $spaStatic
}
New-Item -ItemType Directory -Force -Path (Join-Path $spaStatic 'assets') | Out-Null
New-Item -ItemType Directory -Force -Path $spaTemplates | Out-Null

Copy-Item -Recurse -Force (Join-Path (Join-Path $dist 'assets') '*') (Join-Path $spaStatic 'assets')

$rootArtifacts = @(Get-ChildItem $dist -File | Where-Object { $_.Name -notin @('index.html', '_redirects') })
foreach ($artifact in $rootArtifacts) {
    Copy-Item -Force $artifact.FullName $spaStatic
}

$indexHtml = [System.IO.File]::ReadAllText((Join-Path $dist 'index.html'))
$indexHtml = $indexHtml.Replace('href="/assets/', 'href="/static/assets/')
$indexHtml = $indexHtml.Replace('src="/assets/', 'src="/static/assets/')
foreach ($artifact in $rootArtifacts) {
    $indexHtml = $indexHtml.Replace('"/' + $artifact.Name, '"/static/' + $artifact.Name)
}

$target = Join-Path $spaTemplates 'index.html'
[System.IO.File]::WriteAllText($target, $indexHtml, [System.Text.UTF8Encoding]::new($false))

$assetCount = @(Get-ChildItem -Recurse -File (Join-Path $spaStatic 'assets')).Count
Write-Output "Copied $assetCount asset files to backend/spa/static/assets"
Write-Output ("Copied root artifacts: " + ($rootArtifacts.Name -join ', '))
Write-Output "Wrote rewritten template to backend/templates/spa/index.html"
