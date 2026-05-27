#!/bin/bash

echo "🚀 开始部署到 Vercel..."
echo ""

# 检查是否在正确的目录
if [ ! -f "package.json" ]; then
    echo "❌ 错误：请在项目根目录运行此脚本"
    exit 1
fi

# 检查是否有未提交的更改
if [ -n "$(git status --porcelain)" ]; then
    echo "📝 检测到未提交的更改，正在提交..."
    git add .
    echo "请输入提交说明（直接回车使用默认）："
    read commit_msg
    if [ -z "$commit_msg" ]; then
        commit_msg="更新部署 $(date '+%Y-%m-%d %H:%M:%S')"
    fi
    git commit -m "$commit_msg"
    echo "✅ 更改已提交"
    echo ""
fi

# 询问部署类型
echo "请选择部署类型："
echo "1) 预览部署（默认）"
echo "2) 生产部署"
read -p "请输入数字 [1]: " deploy_type
deploy_type=${deploy_type:-1}

echo ""
echo "🔨 正在部署..."

if [ "$deploy_type" = "2" ]; then
    npx vercel --prod
else
    npx vercel
fi

echo ""
echo "✅ 部署完成！"
echo ""
echo "📱 访问你的应用："
echo "   生产环境: https://grassroots-sales.vercel.app"
echo "   查看所有部署: https://vercel.com/dashboard"
