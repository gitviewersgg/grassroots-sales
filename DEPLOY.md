# 部署指南

## 📋 准备工作

你的项目已经准备好部署！所有必要文件都已创建：

✅ `package.json` - 项目依赖配置  
✅ `vite.config.js` - Vite 构建配置  
✅ `vercel.json` - Vercel 部署配置  
✅ `src/App.jsx` - 主应用（已修复存储API）  
✅ `.gitignore` - Git 忽略文件  
✅ Git 仓库已初始化

---

## 🚀 方式一：Vercel CLI 部署（最快）

### 1. 安装并登录

```bash
# 使用 npx（无需全局安装）
npx vercel login
```

会打开浏览器让你登录 Vercel（支持 GitHub/GitLab/Bitbucket/Email）

### 2. 部署项目

```bash
cd /Users/lvgf/Downloads/myapp
npx vercel
```

**首次部署交互问答：**

```
Set up and deploy "~/Downloads/myapp"? [Y/n] 
→ 输入 Y

Which scope do you want to deploy to? 
→ 选择你的账号

Link to existing project? [y/N] 
→ 输入 N（首次部署）

What's your project's name? 
→ grassroots-sales（或其他你喜欢的名字）

In which directory is your code located? 
→ 直接回车（当前目录）
```

等待 1-2 分钟，部署完成后会显示：

```
✅  Preview: https://grassroots-sales-xxxxx.vercel.app
```

### 3. 部署到生产环境

```bash
npx vercel --prod
```

生产地址会是：`https://grassroots-sales.vercel.app`

---

## 🌐 方式二：通过 Vercel 网页部署（推荐新手）

### 1. 创建 GitHub 仓库

访问 https://github.com/new 创建新仓库，例如命名为 `grassroots-sales`

### 2. 推送代码到 GitHub

```bash
cd /Users/lvgf/Downloads/myapp

# 设置远程仓库（替换成你的 GitHub 用户名）
git remote add origin https://github.com/你的用户名/grassroots-sales.git

# 推送代码
git push -u origin main
```

如果要求输入用户名密码，现在 GitHub 需要用 Personal Access Token：
1. 访问 https://github.com/settings/tokens
2. 点击 "Generate new token (classic)"
3. 勾选 `repo` 权限
4. 生成后复制 token，作为密码使用

### 3. 在 Vercel 导入项目

1. 访问 https://vercel.com
2. 点击 **"Add New..."** → **"Project"**
3. 选择 **"Import Git Repository"**
4. 找到你的 `grassroots-sales` 仓库，点击 **"Import"**
5. Vercel 会自动检测为 Vite 项目，配置如下：
   - Framework Preset: **Vite**
   - Build Command: `npm run build`
   - Output Directory: `dist`
   - Install Command: `npm install`
6. 点击 **"Deploy"**

等待 1-2 分钟，部署成功！

---

## ⚙️ 配置 Claude API（可选）

如果你有 Claude API Key，可以启用 AI 功能：

### 在 Vercel 添加环境变量

1. 进入 Vercel 项目 → **Settings** → **Environment Variables**
2. 添加变量：
   - Key: `VITE_CLAUDE_API_KEY`
   - Value: `你的 Claude API Key`
   - Environment: Production + Preview + Development
3. 保存后重新部署

### 修改代码读取环境变量

编辑 `src/App.jsx`，找到 `callClaude` 函数，修改为：

```javascript
async function callClaude(prompt, systemPrompt = "") {
  const apiKey = import.meta.env.VITE_CLAUDE_API_KEY;
  
  if (!apiKey) {
    return "⚠️ 未配置 Claude API Key，AI 功能暂不可用";
  }
  
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { 
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01"
    },
    body: JSON.stringify({
      model: "claude-sonnet-4-20250514",
      max_tokens: 1000,
      system: systemPrompt || "你是一名资深基层电信运营商一线营销顾问...",
      messages: [{ role: "user", content: prompt }]
    })
  });
  const data = await res.json();
  return data.content?.[0]?.text || "AI暂时无法响应，请稍后重试。";
}
```

提交并推送更新：
```bash
git add src/App.jsx
git commit -m "添加环境变量支持"
git push
```

Vercel 会自动重新部署。

---

## 🎯 部署后的访问地址

**预览环境（每次 push 自动部署）：**
```
https://grassroots-sales-git-main-你的用户名.vercel.app
```

**生产环境：**
```
https://grassroots-sales.vercel.app
```

**自定义域名（可选）：**
在 Vercel 项目设置中添加你的域名，如：
```
https://sales.yourdomain.com
```

---

## 📱 测试部署

访问你的 Vercel 地址，应该能看到完整的应用界面。

移动端测试：
1. 用手机浏览器打开部署地址
2. 点击"添加到主屏幕"（iOS Safari / Android Chrome）
3. 作为 App 使用

---

## 🔧 常见问题

### Q: 部署成功但页面空白？
A: 检查浏览器控制台是否有错误，通常是 API 调用问题

### Q: AI 功能不可用？
A: 确认已配置 `VITE_CLAUDE_API_KEY` 环境变量，并重新部署

### Q: 如何更新已部署的应用？
A: 
```bash
# 修改代码后
git add .
git commit -m "更新说明"
git push
# Vercel 会自动重新部署
```

### Q: 如何回滚到之前的版本？
A: 在 Vercel Dashboard → Deployments 中找到之前的版本，点击 "Promote to Production"

---

## 📊 监控与分析

Vercel 提供免费的：
- **Analytics** - 访问量统计
- **Speed Insights** - 性能监控
- **Logs** - 运行日志

在项目 Dashboard 中查看。

---

## 🎉 完成！

现在你可以：
1. 分享部署链接给团队成员使用
2. 在 Vercel Dashboard 查看访问数据
3. 继续开发新功能并自动部署

有问题随时问我！
