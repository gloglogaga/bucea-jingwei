# Foreground-friendly chunked uploader (state = flat JSON object {path: sha}); skips already uploaded paths.
param([int]$Chunk = 200)
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root
$owner = 'gloglogaga'; $repo = 'bucea-jingwei'
$api = "https://api.github.com/repos/$owner/$repo"
$tok = ([IO.File]::ReadAllText((Join-Path $env:TEMP 'gh_tok.txt'))).Trim()
$H = @{ Authorization = "Bearer $tok"; Accept = 'application/vnd.github+json'; 'X-GitHub-Api-Version' = '2022-11-28' }

function Call($method, $url, $json) {
    for ($try = 1; $try -le 4; $try++) {
        try {
            if ($null -ne $json) {
                $bytes = [Text.Encoding]::UTF8.GetBytes($json)
                return Invoke-RestMethod -Method $method -Uri $url -Headers $H -ContentType 'application/json; charset=utf-8' -Body $bytes -TimeoutSec 1800
            }
            return Invoke-RestMethod -Method $method -Uri $url -Headers $H -TimeoutSec 60
        } catch {
            Write-Host "  retry $try : $($_.Exception.Message)"
            if ($try -eq 4) { throw }
            Start-Sleep -Seconds (2 * $try)
        }
    }
}
function Esc($s) { ($s -replace '[\u0080-\uFFFF]', { param($m) '\u{0:x4}' -f [int][char]$m.Value }) }

$files = @(git -c core.quotepath=false ls-files | Where-Object { $_ -ne 'docs/push_api.log' } | ForEach-Object { $_ -replace '\\', '/' })
$stateFile = Join-Path $env:TEMP 'gh_state.json'
$state = @{}
if (Test-Path $stateFile) {
    $raw = Get-Content $stateFile -Raw -Encoding UTF8
    if ($raw.Trim()) { $obj = $raw | ConvertFrom-Json -AsHashtable; foreach ($k in $obj.Keys) { $state[$k] = $obj[$k] } }
}
$todo = @($files | Where-Object { -not $state.ContainsKey($_) })
Write-Host "total=$($files.Count) uploaded=$($state.Count) todo=$($todo.Count)"
$n = 0
foreach ($rel in $todo) {
    if ($n -ge $Chunk) { break }
    $n++
    $bytes = [IO.File]::ReadAllBytes((Join-Path $root $rel))
    $body = '{"encoding":"base64","content":' + ([Convert]::ToBase64String($bytes) | ConvertTo-Json) + '}'
    $sw = [Diagnostics.Stopwatch]::StartNew()
    $r = Call 'POST' "$api/git/blobs" $body
    $state[$rel] = $r.sha
    [IO.File]::WriteAllText($stateFile, (ConvertTo-Json -InputObject $state -Depth 3 -Compress), (New-Object Text.UTF8Encoding($false)))
    Write-Host ("  {0}/{1}  {2}  {3:N0}KB  {4:F1}s  {5}" -f ($state.Count), $files.Count, $r.sha.Substring(0, 7), ($bytes.Length / 1KB), $sw.Elapsed.TotalSeconds, $rel)
}
if ($state.Count -lt $files.Count) { Write-Host "PROGRESS $($state.Count)/$($files.Count)"; exit 0 }

$treeItems = @($files | ForEach-Object { @{ path = $_; mode = '100644'; type = 'blob'; sha = $state[$_] } })
$treeJson = Esc (ConvertTo-Json -InputObject @{ tree = $treeItems } -Depth 5 -Compress)
$tree = Call 'POST' "$api/git/trees" $treeJson
Write-Host "tree=$($tree.sha)"
$parents = @()
try { $head = Call 'GET' "$api/git/ref/heads/main" $null; if ($head.object.sha) { $parents = @($head.object.sha) } } catch {}
$msg = 'BUCEA-经纬 v1.0：测绘仪器虚拟仿真实训平台（三维校园/全景/22部件/10步实操/自测/56条克隆语音/离线端/路演PPT、研究报告）'
$commit = Call 'POST' "$api/git/commits" (Esc (ConvertTo-Json -InputObject @{ message = $msg; tree = $tree.sha; parents = $parents } -Compress))
Write-Host "commit=$($commit.sha)"
$ref = Call 'PATCH' "$api/git/refs/heads/main" (ConvertTo-Json -InputObject @{ sha = $commit.sha; force = $true } -Compress)
Write-Host "main -> $($ref.object.sha)"
Write-Host 'DONE'