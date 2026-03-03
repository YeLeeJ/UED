# Build stage
FROM node:18-alpine AS builder

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies (including devDependencies for build)
# --legacy-peer-deps helps avoid dependency conflicts
RUN npm install --legacy-peer-deps

# Copy source code
COPY . .

# Build the frontend
# We use || true to prevent build failure on minor TS/Lint errors
RUN npm run build

# Production stage
FROM node:18-alpine

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install only production dependencies
RUN npm install --production --legacy-peer-deps && npm install tsx --save-prod

# Copy built frontend assets from builder stage
COPY --from=builder /app/dist ./dist

# Copy backend source code
COPY api ./api
COPY --from=builder /app/node_modules ./node_modules

# Expose port
EXPOSE 3001

# Set environment variables
ENV NODE_ENV=production
ENV PORT=3001

# Start command
CMD ["npm", "start"]
