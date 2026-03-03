## 1. 架构设计

```mermaid
graph TD
    A[用户浏览器] --> B[React前端应用]
    B --> C[Node.js后端API]
    C --> D[SQLite数据库]
    C --> E[本地文件存储]
    
    subgraph "前端层"
        B
    end
    
    subgraph "后端服务层"
        C
    end
    
    subgraph "数据存储层"
        D
        E
    end
```

## 2. 技术描述

- **前端**：React@18 + Ant Design@5 + TypeScript + Vite
- **初始化工具**：vite-init
- **后端**：Node.js@18 + Express@4 + TypeScript
- **数据库**：SQLite3
- **文件存储**：本地文件系统
- **身份验证**：JWT Token + bcrypt密码加密

## 3. 路由定义

| 路由 | 用途 |
|------|------|
| /login | 登录页面，用户身份验证 |
| /dashboard | 仪表板页面，展示使用统计概览 |
| /records | AI使用记录页面，管理和查看使用记录 |
| /users | 用户管理页面，管理员创建和管理用户 |
| /profile | 个人资料页面，查看和编辑个人信息 |

## 4. API定义

### 4.1 用户认证API

**用户登录**
```
POST /api/auth/login
```

请求参数：
| 参数名 | 参数类型 | 是否必需 | 描述 |
|--------|----------|----------|------|
| username | string | 是 | 用户名 |
| password | string | 是 | 密码（明文） |

响应参数：
| 参数名 | 参数类型 | 描述 |
|--------|----------|------|
| token | string | JWT访问令牌 |
| user | object | 用户信息对象 |
| user.id | number | 用户ID |
| user.username | string | 用户名 |
| user.role | string | 用户角色（admin/user） |

示例：
```json
{
  "username": "zhangsan",
  "password": "123456"
}
```

### 4.2 AI使用记录API

**创建使用记录**
```
POST /api/records
```

请求头：
```
Authorization: Bearer <token>
```

请求参数：
| 参数名 | 参数类型 | 是否必需 | 描述 |
|--------|----------|----------|------|
| project_name | string | 是 | 项目名称 |
| ai_tool_type | string | 是 | AI工具分类 |
| screenshot | file | 否 | 截图文件 |
| description | string | 否 | 使用描述 |

**获取记录列表**
```
GET /api/records
```

请求参数：
| 参数名 | 参数类型 | 是否必需 | 描述 |
|--------|----------|----------|------|
| page | number | 否 | 页码，默认1 |
| limit | number | 否 | 每页条数，默认20 |
| user_id | number | 否 | 用户ID（管理员可查看所有） |
| start_date | string | 否 | 开始日期 |
| end_date | string | 否 | 结束日期 |

### 4.3 用户管理API（管理员）

**创建用户**
```
POST /api/users
```

请求参数：
| 参数名 | 参数类型 | 是否必需 | 描述 |
|--------|----------|----------|------|
| username | string | 是 | 用户名 |
| password | string | 是 | 初始密码 |
| role | string | 是 | 用户角色 |

**获取用户列表**
```
GET /api/users
```

## 5. 服务器架构图

```mermaid
graph TD
    A[客户端请求] --> B[路由层]
    B --> C[中间件层]
    C --> D[控制器层]
    D --> E[服务层]
    E --> F[数据访问层]
    F --> G[(SQLite数据库)]
    F --> H[文件存储]
    
    subgraph "Express服务器"
        B
        C
        D
        E
        F
    end
```

## 6. 数据模型

### 6.1 数据模型定义

```mermaid
erDiagram
    USERS ||--o{ RECORDS : creates
    USERS {
        number id PK
        string username UK
        string password_hash
        string role
        datetime created_at
        datetime updated_at
    }
    RECORDS {
        number id PK
        number user_id FK
        string project_name
        string ai_tool_type
        string screenshot_path
        string description
        datetime used_at
        datetime created_at
    }
```

### 6.2 数据定义语言

**用户表（users）**
```sql
-- 创建用户表
CREATE TABLE users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username VARCHAR(50) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) DEFAULT 'user' CHECK (role IN ('admin', 'user')),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 创建索引
CREATE INDEX idx_users_username ON users(username);
CREATE INDEX idx_users_role ON users(role);

-- 初始化管理员用户
INSERT INTO users (username, password_hash, role) 
VALUES ('admin', '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'admin');
```

**AI使用记录表（records）**
```sql
-- 创建记录表
CREATE TABLE records (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    project_name VARCHAR(100) NOT NULL,
    ai_tool_type VARCHAR(50) NOT NULL,
    screenshot_path VARCHAR(255),
    description TEXT,
    used_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
);

-- 创建索引
CREATE INDEX idx_records_user_id ON records(user_id);
CREATE INDEX idx_records_used_at ON records(used_at DESC);
CREATE INDEX idx_records_project_name ON records(project_name);
CREATE INDEX idx_records_ai_tool_type ON records(ai_tool_type);
```

### 6.3 核心依赖包

**前端依赖**
```json
{
  "dependencies": {
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "antd": "^5.12.0",
    "axios": "^1.6.0",
    "react-router-dom": "^6.20.0"
  },
  "devDependencies": {
    "@types/react": "^18.2.0",
    "@types/react-dom": "^18.2.0",
    "@vitejs/plugin-react": "^4.2.0",
    "typescript": "^5.3.0",
    "vite": "^5.0.0"
  }
}
```

**后端依赖**
```json
{
  "dependencies": {
    "express": "^4.18.0",
    "cors": "^2.8.5",
    "helmet": "^7.1.0",
    "jsonwebtoken": "^9.0.2",
    "bcrypt": "^5.1.0",
    "sqlite3": "^5.1.6",
    "multer": "^1.4.5"
  },
  "devDependencies": {
    "@types/express": "^4.17.0",
    "@types/cors": "^2.8.0",
    "@types/jsonwebtoken": "^9.0.0",
    "@types/bcrypt": "^5.0.0",
    "@types/multer": "^1.4.0",
    "typescript": "^5.3.0",
    "nodemon": "^3.0.0"
  }
}
```