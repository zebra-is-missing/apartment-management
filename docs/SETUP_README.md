# Apartment Management – Windows setup

## Purpose

`setup.ps1` checks or installs **WSL 2, Docker Desktop, JDK 17, Node.js LTS and Git**; installs React packages, compiles the Gradle backend, then starts **MySQL in Docker** using `compose.yaml` and `database/schema.sql` if the Docker Engine and `.env` are ready.

**It does not install MySQL Server directly on Windows, remove existing databases, remove Docker volumes, or automatically alter BIOS/UEFI settings.**

## Files in repository

```text
apartment-management/
├── setup.ps1
├── compose.yaml
├── .env.example
├── .gitignore
├── database/schema.sql
├── backend/
├── frontend/
└── docs/SETUP_README.md
```

## Run

Open PowerShell in the repository root and review `setup.ps1` before running:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\setup.ps1
```

On a fresh Windows machine, Windows features / WSL may require an **Administrator** PowerShell and a **restart**. Rerun `setup.ps1` after restart. Docker Desktop may request an interactive install and first launch. Select **WSL 2 / Linux containers**; installing Ubuntu is not required for Docker Desktop.

In case virtualization is disabled, enable Intel VT-x / VMX or AMD SVM in BIOS/UEFI. Verify Windows Virtual Machine Platform is enabled. See [Microsoft WSL instructions](https://learn.microsoft.com/windows/wsl/install) and [Docker Desktop for Windows](https://docs.docker.com/desktop/setup/install/windows-install/).

## Configure `.env`

Keep `.env` local (do **not** commit it). Copy `.env.example` to `.env` and set a **strong** `MYSQL_ROOT_PASSWORD` before running setup again. Verify `.gitignore` excludes `.env`.

The password is used **only at first initialization** of an empty MySQL volume. Changing `.env` later will not update an existing MySQL user's password.

## MySQL and application

The expected `compose.yaml` exposes MySQL as `localhost:3307` on Windows, and the expected database is `apartment_management`. The SQL initializer runs only on an **empty** Docker data volume.

```powershell
docker compose ps
docker compose logs mysql
```

Set in `backend/src/main/resources/application.properties`:

```properties
spring.datasource.url=jdbc:mysql://localhost:3307/apartment_management
spring.datasource.username=${DB_USERNAME:root}
spring.datasource.password=${DB_PASSWORD}
spring.jpa.hibernate.ddl-auto=validate
```

Set `DB_PASSWORD` in the backend terminal (prefer secure input) and run `./gradlew.bat bootRun`. Run Frontend with `npm.cmd run dev` from `frontend`.

**Do not use `docker compose down -v` unless you intend to delete all MySQL data stored in the project volume.**
