@echo off
title REDSHIFT // SL-09 Launcher
if exist "D:\New\RedshiftBuild\REDSHIFT.exe" (
    pushd "D:\New\RedshiftBuild"
    start "" "D:\New\RedshiftBuild\REDSHIFT.exe"
    popd
    exit /b 0
)
echo [REDSHIFT] Standalone EXE not found at D:\New\RedshiftBuild\REDSHIFT.exe
echo Opening instant browser build instead...
start "" "D:\New\redshift\index.html"
pause
