

# LightAdmin Server

> 轻量级后台管理系统的后端服务 —— 基于 Koa + Prisma + MySQL

[![Koa](https://img.shields.io/badge/Koa-2.x-333333?logo=koa)](https://koajs.com/)
[![Prisma](https://img.shields.io/badge/Prisma-5.x-2D3748?logo=prisma)](https://www.prisma.io/)
[![MySQL](https://img.shields.io/badge/MySQL-8.x-4479A1?logo=mysql)](https://www.mysql.com/)

---

## 📌 项目简介

LightAdmin 的后端 API 服务，提供完整的用户、权限、任务、日志、文件管理接口。  
与前端 [lightadmin-client](https://github.com/ajuexin/lightadmin-client) 配合使用。

## ✨ 主要功能

- **用户管理** – 登录、注册、信息修改、分页查询
- **角色权限** – 动态角色与权限码管理（RBAC）
- **任务调度** – 基于 `node-cron` 的定时任务，支持动态启用/禁用
- **操作日志** – 自动记录用户操作行为（IP、动作、目标等）
- **文件上传** – 存储文件并关联用户

## 🚀 快速开始

### 环境要求
- Node.js 18+
- MySQL 8.0+
- pnpm / npm

### 1. 克隆与安装
```bash
git clone https://github.com/your-username/lightadmin-server.git
cd lightadmin-server
pnpm install
```

### 2. 数据库初始化
```bash
# 请先创建数据库表并配置.env

# 同步数据库表
npx prisma db push

# 填充初始数据（权限、角色、管理员账号）
node prisma/seed.js
```

### 3. 启动
```bash
npm run dev
```