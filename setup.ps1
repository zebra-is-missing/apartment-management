# Apartment Management - Windows 11 development bootstrap
# From repository root:
# powershell -NoProfile -ExecutionPolicy Bypass -File .\setup.ps1
# Review script before running. Does not remove any local databases or Docker volumes.
$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot

function Info([string]$Message) { Write-Host "[OK] $Message" -ForegroundColor Cyan }
function Action([string]$Message) { Write-Host "[ACTION] $Message" -ForegroundColor Yellow }
function Problem([string]$Message) { Write-Host "[ERROR] $Message" -ForegroundColor Red }
function HasCommand([string]$Name) { return [bool](Get-Command $Name -ErrorAction SilentlyContinue) }
function IsAdmin {
    $identity = [Security.Principal.WindowsIdentity]::GetCurrent()
    $principal = [Security.Principal.WindowsPrincipal]::new($identity)
    return $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
}
function InstallIfMissing([string]$Id, [string]$Label, [scriptblock]$AlreadyPresent) {
    if (& $AlreadyPresent) { Info "${Label}: available"; return }
    Action "$Label missing. Trying winget ($Id)..."
    if (-not (HasCommand 'winget')) { Action 'winget missing. Install App Installer and rerun.'; return }
    & winget install --id $Id --exact --source winget --accept-source-agreements --accept-package-agreements
    if ($LASTEXITCODE -ne 0) { Action "Please install $Label manually and rerun this script." }
}

Info "Project: $PSScriptRoot"

# 1. WSL 2 prerequisites; requires administrative privileges and possibly a reboot.
try {
    $feature = Get-WindowsOptionalFeature -Online -FeatureName VirtualMachinePlatform -ErrorAction Stop
} catch {
    Action 'Unable to check VirtualMachinePlatform without elevation. Open PowerShell as Administrator, then rerun setup.ps1.'
    exit 0
}
if ($feature.State -ne 'Enabled') {
    if (IsAdmin) {
        Action 'Enabling Virtual Machine Platform; Windows restart may be required.'
        & dism.exe /online /enable-feature /featurename:VirtualMachinePlatform /all /norestart
        if ($LASTEXITCODE -ne 0) { Problem 'Failed to enable VirtualMachinePlatform.'; exit 1 }
        Action 'Restart Windows, then rerun setup.ps1.'
        exit 0
    } else {
        Action 'VirtualMachinePlatform is not enabled. Run PowerShell as Administrator:'
        Write-Host '  dism.exe /online /enable-feature /featurename:VirtualMachinePlatform /all /norestart'
        Action 'Restart Windows, then rerun setup.ps1.'
        exit 0
    }
}
Info 'VirtualMachinePlatform enabled.'
try {
    $cpu = Get-CimInstance Win32_Processor | Select-Object -First 1
    $system = Get-CimInstance Win32_ComputerSystem

    if (($cpu.VirtualizationFirmwareEnabled -eq $false) -and
        ($system.HypervisorPresent -ne $true)) {
        Action 'Hardware virtualization appears disabled. Enable Intel VT-x/VMX or AMD SVM in BIOS/UEFI, restart, then rerun.'
        exit 0
    }

    Info 'Hardware virtualization / Windows Hypervisor detected.'
} catch {
    Action 'Unable to verify virtualization status. Check Task Manager > Performance > CPU.'
}

if (-not (HasCommand 'wsl.exe')) {
    if (IsAdmin) {
        Action 'Installing WSL without Ubuntu distribution...'
        & wsl.exe --install --no-distribution
        Action 'Restart Windows, then rerun setup.ps1.'
    } else {
        Action 'WSL missing. Run PowerShell as Administrator: wsl --install --no-distribution ; restart.'
    }
    exit 0
}
$null = (& wsl.exe --version 2>&1 | Out-String)
if ($LASTEXITCODE -ne 0) {
    Action 'WSL needs installation/repair. Run as Administrator: wsl --install --no-distribution'
    Action 'If corrupted, use the official WSL MSI from https://github.com/microsoft/WSL/releases'
    exit 0
}
Info 'WSL installed (no Ubuntu distribution required for Docker Desktop).'

# 2. Developer tools. Existing non-17 Java is OK; locate JDK 17 explicitly.
InstallIfMissing 'EclipseAdoptium.Temurin.17.JDK' 'Temurin JDK 17' {
    $roots = @("$env:LOCALAPPDATA\Programs\Eclipse Adoptium", "$env:ProgramFiles\Eclipse Adoptium")
    foreach ($root in $roots) {
        if (Test-Path $root) {
            if (Get-ChildItem $root -Directory -ErrorAction SilentlyContinue | Where-Object { $_.Name -match '^jdk-17' -and (Test-Path (Join-Path $_.FullName 'bin\javac.exe')) }) { return $true }
        }
    }
    return $false
}
InstallIfMissing 'OpenJS.NodeJS.LTS' 'Node.js LTS' { (HasCommand 'npm.cmd') -or (Test-Path "$env:ProgramFiles\nodejs\npm.cmd") }
InstallIfMissing 'Git.Git' 'Git' { HasCommand 'git.exe' }
# Intentionally DO NOT install Oracle.MySQL; Docker Compose runs MySQL Server.
InstallIfMissing 'Docker.DockerDesktop' 'Docker Desktop' {
    (HasCommand 'docker.exe') -or (Test-Path "$env:LOCALAPPDATA\Programs\DockerDesktop\Docker Desktop.exe") -or (Test-Path "$env:ProgramFiles\Docker\Docker\Docker Desktop.exe")
}

