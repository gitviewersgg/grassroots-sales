# 基层异网营销助手

> 专为基层电信运营商一线营销人员打造的移动端营销工作台

## 🚀 快速开始

### 本地开发

```bash
# 安装依赖
npm install

# 启动开发服务器
npm run dev

# 构建生产版本
npm run build
```

### 部署到 Vercel

#### 方式一：通过 Vercel CLI（推荐）

1. 安装 Vercel CLI
```bash
npm install -g vercel
```

2. 登录 Vercel
```bash
vercel login
```

3. 部署项目
```bash
cd /Users/lvgf/Downloads/myapp
vercel
```

首次部署时会问：
- Set up and deploy? → **Y**
- Which scope? → 选择你的账号
- Link to existing project? → **N**
- What's your project's name? → 输入项目名（如 grassroots-sales）
- In which directory is your code located? → **.**

4. 生产部署
```bash
vercel --prod
```

#### 方式二：通过 Vercel 网页导入

1. 将项目推送到 GitHub
```bash
git init
git add .
git commit -m "Initial commit"
git remote add origin <你的GitHub仓库地址>
git push -u origin main
```

2. 访问 [vercel.com](https://vercel.com)，登录后点击 "Import Project"
3. 选择你的 GitHub 仓库
4. Vercel 会自动检测为 Vite 项目，点击 "Deploy"

## 📱 功能特性

- **📊 数据看板** - 今日营销数据实时展示
- **📋 异网用户收集** - 快速录入竞品用户信息
- **🤖 AI 营销建议** - 智能分析与话术生成
- **💬 企业微信私域** - 企微加粉与分层运营
- **📅 到期用户管理** - 宽带到期用户自动提醒
- **🚀 网络测速诊断** - 一键测速对比工具
- **📝 日报自动生成** - AI 生成日常汇报内容

## 🛠️ 技术栈

- **React 18** - UI 框架
- **Vite** - 构建工具
- **LocalStorage** - 本地数据持久化
- **Claude API** - AI 能力（需配置 API Key）

## ⚙️ 配置

### Claude API

如需使用 AI 功能，需要在 `src/App.jsx` 中配置 Claude API Key：

```javascript
// 在 callClaude 函数中添加 API Key
headers: { 
  "Content-Type": "application/json",
  "x-api-key": "你的API Key",
  "anthropic-version": "2023-06-01"
}
```

或使用环境变量（推荐）：

1. 在 Vercel 项目设置中添加环境变量 `VITE_CLAUDE_API_KEY`
2. 修改代码读取环境变量：
```javascript
const apiKey = import.meta.env.VITE_CLAUDE_API_KEY
```

## 📦 项目结构

```
myapp/
├── src/
│   ├── App.jsx          # 主应用组件
│   └── main.jsx         # 应用入口
├── index.html           # HTML 模板
├── package.json         # 项目依赖
├── vite.config.js       # Vite 配置
├── vercel.json          # Vercel 部署配置
└── README.md            # 项目文档
```

## 🌐 访问地址

部署成功后，Vercel 会提供：
- **预览地址**：`https://your-project-name.vercel.app`
- **生产地址**：`https://your-domain.com`（可自定义域名）

## 📝 开发说明

- 数据存储在浏览器 LocalStorage 中
- AI 功能依赖 Claude API（需自行配置）
- 移动端优先设计，响应式布局
- 支持 PWA 离线使用（需额外配置 Service Worker）

## 🔒 隐私说明

- 所有用户数据存储在本地浏览器，不上传服务器
- AI 分析内容会发送到 Claude API（请遵循数据安全规范）

## 📄 License

MIT
