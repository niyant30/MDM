@echo off
setlocal EnableExtensions

set "SESSION_TAG=%~1"
if "%SESSION_TAG%"=="" (
    echo ==========================================
    echo   SYNC PROCESS TRACKER (ALL sqlcmd.exe)
    echo ==========================================
) else (
    echo ==========================================
    echo   SYNC PROCESS TRACKER (SESSION: %SESSION_TAG%)
    echo ==========================================
)

:menu
echo [1] Count active SQLCMD processes
echo [2] List active SQLCMD command lines
echo [0] Exit
echo.
set /p CH=Choice: 

if "%CH%"=="1" (
    if "%SESSION_TAG%"=="" (
        tasklist /FI "IMAGENAME eq sqlcmd.exe" /NH | find /i /c "sqlcmd.exe"
    ) else (
        set "COUNT=0"
        for /f "tokens=*" %%A in ('wmic process where "name='sqlcmd.exe'" get commandline ^| findstr /i /c:"/*SESSION:%SESSION_TAG%*/"') do set /a COUNT+=1
        if not defined COUNT (echo 0) else echo %COUNT%
        set "COUNT="
    )
    echo.
    pause
    cls
    goto menu
)

if "%CH%"=="2" (
    if "%SESSION_TAG%"=="" (
        tasklist /FI "IMAGENAME eq sqlcmd.exe" /V
    ) else (
        echo Showing sqlcmd lines containing SESSION:%SESSION_TAG% ...
        wmic process where "name='sqlcmd.exe'" get processid,commandline | findstr /i /c:"/*SESSION:%SESSION_TAG%*/"
    )
    echo.
    pause
    cls
    goto menu
)

if "%CH%"=="0" exit /b

cls
goto menu
