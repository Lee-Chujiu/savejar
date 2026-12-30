@echo off
cd /d "%~dp0"
echo 正在启动 SaveJar 攒罐电脑预览台...
echo 启动后会自动打开浏览器，按 Ctrl+C 可停止预览。
start "" http://localhost:8081
npm run web
