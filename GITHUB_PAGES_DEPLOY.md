# GitHub Pages 部署指南

本指南将帮助你将打包后的 `dist` 目录部署到 GitHub Pages。

## 🎯 你的仓库信息

- **GitHub 用户名**：`zhangxinyong12`
- **仓库名**：`NCE`
- **仓库地址**：`https://github.com/zhangxinyong12/NCE`
- **部署后的访问地址**：`https://zhangxinyong12.github.io/NCE/`

## 🚀 快速部署（3步搞定）

### 第 1 步：构建项目
```bash
pnpm build
```

### 第 2 步：运行部署脚本（Windows）
```powershell
.\deploy-github.ps1
```
选择选项 1（推送到 gh-pages 分支）

脚本会自动：
- ✅ 构建项目
- ✅ 创建 gh-pages 分支
- ✅ 推送文件到 GitHub

### 第 3 步：在 GitHub 网页端启用 Pages

1. **进入仓库设置**：
   - 访问：`https://github.com/zhangxinyong12/NCE`
   - 点击仓库上方的 **"Settings"** 标签

2. **找到 Pages 设置**：
   - 在左侧菜单中找到 **"Pages"** 选项
   - 点击进入 Pages 设置页面

3. **配置 Pages**：
   - **Source**：选择 **"Deploy from a branch"**
   - **Branch**：选择 **"gh-pages"**
   - **Folder**：选择 **"/ (root)"**
   - 点击 **"Save"** 按钮

4. **等待部署完成**：
   - GitHub 会自动开始部署
   - 等待 1-2 分钟，页面会显示部署状态
   - 部署成功后，会显示访问地址

5. **访问你的网站**：
   ```
   https://zhangxinyong12.github.io/NCE/
   ```

## 📝 详细步骤说明

### 如果脚本运行失败？

可以手动创建 gh-pages 分支：

```bash
# 1. 构建项目
pnpm build

# 2. 创建 gh-pages 分支（Windows PowerShell）
git checkout --orphan gh-pages
git rm -rf .
Copy-Item -Path "dist\*" -Destination "." -Recurse -Force
git add .
git commit -m "部署到 GitHub Pages"
git push -u origin gh-pages --force

# 3. 切换回主分支
git checkout main  # 或 master
```

### Linux/Mac 用户

```bash
# 运行部署脚本
chmod +x deploy-github.sh
./deploy-github.sh
```

## 🔄 更新部署

每次更新代码后：

1. 重新构建：
   ```bash
   pnpm build
   ```

2. 重新运行部署脚本：
   ```powershell
   .\deploy-github.ps1
   ```

3. GitHub Pages 会自动更新（需要 1-2 分钟）

## 🌐 访问地址格式

部署成功后，你的网站地址格式为：
```
https://你的用户名.github.io/仓库名/
```

你的地址：
```
https://zhangxinyong12.github.io/NCE/
```

## ⚠️ 注意事项

1. **首次部署需要时间**：通常需要 1-2 分钟才能生效
2. **仓库需要公开**：GitHub Pages 免费版需要公开仓库（或者使用 GitHub Pro）
3. **文件大小限制**：注意音频文件大小，GitHub 有仓库大小限制
4. **路径问题**：如果部署在子路径下，可能需要配置 `vite.config.js` 的 `base` 选项

## 🔧 配置 Vite base 路径（如果需要）

如果部署在子路径下（如 `用户名.github.io/仓库名/`），需要在 `vite.config.js` 中配置：

```javascript
export default defineConfig({
  base: '/NCE/', // 仓库名
  // ... 其他配置
})
```

但通常 GitHub Pages 的根路径不需要配置 base。

## 🐛 常见问题

### Q: 部署后页面显示空白？
A: 
- 打开浏览器控制台（F12）查看错误
- 确认 `dist` 目录中有 `index.html`
- 检查路径是否正确

### Q: 音频文件无法加载？
A: 
- 确认音频文件在 `dist` 目录中
- 检查文件路径是否正确
- 注意 GitHub 仓库大小限制（建议小于 1GB）

### Q: 找不到 Pages 设置？
A: 
- 确认仓库是公开的
- 确认你已经推送了 gh-pages 分支
- 刷新页面重试

### Q: 部署失败？
A: 
- 检查 GitHub Actions 是否有错误信息
- 确认仓库设置中 Pages 配置正确
- 查看仓库的 Actions 标签页查看部署日志

## 📞 需要帮助？

如果遇到问题，请检查：
1. ✅ 项目是否成功构建（`dist` 目录是否存在）
2. ✅ 代码是否已推送到 GitHub
3. ✅ gh-pages 分支是否已创建并推送
4. ✅ 仓库是否设置为公开
5. ✅ GitHub Pages 设置是否正确配置

## 🆚 GitHub Pages vs Gitee Pages

| 功能 | GitHub Pages | Gitee Pages |
|------|-------------|-------------|
| 免费托管 | ✅ | ✅ |
| 自定义域名 | ✅ | ✅ |
| HTTPS | ✅ | ✅ |
| 访问速度（国内） | ⚠️ 较慢 | ✅ 较快 |
| 访问速度（国外） | ✅ 较快 | ⚠️ 较慢 |
| 自动化部署 | ✅ | ✅ |

**GitHub Pages 的优势**：全球访问，GitHub Actions 集成更好！

