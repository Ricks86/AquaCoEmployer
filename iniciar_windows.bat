@echo off
chcp 65001 >nul
setlocal enabledelayedexpansion

echo ============================================================
echo   AquaChile - Sistema de Evaluacion Psicolaboral (SAC)
echo   Iniciador para Windows
echo ============================================================
echo.

:: 1. Verificar instalacion de Java
where java >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR CRITICO] Java no esta instalado o no se encuentra en el PATH.
    echo.
    echo Para ejecutar este proyecto necesitas Java 21 (JDK 21).
    echo Puedes descargarlo gratis desde:
    echo https://adoptium.net/temurin/releases/?version=21
    echo.
    pause
    exit /b 1
)

echo [OK] Java detectado:
java -version 2>&1 | findstr /i "version"
echo.

:: 2. Configurar ruta de la Wallet de Oracle
if exist "%~dp0backend\wallet\cwallet.sso" (
    set "TNS_ADMIN=%~dp0backend\wallet"
    echo [OK] Wallet de Oracle detectada en: !TNS_ADMIN!
) else (
    echo [AVISO] No se detecto la Wallet en 'backend\wallet'.
    echo Si la conexion falla, copia los archivos de la Wallet en 'backend\wallet\'
    echo o define la variable de entorno TNS_ADMIN con su ubicacion.
)
echo.

:: 3. Opcion de Frontend de Desarrollo (si tiene Node.js)
where npm >nul 2>nul
if %ERRORLEVEL% EQU 0 (
    echo [INFO] Node.js detectado. Iniciando servidor de desarrollo Frontend (Vite)...
    start "Frontend React (Vite)" cmd /k "cd /d ""%~dp0formulario-entrevistas"" && npm run dev"
) else (
    echo [INFO] Node.js no instalado. Se usara el Frontend compilado integrado en Spring Boot.
)

:: 4. Iniciar Backend Spring Boot
echo.
echo -> Iniciando Backend Spring Boot...
echo -> La aplicacion estara disponible en: http://localhost:8080
echo.

cd /d "%~dp0backend"

:: Intentar con Maven Wrapper (no requiere instalar Maven)
if exist "mvnw.cmd" (
    call mvnw.cmd spring-boot:run
) else (
    where mvn >nul 2>nul
    if %ERRORLEVEL% EQU 0 (
        call mvn spring-boot:run
    ) else (
        if exist "target\demo-0.0.1-SNAPSHOT.jar" (
            java -jar target\demo-0.0.1-SNAPSHOT.jar
        ) else (
            echo [ERROR] No se encontro 'mvnw.cmd' ni Maven instalado.
            pause
            exit /b 1
        )
    )
)

pause
