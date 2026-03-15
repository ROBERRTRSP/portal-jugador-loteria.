@echo off
title Abrir puertos en el Firewall (8765, 8080, 3000)
echo.
echo Permite que otros dispositivos de tu red accedan a la app.
echo Ejecuta con clic derecho - Ejecutar como administrador
echo.
powershell -Command "New-NetFirewallRule -DisplayName 'Vite Dev 8765' -Direction Inbound -LocalPort 8765 -Protocol TCP -Action Allow -ErrorAction SilentlyContinue; New-NetFirewallRule -DisplayName 'Vite Dev 8080' -Direction Inbound -LocalPort 8080 -Protocol TCP -Action Allow -ErrorAction SilentlyContinue; New-NetFirewallRule -DisplayName 'Vite Dev 3000' -Direction Inbound -LocalPort 3000 -Protocol TCP -Action Allow -ErrorAction SilentlyContinue; Write-Host 'Listo. Puertos 8765, 8080 y 3000 permitidos.' -ForegroundColor Green"
echo.
pause
