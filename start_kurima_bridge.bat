@echo off
chcp 65001 >nul
title MOAI POS リアルタイムクリマフォルダ同期ブリッジ
cd /d "%~dp0"
echo ============================================================
echo   MOAI POS リアルタイム・クリマフォルダ同期ブリッジ起動中...
echo   http://127.0.0.1:3849
echo   このウィンドウを開いておくと、images\kurima に入れた画像が
echo   POSのお品書き画像管理に0.1秒で自動反映されます！
echo ============================================================
node scripts\watch_master.js
pause
