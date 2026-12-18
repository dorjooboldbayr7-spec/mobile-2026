@echo off
rem Playnex: emulator asaagaad, Expo-g ajilluulj, app-iig emulator deer neene.
cd /d "%~dp0"
set "ANDROID_HOME=%LOCALAPPDATA%\Android\Sdk"
set "PATH=%ANDROID_HOME%\platform-tools;%ANDROID_HOME%\emulator;%PATH%"

if not exist "%ANDROID_HOME%\emulator\emulator.exe" (
  echo Emulator suugaagui bn. Ehleed setup-emulator.ps1-iig ajilluul.
  pause
  exit /b 1
)

rem Tsonhiig delgetsend bagtaana (deed tal ni garahgui), jijig hemjeetei
set "AVDDIR=%USERPROFILE%\.android\avd\Playnex_Pixel.avd"
if exist "%AVDDIR%" (
  > "%AVDDIR%\emulator-user.ini" echo window.x = 1450
  >> "%AVDDIR%\emulator-user.ini" echo window.y = 20
  >> "%AVDDIR%\emulator-user.ini" echo window.scale = 0.35
)

echo [1/3] Emulator asaaj baina...
start "" "%ANDROID_HOME%\emulator\emulator.exe" -avd Playnex_Pixel -no-snapshot-load -gpu swiftshader_indirect

echo [2/3] Utas boltol huleej baina (1-2 min)...
adb wait-for-device
:boot
for /f "delims=" %%b in ('adb shell getprop sys.boot_completed 2^>nul') do set BOOT=%%b
if not "%BOOT%"=="1" (
  timeout /t 3 /nobreak >nul
  goto boot
)

echo [3/3] Expo ajilluulj baina. App emulator deer avtomataar neegdene.
npx expo start -c --android
