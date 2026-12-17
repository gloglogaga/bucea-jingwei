# Push current HEAD tree to GitHub via REST API (for flaky github.com:443 networks)
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root
$owner = 'gloglogaga'; $repo = 'bucea-jingwei'
$tok = $null
$tokFile = Join-Path $env:TEMP 'gh_tok.txt'
if (Test-Path $tokFile) { $tok = ([IO.File]::ReadAllText($tokFile)).Trim() }
if (-not $tok) {
    $out = ("protocol=https`nhost=github.com`n`n" | git -c credential.helper=manager credential fill) 2>$null
    $tok = ($out | Where-Object { $_ -like 'password=*' }) -replace '^password=',''
}
Write-Host "token len: $($tok.Length)"
if (-not $tok) { throw 'no token' }
$api = "https://api.github.com/repos/$owner/$repo"
$tmp = Join-Path $env:TEMP 'gh_push_tmp.json'

function Invoke-GH($method, $url, $json) {
    for ($try = 1; $try -le 4; $try++) {
        try {
            $p = @{ Method = $method; Uri = $url; Headers = @{ Authorization = "Bearer $tok"; Accept = 'application/vnd.github+json'; 'X-GitHub-Api-Version' = '2022-11-28' }; TimeoutSec = 180 }
            if ($null -ne $json) {
                $bytes = [Text.Encoding]::UTF8.GetBytes($json)
                return Invoke-RestMethod -Method $method -Uri $url -Headers @{ Authorization = "Bearer $tok"; Accept = 'application/vnd.github+json'; 'X-GitHub-Api-Version' = '2022-11-28' } -ContentType 'application/json; charset=utf-8' -Body $bytes -TimeoutSec 120
            }
            return Invoke-RestMethod @p
        } catch {
            $msg = $_.Exception.Message
            if ($_.ErrorDetails.Message) { $msg += ' | ' + $_.ErrorDetails.Message }
            Write-Host "  retry $try ($method $url): $msg"
            if ($try -eq 4) { throw $msg }
            Start-Sleep -Seconds (2 * $try)
        }
    }
}

$files = @(git -c core.quotepath=false ls-files | Where-Object { $_ -ne 'docs/push_api.log' })
Write-Host "files: $($files.Count)"
$treeItems = New-Object System.Collections.Generic.List[object]
$i = 0
foreach ($f in $files) {
    $i++
    $full = Join-Path $root $f
    $bytes = [IO.File]::ReadAllBytes($full)
    $b64 = [Convert]::ToBase64String($bytes)
    $pathJson = ($f -replace '\\', '/') | ConvertTo-Json
    $body = '{"encoding":"base64","content":' + ($b64 | ConvertTo-Json) + '}'
    $r = Invoke-GH 'POST' "$api/git/blobs" $body
    $treeItems.Add([ordered]@{ path = ($f -replace '\\', '/'); mode = '100644'; type = 'blob'; sha = $r.sha })
    if ($i % 10 -eq 0 -or $i -eq $files.Count) { Write-Host "  blob $i/$($files.Count)  $([math]::Round($bytes.Length/1KB))KB  $f  -> $($r.sha.Substring(0,7))" }
}
$treeJson = @{ tree = $treeItems } | ConvertTo-Json -Depth 5 -Compress
$treeJson = [Text.Encoding]::UTF8.GetString([Text.Encoding]::UTF8.GetBytes($treeJson)).Replace('"sha"', '"sha"')
# ensure non-ASCII paths are \u escaped for safety
$treeJson = ($treeJson -replace '[\u0080-\uFFFF]', { param($m) '\u{0:x4}' -f [int][char]$m.Value })
$treeRes = Invoke-GH 'POST' "$api/git/trees" $treeJson
Write-Host "tree: $($treeRes.sha)"
$msg = 'BUCEA-经纬 v1.0：测绘仪器虚拟仿真实训平台（三维校园/全景/22部件/10步实操/自测/56条克隆语音/离线端/路演PPT）'
$parents = @()
try { $head = Invoke-GH 'GET' "$api/git/ref/heads/main" $null; if ($head.object.sha) { $parents = @($head.object.sha); Write-Host "parent: $($head.object.sha)" } } catch { Write-Host 'no parent (first commit)' }
$commitBody = (@{ message = $msg; tree = $treeRes.sha; parents = $parents } | ConvertTo-Json -Compress)
$commitBody = ($commitBody -replace '[\u0080-\uFFFF]', { param($m) '\u{0:x4}' -f [int][char]$m.Value })
$commitRes = Invoke-GH 'POST' "$api/git/commits" $commitBody
Write-Host "commit: $($commitRes.sha)"
$refBody = (@{ ref = 'refs/heads/main'; sha = $commitRes.sha } | ConvertTo-Json -Compress)
try {
    $refRes = Invoke-GH 'POST' "$api/git/refs" $refBody
} catch {
    $refRes = Invoke-GH 'PATCH' "$api/git/refs/heads/main" (@{ sha = $commitRes.sha; force = $true } | ConvertTo-Json -Compress)
}
Write-Host "ref: $($refRes.ref) -> $($refRes.object.sha)"
Write-Host 'DONE'