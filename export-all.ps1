
# ============================================
# EXPORT FULL SOURCE CODE FOR CHATGPT
# ============================================

$Root = (Get-Location).Path
$Output = Join-Path $Root "full_sourcecode.txt"

# Các thư mục bỏ qua
$ExcludeDirs = @(
    ".git",
    "node_modules",
    "dist",
    "build",
    ".next",
    ".nuxt",
    "coverage",
    "vendor",
    ".venv",
    "venv",
    "__pycache__",
    "_repo_export"
)

# Các định dạng source code và cấu hình
$Extensions = @(
    ".js", ".jsx", ".ts", ".tsx",
    ".vue", ".svelte",
    ".html", ".css", ".scss",
    ".json", ".yaml", ".yml",
    ".xml", ".toml",
    ".py", ".java", ".kt",
    ".cs", ".go", ".rs",
    ".php", ".rb",
    ".sql", ".sh", ".ps1",
    ".md", ".mdx", ".txt",
    ".graphql", ".gql",
    ".prisma", ".proto"
)

# Các file đặc biệt
$SpecialFiles = @(
    "Dockerfile",
    "Makefile",
    "README",
    "LICENSE",
    ".gitignore",
    ".dockerignore",
    ".editorconfig",
    ".npmrc",
    ".nvmrc"
)

# Loại bỏ file nhạy cảm
$SensitivePattern = '(?i)(^\.env($|\.)|secret|credential|id_rsa|id_ed25519|\.pem$|\.key$|\.p12$|\.pfx$|service-account)'

# Giới hạn kích thước file
$MaxFileSize = 150KB
$Utf8 = New-Object System.Text.UTF8Encoding($false)

# Xóa file cũ
if (Test-Path $Output) {
    Remove-Item $Output
}

# Tiêu đề
$Header = @"
==================================================
PROJECT: APARTMENT MANAGEMENT
FULL SOURCE CODE EXPORT
ROOT: $Root
EXPORTED: $(Get-Date)
==================================================

"@

[System.IO.File]::WriteAllText(
    $Output,
    $Header,
    $Utf8
)

$Files = Get-ChildItem -LiteralPath $Root -Recurse -File -Force

$Included = 0
$Skipped = 0

foreach ($File in $Files) {

    # Không đọc chính file output và script
    if ($File.FullName -eq $Output) {
        continue
    }

    if ($File.Name -eq "export-all.ps1") {
        continue
    }

    $Relative = $File.FullName.Substring(
        $Root.Length
    ).TrimStart('\', '/')

    # Loại bỏ thư mục
    $Segments = $Relative -split '[\\/]'

    if ($Segments | Where-Object {
        $ExcludeDirs -contains $_
    }) {
        $Skipped++
        continue
    }

    # Loại bỏ file nhạy cảm
    if ($File.Name -match $SensitivePattern) {
        $Skipped++
        continue
    }

    # Loại bỏ file quá lớn
    if ($File.Length -gt $MaxFileSize) {
        $Skipped++
        continue
    }

    # Kiểm tra định dạng
    if (
        $Extensions -notcontains $File.Extension.ToLowerInvariant() -and
        $SpecialFiles -notcontains $File.Name
    ) {
        $Skipped++
        continue
    }

    try {
        $Content = [System.IO.File]::ReadAllText(
            $File.FullName
        )

        # Chèn nội dung vào file tổng hợp
        $Section = @"

==================================================
FILE: $Relative
==================================================

$Content

"@

        [System.IO.File]::AppendAllText(
            $Output,
            $Section,
            $Utf8
        )

        $Included++
        Write-Host "[OK] $Relative" -ForegroundColor Green
    }
    catch {
        $Skipped++
        Write-Host "[SKIP] $Relative" -ForegroundColor Yellow
    }
}

Write-Host ""
Write-Host "========== EXPORT COMPLETED =========="
Write-Host "Included: $Included files"
Write-Host "Skipped: $Skipped files"
Write-Host "Output: $Output"
Write-Host "======================================="
