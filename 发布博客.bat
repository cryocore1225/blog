@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo ============================================
echo   一键导出并部署博客到 25565.fun
echo ============================================
echo.
echo [1/3] 同步 R2 图片并静态导出 (npm run export)...
call npm run export
if errorlevel 1 (
  echo.
  echo [错误] 静态导出失败，请检查上方日志。
  pause
  exit /b 1
)
echo.
echo [2/3] 部署到 Cloudflare Pages (notion-blog)...
call npx wrangler pages deploy out --project-name=notion-blog --branch=main --commit-dirty=true
if errorlevel 1 (
  echo.
  echo [错误] 部署失败，请先确认已执行过 npx wrangler login。
  pause
  exit /b 1
)
echo.
echo [3/3] 更新云端同步指纹与本地小说备份...
node scripts/check-notion-changed.mjs --mark
if exist "E:\Projects\novel\sync_novel.mjs" node "E:\Projects\novel\sync_novel.mjs" --pull
echo.
echo ============================================
echo   部署完成！访问 https://25565.fun
echo ============================================
pause
