# 使用官方 Node.js 镜像作为基础镜像
FROM node:18-alpine

# 设置工作目录
WORKDIR /app

# 复制 package.json 和 package-lock.json
COPY package*.json ./

# 安装依赖
# 注意：在生产环境中，我们使用 npm ci 以获得更可靠的安装
RUN npm install

# 复制源代码
COPY . .

# 构建前端应用
RUN npm run build

# 暴露端口
EXPOSE 3001

# 设置环境变量
ENV NODE_ENV=production
ENV PORT=3001

# 创建数据和上传目录的挂载点
VOLUME ["/app/data", "/app/uploads"]

# 启动命令
CMD ["npm", "start"]
