# 网络对大包上传不稳定时：按 ~1MB 分块提交并逐块推送，最后把远端 main 指向最终提交
$ErrorActionPreference = 'Continue'
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root
git config core.autocrlf false | Out-Null
$names = @(git -c core.quotepath=false ls-tree -r --name-only main)
Write-Host "tracked files: $($names.Count)"

# 组装分块：代码/文本优先，其余二进制按 <=1.1MB 贪心装箱
$buckets = New-Object System.Collections.Generic.List[object]
$cur = New-Object System.Collections.Generic.List[string]
$curSize = 0
$limit = 1.1MB
$withSize = foreach ($n in $names) { [pscustomobject]@{ n = $n; sz = (Get-Item -LiteralPath $n).Length } }
$withSize = $withSize | Sort-Object @{ Expression = { if ($_.sz -lt 80KB) { 0 } else { 1 } } }, sz
foreach ($f in $withSize) {
    if ($curSize + $f.sz -gt $limit -and $cur.Count -gt 0) {
        $buckets.Add($cur.ToArray()); $cur = New-Object System.Collections.Generic.List[string]; $curSize = 0
    }
    $cur.Add($f.n); $curSize += $f.sz
}
if ($cur.Count -gt 0) { $buckets.Add($cur.ToArray()) }
Write-Host "buckets: $($buckets.Count)"

git checkout -q --orphan upload 2>$null
git read-tree --empty
$i = 0
foreach ($b in $buckets) {
    $i++
    git add -f -- @b 2>$null
    $sz = ($b | ForEach-Object { (Get-Item -LiteralPath $_).Length } | Measure-Object -Sum).Sum
    git commit -q -m ("上传分块 {0}/{1}（{2} 个文件）" -f $i, $buckets.Count, $b.Count)
    if ($LASTEXITCODE -ne 0) { Write-Host "commit fail bucket $i"; continue }
    $ok = $false
    for ($try = 1; $try -le 4; $try++) {
        $o = git -c credential.helper=manager push -q origin upload 2>&1
        if ($LASTEXITCODE -eq 0) { $ok = $true; break }
        Write-Host ("  bucket {0} push try {1} failed: {2}" -f $i, $try, (($o | Select-Object -Last 2) -join ' '))
        Start-Sleep -Seconds (3 * $try)
    }
    Write-Host ("bucket {0}/{1}  {2:N2}MB  {3} files  -> {4}" -f $i, $buckets.Count, ($sz / 1MB), $b.Count, $(if ($ok) { 'OK' } else { 'FAIL' }))
    if (-not $ok) { Write-Host 'ABORT'; exit 1 }
}
$sha = (git rev-parse HEAD).Trim()
Write-Host "final sha: $sha"
$out = ("protocol=https`nhost=github.com`n`n" | git -c credential.helper=manager credential fill) 2>$null
$tok = ($out | Where-Object { $_ -like 'password=*' }) -replace '^password=',''
$h = @{ Authorization = "Bearer $tok"; Accept = 'application/vnd.github+json'; 'X-GitHub-Api-Version' = '2022-11-28' }
$body = (@{ sha = $sha; force = $true } | ConvertTo-Json -Compress)
$r = Invoke-RestMethod -Method Patch -Uri 'https://api.github.com/repos/gloglogaga/bucea-jingwei/git/refs/heads/main' -Headers $h -ContentType 'application/json' -Body $body -TimeoutSec 40
Write-Host "main -> $($r.object.sha)"
Write-Host 'ALL_DONE'