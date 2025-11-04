# Gitee Pages 部署指南

本指南将帮助你将打包后的 `dist` 目录部署到 Gitee Pages。

## ⚠️ 重要提示

Gitee Pages 的位置可能在以下位置之一：

1. **仓库页面**：进入你的仓库 → 点击右侧的 **"服务"** 菜单 → 选择 **"Gitee Pages"**
2. **仓库设置**：进入仓库 → 点击 **"设置"** → 在左侧菜单中找到 **"Pages"** 或 **"Pages 部署"**
3. **仓库管理**：进入仓库 → 点击 **"管理"** → 找到 **"Pages"** 选项

如果以上位置都找不到，请使用**方法二**（gh-pages 分支）或**方法三**（直接上传文件）。

---

## 方法一：使用 Gitee Pages 服务（推荐）

### 步骤 1：构建项目

首先，确保你的项目已经构建：

```bash
pnpm build
```

构建完成后，`dist` 目录会包含所有需要部署的文件。

### 步骤 2：推送代码到 Gitee

确保你的代码已经推送到 Gitee 仓库：

```bash
git add .
git commit -m "准备部署到 Gitee Pages"
git push origin main
```

### 步骤 3：找到 Gitee Pages 设置

Gitee Pages 的位置可能在不同地方，请尝试以下步骤：

**方式 A：通过服务菜单**
1. 登录 Gitee，进入你的仓库主页
2. 在仓库页面右侧，找到 **"服务"** 或 **"Service"** 菜单
3. 点击展开，找到 **"Gitee Pages"** 选项

**方式 B：通过仓库设置**
1. 进入你的仓库
2. 点击仓库上方的 **"设置"** 或 **"Settings"** 标签
3. 在左侧菜单中找到 **"Pages"** 或 **"Pages 部署"**

**方式 C：直接访问**
如果知道仓库地址，可以直接访问：
```
https://gitee.com/你的用户名/仓库名/pages
```

### 步骤 4：配置 Gitee Pages

在 Gitee Pages 设置页面中：

1. **部署分支**：选择 `main` 或 `master`（你的主分支）
2. **部署目录**：输入 `dist`（这是构建输出目录）
3. **目录层级**：选择 `仅部署 dist 目录` 或 `部署 dist 目录的内容`
4. 点击 **"启动"** 或 **"更新"** 按钮

### 步骤 5：访问你的网站

部署完成后，Gitee 会提供一个访问地址，格式如下：
```
https://你的用户名.gitee.io/仓库名/
```

**注意**：首次部署可能需要几分钟时间生效。

---

## 方法二：使用 gh-pages 分支部署（推荐，更可靠）

如果找不到 Gitee Pages 设置，使用这个方法最简单：

### 步骤 1：构建项目

```bash
pnpm build
```

### 步骤 2：使用自动化脚本部署

**Windows 用户：**
```powershell
.\deploy-gitee.ps1
```

**Linux/Mac 用户：**
```bash
chmod +x deploy-gitee.sh
./deploy-gitee.sh
```

脚本会自动：
- 构建项目
- 创建 gh-pages 分支
- 将 dist 目录内容复制到分支根目录
- 推送到远程仓库

### 步骤 3：手动创建 gh-pages 分支（如果脚本不能用）

```bash
# 1. 构建项目
pnpm build

# 2. 保存当前分支
git checkout main  # 或 master

# 3. 创建 gh-pages 分支
git checkout --orphan gh-pages

# 4. 清空当前分支（除了 dist）
git rm -rf .

# 5. 复制 dist 目录内容到根目录
# Windows (PowerShell)
Copy-Item -Path "dist\*" -Destination "." -Recurse -Force

# Linux/Mac
cp -r dist/* .

# 6. 提交更改
git add .
git commit -m "部署到 Gitee Pages"

# 7. 推送到远程
git push -u origin gh-pages --force

# 8. 切换回主分支
git checkout main  # 或 master
```

### 步骤 4：配置 Gitee Pages（使用 gh-pages 分支）

