# Gitee Pages 快速开始指南

## 🎯 目标
让你的项目可以通过网址访问，就像 GitHub Pages 一样！

## ✅ Gitee Pages 是什么？
Gitee Pages 是 Gitee 提供的静态网站托管服务，类似于 GitHub Pages。可以将你的 `dist` 目录部署到互联网上，让别人通过网址访问。

## 🚀 最简单的部署方法（3步搞定）

### 第 1 步：构建项目
```bash
pnpm build
```

### 第 2 步：运行部署脚本（Windows）
```powershell
.\deploy-gitee.ps1
```
选择选项 1（推送到 gh-pages 分支）

脚本会自动：
- ✅ 构建项目
- ✅ 创建 gh-pages 分支
- ✅ 推送文件到 Gitee

### 第 3 步：在 Gitee 网页端启用 Pages

1. **进入你的仓库**：打开 `https://gitee.com/你的用户名/仓库名`

2. **找到 Pages 设置**（尝试以下方式）：
   
   **方式 A：通过服务菜单**
   - 在仓库页面右侧找到 **"服务"** 菜单
   - 点击展开，找到 **"Gitee Pages"**
   
   **方式 B：通过仓库设置**
   - 点击仓库上方的 **"设置"** 标签
   - 在左侧菜单中找到 **"Pages"** 或 **"Pages 部署"**
   
   **方式 C：直接访问（替换成你的信息）**
   ```
   https://gitee.com/你的用户名/仓库名/pages
   ```

3. **配置 Pages**：
   - **部署分支**：选择 `gh-pages`
   - **部署目录**：留空（因为文件在根目录）
   - 点击 **"启动"** 或 **"更新"**

4. **获取访问地址**：
   ```
   https://你的用户名.gitee.io/仓库名/
   ```
   例如：`https://zhangsan.gitee.io/nce-flow/`

## 📝 详细步骤说明

### 如果找不到 Pages 设置？

**可能的原因：**
1. 仓库是私有的 → 需要先设置为**公开仓库**
2. Pages 功能可能在某些仓库中不可用

**解决方法：**
1. 进入仓库 → **设置** → **基本信息** → 将仓库改为**公开**
2. 然后再尝试找到 Pages 设置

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
git commit -m "部署到 Gitee Pages"
git push -u origin gh-pages --force

# 3. 切换回主分支
git checkout main  # 或 master
```

## 🔄 更新部署

每次更新代码后：

1. 重新构建：
   ```bash
   pnpm build
   ```

2. 重新运行部署脚本：
   ```powershell
   .\deploy-gitee.ps1
   ```

3. Gitee Pages 会自动更新（需要 1-5 分钟）

## 🌐 访问地址格式

部署成功后，你的网站地址格式为：
```
https://你的用户名.gitee.io/仓库名/
```

例如：
- 用户名：`zhangsan`
- 仓库名：`nce-flow`
- 访问地址：`https://zhangsan.gitee.io/nce-flow/`

## ⚠️ 注意事项

1. **首次部署需要时间**：通常需要 1-5 分钟才能生效
2. **仓库需要公开**：Gitee Pages 可能需要公开仓库（免费用户）
3. **文件大小限制**：注意音频文件大小，Gitee Pages 可能有容量限制
4. **路径问题**：如果部署在子路径下，可能需要配置 `vite.config.js` 的 `base` 选项

## 🆚 Gitee Pages vs GitHub Pages

| 功能 | GitHub Pages | Gitee Pages |
|------|-------------|-------------|
| 免费托管 | ✅ | ✅ |
| 自定义域名 | ✅ | ✅ |
| HTTPS | ✅ | ✅ |
| 访问速度（国内） | ⚠️ 较慢 | ✅ 较快 |
| 自动化部署 | ✅ | ✅ |

**Gitee Pages 的优势**：国内访问速度更快！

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

### Q: 找不到 Pages 设置？
A: 
- 确认仓库是公开的
- 尝试刷新页面
- 使用脚本创建 gh-pages 分支后再试

## 📞 需要帮助？

如果遇到问题，请检查：
1. ✅ 项目是否成功构建（`dist` 目录是否存在）
2. ✅ 代码是否已推送到 Gitee
3. ✅ 仓库是否设置为公开
4. ✅ gh-pages 分支是否存在

