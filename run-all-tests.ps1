$ErrorActionPreference = 'Continue'

$results = @()
$hasFailure = $false

function Invoke-TestSuite {
    param(
        [string]$Name,
        [string]$Command,
        [scriptblock]$Parser
    )

    $output = & cmd /c $Command 2>&1
    $text = ($output | Out-String)
    $cleanText = [regex]::Replace($text, "`e\[[\d;]*[A-Za-z]", '')
    $exitCode = $LASTEXITCODE

    $parsed = & $Parser $cleanText
    $pass = [int]$parsed.pass
    $fail = [int]$parsed.fail

    if ($exitCode -ne 0 -or $fail -gt 0) {
        $script:hasFailure = $true
        Write-Host "Failed: $Name"
        Write-Host $text.TrimEnd()
    }

    $script:results += [pscustomobject]@{
        Name = $Name
        Pass = $pass
        Fail = $fail
    }
}

Invoke-TestSuite -Name 'JavaScript node --test' -Command 'node --test --test-reporter=tap .\javascript\time-expression.test.js' -Parser {
    param($text)
    $pass = 0
    $fail = 0
    if ($text -match '(?m)# pass\s+(\d+)') { $pass = [int]$Matches[1] }
    if ($text -match '(?m)# fail\s+(\d+)') { $fail = [int]$Matches[1] }
    @{ pass = $pass; fail = $fail }
}

Invoke-TestSuite -Name 'JavaScript verify' -Command 'node .\javascript\verify-hhmm.js' -Parser {
    param($text)
    $pass = 0
    $fail = 0
    if ($text -match 'Test Summary:\s*(\d+)\s+passed,\s*(\d+)\s+failed') {
        $pass = [int]$Matches[1]
        $fail = [int]$Matches[2]
    }
    @{ pass = $pass; fail = $fail }
}

Invoke-TestSuite -Name 'C#' -Command 'dotnet test .\csharp\TimeExpression.Tests\TimeExpression.Tests.csproj' -Parser {
    param($text)
    $pass = 0
    $fail = 0
    if ($text -match 'Test summary:.*failed:\s*(\d+),\s*succeeded:\s*(\d+)') {
        $fail = [int]$Matches[1]
        $pass = [int]$Matches[2]
    } elseif ($text -match 'Passed!\s+-\s+Failed:\s*(\d+),\s+Passed:\s*(\d+)') {
        $fail = [int]$Matches[1]
        $pass = [int]$Matches[2]
    }
    @{ pass = $pass; fail = $fail }
}

Invoke-TestSuite -Name 'TypeScript' -Command 'npm --prefix .\typescript test' -Parser {
    param($text)
    $pass = 0
    $fail = 0
    if ($text -match 'Tests:\s*(\d+)\s+failed,\s*(\d+)\s+passed') {
        $fail = [int]$Matches[1]
        $pass = [int]$Matches[2]
    } elseif ($text -match 'Tests:\s*(\d+)\s+passed') {
        $pass = [int]$Matches[1]
        $fail = 0
    }
    @{ pass = $pass; fail = $fail }
}

$totalPass = ($results | Measure-Object -Property Pass -Sum).Sum
$totalFail = ($results | Measure-Object -Property Fail -Sum).Sum

Write-Host 'Summary:'
foreach ($r in $results) {
    Write-Host ("{0}: {1} passed, {2} failed" -f $r.Name, $r.Pass, $r.Fail)
}
Write-Host ("Total: {0} passed, {1} failed" -f $totalPass, $totalFail)

if ($hasFailure) { exit 1 }
exit 0