# 3. Locate Java 17 in this session.
$jdk = $null
$jdkRoots = @("$env:LOCALAPPDATA\Programs\Eclipse Adoptium", "$env:ProgramFiles\Eclipse Adoptium")
foreach ($root in $jdkRoots) {
    if (Test-Path $root) {
        $jdk = Get-ChildItem $root -Directory | Where-Object { $_.Name -match '^jdk-17' -and (Test-Path (Join-Path $_.FullName 'bin\javac.exe')) } | Select-Object -First 1
        if ($jdk) { break }
    }
}
if ($jdk) {
    $env:JAVA_HOME = $jdk.FullName
    $env:Path = "$env:JAVA_HOME\bin;$env:Path"
    Info "Using JDK 17: $env:JAVA_HOME"
} else { Action 'Cannot locate JDK 17 yet. Restart terminal after installation, then rerun setup.' }
$nodePath = "$env:ProgramFiles\nodejs"
if (-not (HasCommand 'npm.cmd') -and (Test-Path "$nodePath\npm.cmd")) { $env:Path = "$nodePath;$env:Path" }

# 4. Frontend dependencies.
if (Test-Path 'frontend\package.json') {
    if (HasCommand 'npm.cmd') {
        Push-Location 'frontend'
        try {
            Info 'Installing frontend packages...'
            if (Test-Path 'package-lock.json') { & npm.cmd ci } else { & npm.cmd install }
            if ($LASTEXITCODE -ne 0) { throw 'npm installation failed.' }
        } finally { Pop-Location }
    } else { Action 'npm.cmd unavailable. Reopen PowerShell and rerun.' }
} else { Action 'frontend/package.json not found.' }

# 5. Compile backend with wrapper (no DB-dependent tests).
if ((Test-Path 'backend\gradlew.bat') -and $jdk) {
    Push-Location 'backend'
    try {
        Info 'Compiling backend...'
        & .\gradlew.bat classes
        if ($LASTEXITCODE -ne 0) { throw 'Gradle compilation failed.' }
    } finally { Pop-Location }
} else { Action 'Backend wrapper or JDK 17 unavailable.' }

# 6. Docker MySQL startup: only if Docker Engine is running and .env already exists.
if (-not (HasCommand 'docker.exe')) {
    Action 'Docker CLI unavailable in this terminal. Open Docker Desktop, restart terminal, rerun setup.'
    exit 0
}
& docker info --format '{{.ServerVersion}}' 1>$null 2>$null
if ($LASTEXITCODE -ne 0) {
    Action 'Docker Desktop installed but engine not running. Start Docker Desktop (WSL 2 / Linux containers), then rerun setup.'
    exit 0
}
Info 'Docker Engine is running.'
if (-not (Test-Path 'compose.yaml')) { Action 'compose.yaml missing: cannot start MySQL.'; exit 0 }
if (-not (Test-Path 'database\schema.sql')) { Action 'database/schema.sql missing: cannot initialize MySQL.'; exit 0 }
if (-not (Test-Path '.env')) {
    if (Test-Path '.env.example') { Copy-Item '.env.example' '.env'; Action 'Created .env from .env.example. Set a STRONG MYSQL_ROOT_PASSWORD before continuing.' }
    else { Action 'Create .env with MYSQL_ROOT_PASSWORD=<your password> before continuing.' }
    exit 0
}
$envFile = Get-Content '.env' -ErrorAction Stop
$passwordLine = $envFile | Where-Object { $_ -match '^\s*MYSQL_ROOT_PASSWORD\s*=' } | Select-Object -Last 1
$passwordValue = if ($passwordLine) { ($passwordLine -split '=', 2)[1].Trim().Trim('"').Trim("'") } else { '' }
if (-not $passwordValue -or $passwordValue -in @('change_me','your_password_here','replace_with_your_password','123456')) {
    Action 'Set a non-placeholder MYSQL_ROOT_PASSWORD in .env. MySQL initialization will not start yet.'
    exit 0
}
Info 'Starting MySQL from compose.yaml. schema.sql runs only on first initialization of an EMPTY data volume.'
& docker compose up -d mysql
if ($LASTEXITCODE -ne 0) { throw 'Docker Compose startup failed. Check docker compose logs mysql.' }
& docker compose ps
Info 'MySQL Docker startup requested. Spring Boot on Windows should use jdbc:mysql://localhost:3307/apartment_management.'
Action 'For Spring Boot, set DB_USERNAME=root and DB_PASSWORD to the MYSQL_ROOT_PASSWORD from .env in your own terminal.'
Info 'Frontend command: cd frontend; npm.cmd run dev'
Info 'Backend command: cd backend; .\gradlew.bat bootRun'
