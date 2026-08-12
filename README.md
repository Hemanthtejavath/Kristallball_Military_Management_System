# 🔮 Kristallball — Military Asset Management System

An enterprise-grade full-stack application for tracking military assets (vehicles, weapons, ammunition) across multiple military bases with RBAC, audit logging, and real-time inventory calculations.

## 🏗️ Architecture

- **Frontend**: React (Vite) + Tailwind CSS v3 + Recharts + Lucide React
- **Backend**: Node.js + Express.js (ES Modules)
- **Database**: PostgreSQL
- **Auth**: JWT + Bcrypt

## 📁 Project Structure

```
├── backend/          # Express.js API server
│   ├── config/       # Database connection
│   ├── controllers/  # Business logic
│   ├── database/     # SQL schema & seed scripts
│   ├── middlewares/   # Auth, RBAC, Audit
│   ├── routes/       # API route definitions
│   └── server.js     # App entry point
│
├── frontend/         # React SPA
│   └── src/
│       ├── components/  # Reusable UI components
│       ├── context/     # Auth context provider
│       ├── pages/       # Application pages
│       └── services/    # API client
```

## 🚀 Setup

### Prerequisites
- Node.js v18+
- PostgreSQL 14+

### 1. Database Setup
```bash
# Create database
psql -U postgres -c "CREATE DATABASE kristallball;"

# Apply schema
psql -U postgres -d kristallball -f backend/database/schema.sql
```

### 2. Backend
```bash
cd backend
cp .env.example .env   # Edit DATABASE_URL with your Supabase / PostgreSQL credentials
npm install
npm run db:setup       # Apply schema & seed database
npm run dev            # Start backend server on port 5000
```

### 3. Frontend
```bash
cd frontend
npm install
npm run dev             # Start on port 5173
```

### 4. Open
Navigate to `http://localhost:5173`

## 🔐 Test Credentials

| Role | Username | Password |
|------|----------|----------|
| Admin | `admin_user` | `AdminPass123!` |
| Base Commander | `commander_alpha` | `CommandPass123!` |
| Logistics Officer | `logistics_officer` | `LogisticsPass123!` |
| Base Commander #2 | `commander_bravo` | `CommandPass123!` |

## 📊 Core Formula

```
Closing Balance = Opening Balance + Net Movement - Assigned - Expended
Net Movement = Purchases + Transfers In - Transfers Out
```

## 🔑 RBAC Matrix

| Endpoint | Admin | Base Commander | Logistics Officer |
|----------|-------|----------------|-------------------|
| Dashboard | ✅ All bases | ✅ Own base | ✅ Own base |
| Purchases | ✅ Create/View | ✅ View own | ✅ Create/View |
| Transfers | ✅ Create/View | ✅ View own | ✅ Create/View |
| Assignments | ✅ Create/View | ✅ Create (own base) | ❌ |
| Expenditures | ✅ Create/View | ✅ Create (own base) | ❌ |
| Audit Logs | ✅ | ❌ | ❌ |

## ☁️ Cloud Deployment Configuration

### Backend (Render Web Service)
- **Root Directory**: `backend`
- **Build Command**: `npm install`
- **Start Command**: `node server.js`

### Frontend (Render Static Site)
- **Root Directory**: `frontend`
- **Build Command**: `npm install && npm run build`
- **Publish Directory**: `dist`