1. 进入仓库设置（**设置** → **Pages** 或 **服务** → **Gitee Pages**）
2. **部署分支**：选择 `gh-pages`
3. **部署目录**：留空（因为文件已经在根目录）
4. 点击 **"启动"**

---

## 方法三：直接上传文件（最简单，但需要手动操作）

如果以上方法都不行，可以直接上传文件：

### 步骤 1：构建项目

```bash
pnpm build
```

### 步骤 2：压缩 dist 目录

将 `dist` 目录压缩成 zip 文件。

### 步骤 3：在 Gitee 创建新仓库或使用现有仓库

1. 创建一个新仓库（建议命名为 `仓库名-pages`）
2. 或者使用现有仓库的 `gh-pages` 分支

### 步骤 4：上传文件

1. 进入仓库的 `gh-pages` 分支（如果没有，先创建）
2. 点击 **"上传文件"** 按钮
3. 将 `dist` 目录中的所有文件上传（注意：是 dist 目录**里面**的文件，不是 dist 目录本身）
4. 提交更改

### 步骤 5：配置 Pages

在仓库设置中启用 Pages，选择 `gh-pages` 分支。

---

## 方法四：使用 Gitee Go（CI/CD 自动部署）

如果你的仓库启用了 Gitee Go，可以配置自动部署：

### 创建 `.gitee-ci.yml` 文件

在项目根目录创建 `.gitee-ci.yml`：

```yaml
image: node:18

stages:
  - build
  - deploy

build:
  stage: build
  script:
    - npm install -g pnpm
    - pnpm install
    - pnpm build
  artifacts:
    paths:
      - dist/
    expire_in: 1 hour

deploy:
  stage: deploy
  script:
    - |
      git config --global user.name "Gitee Pages"
      git config --global user.email "pages@gitee.com"
      git clone https://gitee.com/你的用户名/仓库名.git -b gh-pages deploy
      cd deploy
      rm -rf *
      cp -r ../dist/* .
      git add .
      git commit -m "自动部署: $(date)"
      git push origin gh-pages
  only:
    - main
```

然后在 Gitee Go 中启用这个 CI/CD 配置。

---

## 常见问题

### Q: 找不到 Gitee Pages 选项？
A: 
- 确认你的仓库是**公开仓库**（Gitee Pages 可能只对公开仓库开放）
- 尝试进入仓库的 **"设置"** 页面查找
- 使用**方法二**（gh-pages 分支）是最可靠的方式

### Q: 部署后页面显示空白？
A: 
- 检查浏览器控制台错误（F12）
- 确认 `dist` 目录中有 `index.html` 文件
- 如果部署在子路径下（如 `用户名.gitee.io/仓库名/`），需要在 `vite.config.js` 中配置 `base`：

```javascript
export default defineConfig({
  base: '/仓库名/', // 例如：'/nce-flow/'
  // ... 其他配置
})
```

### Q: 音频文件无法加载？
A: 
- 确认音频文件在构建时被正确复制到 `dist` 目录
- 检查音频文件的路径是否正确（应该是相对于 `dist` 根目录）

### Q: 如何更新部署？
A: 
- 方法一：重新运行 `pnpm build` 并推送代码，Gitee Pages 会自动更新
- 方法二：重新运行部署脚本 `.\deploy-gitee.ps1` 或 `./deploy-gitee.sh`

### Q: 部署需要多长时间生效？
A: 通常需要 1-5 分钟，首次部署可能需要更长时间。

---

## 推荐工作流程

1. **开发阶段**：在本地使用 `pnpm dev` 开发
2. **测试构建**：使用 `pnpm build` 和 `pnpm preview` 测试构建结果
3. **部署**：运行 `.\deploy-gitee.ps1`（Windows）或 `./deploy-gitee.sh`（Linux/Mac）
4. **访问**：等待几分钟后访问你的 Gitee Pages 地址

---

## 需要帮助？

如果遇到问题，请检查：
1. ✅ 项目是否成功构建（`dist` 目录是否存在）
2. ✅ 代码是否已推送到 Gitee
3. ✅ 仓库是否设置为公开（如果需要）
4. ✅ 浏览器控制台是否有错误信息

