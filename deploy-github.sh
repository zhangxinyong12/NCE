#!/bin/bash

# GitHub Pages 自动部署脚本
# 使用方法: ./deploy-github.sh

set -e

echo "🚀 开始部署到 GitHub Pages..."

# 1. 构建项目
echo "📦 正在构建项目..."
pnpm build

# 2. 检查 dist 目录是否存在
if [ ! -d "dist" ]; then
    echo "❌ 错误: dist 目录不存在，构建失败！"
    exit 1
fi

echo "✅ 构建完成！"

# 3. 询问部署方式
echo ""
echo "请选择部署方式:"
echo "1) 推送到 gh-pages 分支（推荐）"
echo "2) 仅显示部署说明"
read -p "请输入选项 (1/2): " choice

case $choice in
    1)
        echo ""
        echo "📤 正在推送到 gh-pages 分支..."
        
        # 保存当前分支
        CURRENT_BRANCH=$(git branch --show-current)
        
        # 创建或切换到 gh-pages 分支
        if git show-ref --verify --quiet refs/heads/gh-pages; then
            git checkout gh-pages
            git rm -rf . --ignore-unmatch
        else
            git checkout --orphan gh-pages
            git rm -rf . --ignore-unmatch
        fi
        
        # 复制 dist 目录内容到根目录
        cp -r dist/* .
        cp dist/.gitignore .gitignore 2>/dev/null || true
        
        # 添加所有文件
        git add .
        
        # 提交
        git commit -m "部署到 GitHub Pages - $(date '+%Y-%m-%d %H:%M:%S')" || echo "没有更改需要提交"
        
        # 推送到远程
        git push -u origin gh-pages --force
        
        # 切换回原分支
        git checkout $CURRENT_BRANCH
        
        echo ""
        echo "✅ 部署完成！"
        echo ""
        echo "📝 下一步："
        echo "1. 前往 GitHub 仓库：https://github.com/zhangxinyong12/NCE"
        echo "2. 进入 'Settings' → 'Pages'"
        echo "3. Source 选择：Deploy from a branch"
        echo "4. Branch 选择：gh-pages"
        echo "5. Folder 选择：/ (root)"
        echo "6. 点击 'Save'"
        echo ""
        echo "🌐 部署后的访问地址："
        echo "https://zhangxinyong12.github.io/NCE/"
        ;;
    2)
        echo ""
        echo "📝 手动部署步骤："
        echo ""
        echo "1. 前往 GitHub 仓库：https://github.com/zhangxinyong12/NCE"
        echo "2. 进入 'Settings' → 'Pages'"
        echo "3. Source 选择：Deploy from a branch"
        echo "4. Branch 选择：gh-pages"
        echo "5. Folder 选择：/ (root)"
        echo "6. 点击 'Save'"
        echo ""
        echo "🌐 部署后的访问地址："
        echo "https://zhangxinyong12.github.io/NCE/"
        ;;
    *)
        echo "❌ 无效选项"
        exit 1
        ;;
esac

echo ""
echo "✨ 完成！"

