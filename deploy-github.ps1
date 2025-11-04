# GitHub Pages 自动部署脚本 (PowerShell)
# 使用方法: .\deploy-github.ps1

Write-Host "🚀 开始部署到 GitHub Pages..." -ForegroundColor Cyan

# 1. 构建项目
Write-Host "📦 正在构建项目..." -ForegroundColor Yellow
pnpm build

# 2. 检查 dist 目录是否存在
if (-not (Test-Path "dist")) {
    Write-Host "❌ 错误: dist 目录不存在，构建失败！" -ForegroundColor Red
    exit 1
}

Write-Host "✅ 构建完成！" -ForegroundColor Green

# 3. 询问部署方式
Write-Host ""
Write-Host "请选择部署方式:" -ForegroundColor Cyan
Write-Host "1) 推送到 gh-pages 分支（推荐）"
Write-Host "2) 仅显示部署说明"
$choice = Read-Host "请输入选项 (1/2)"

switch ($choice) {
    "1" {
        Write-Host ""
        Write-Host "📤 正在推送到 gh-pages 分支..." -ForegroundColor Yellow
        
        # 保存当前分支
        $currentBranch = git branch --show-current
        
        # 检查 gh-pages 分支是否存在
        $branchExists = git show-ref --verify --quiet refs/heads/gh-pages 2>$null
        
        if ($branchExists) {
            git checkout gh-pages
            git rm -rf . --ignore-unmatch
        } else {
            git checkout --orphan gh-pages
            git rm -rf . --ignore-unmatch
        }
        
        # 复制 dist 目录内容到根目录
        Copy-Item -Path "dist\*" -Destination "." -Recurse -Force
        
        # 如果有 .gitignore，复制它
        if (Test-Path "dist\.gitignore") {
            Copy-Item -Path "dist\.gitignore" -Destination "." -Force
        }
        
        # 添加所有文件
        git add .
        
        # 提交
        $date = Get-Date -Format "yyyy-MM-dd HH:mm:ss"
        git commit -m "部署到 GitHub Pages - $date" 2>$null
        
        # 推送到远程
        git push -u origin gh-pages --force
        
        # 切换回原分支
        git checkout $currentBranch
        
        Write-Host ""
        Write-Host "✅ 部署完成！" -ForegroundColor Green
        Write-Host ""
        Write-Host "📝 下一步：" -ForegroundColor Cyan
        Write-Host "1. 前往 GitHub 仓库：https://github.com/zhangxinyong12/NCE"
        Write-Host "2. 进入 'Settings' → 'Pages'"
        Write-Host "3. Source 选择：Deploy from a branch"
        Write-Host "4. Branch 选择：gh-pages"
        Write-Host "5. Folder 选择：/ (root)"
        Write-Host "6. 点击 'Save'"
        Write-Host ""
        Write-Host "🌐 部署后的访问地址：" -ForegroundColor Green
        Write-Host "https://zhangxinyong12.github.io/NCE/" -ForegroundColor Yellow
    }
    "2" {
        Write-Host ""
        Write-Host "📝 手动部署步骤：" -ForegroundColor Cyan
        Write-Host ""
        Write-Host "1. 前往 GitHub 仓库：https://github.com/zhangxinyong12/NCE"
        Write-Host "2. 进入 'Settings' → 'Pages'"
        Write-Host "3. Source 选择：Deploy from a branch"
        Write-Host "4. Branch 选择：gh-pages"
        Write-Host "5. Folder 选择：/ (root)"
        Write-Host "6. 点击 'Save'"
        Write-Host ""
        Write-Host "🌐 部署后的访问地址：" -ForegroundColor Green
        Write-Host "https://zhangxinyong12.github.io/NCE/" -ForegroundColor Yellow
    }
    default {
        Write-Host "❌ 无效选项" -ForegroundColor Red
        exit 1
    }
}

Write-Host ""
Write-Host "✨ 完成！" -ForegroundColor Green

