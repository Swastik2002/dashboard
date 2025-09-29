# Smart Dashboard System

A full-stack dashboard application with CSV upload, data management, and saved views functionality.

## Features

- **CSV Upload & Processing**: Upload and parse CSV/TXT files with column mapping
- **Dynamic Data Tables**: Summary and detailed views with inline editing
- **Saved Views**: Create, save, and manage custom column views with SQL generation
- **Audit Trail**: Complete history of all data modifications
- **Advanced Filtering**: Filter data by multiple criteria
- **Real-time Updates**: Live data synchronization

## Tech Stack

- **Frontend**: React + Vite, Material-UI, TanStack Table, React Hook Form + Zod
- **Backend**: Express.js, Drizzle ORM, MySQL, Multer, fast-csv
- **Database**: MySQL 8.0

## Quick Start

### Option 1: Docker Compose (Recommended)

```bash
# Clone and setup
git clone <repository>
cd smart-dashboard

# Start all services
docker-compose up -d

# Access the application
# Frontend: http://localhost:5173
# Backend: http://localhost:4000
```

### Option 2: Native Setup

```bash
# Install dependencies
npm run install:all

# Start MySQL (ensure MySQL 8.0+ is running on port 3306)
# Create database: dashboard_db

# Start development servers
npm run dev

# Frontend: http://localhost:5173
# Backend: http://localhost:4000
```

## Project Structure

```
project/
├── frontend/          # React + Vite application
├── backend/           # Express.js API server
├── docker-compose.yml # Container orchestration
└── README.md
```

## Database Schema

- `datasets` - File upload metadata
- `dataset_rows` - JSON data rows
- `audit_trail` - Edit history logs  
- `saved_views` - Custom view configurations

## API Endpoints

- `POST /api/upload` - Upload CSV files
- `GET /api/datasets` - List uploaded datasets
- `GET /api/data/:id` - Get dataset rows
- `PATCH /api/data/:id/:rowId` - Update row data
- `GET /api/views` - Get saved views
- `POST /api/views` - Create saved view
- `DELETE /api/views/:id` - Delete view
- `GET /api/audit/:rowId` - Get audit trail

## Environment Variables

Create `.env` files in frontend/ and backend/ directories:

**backend/.env:**
```
DB_HOST=localhost
DB_PORT=3306
DB_USER=dashboard_user
DB_PASSWORD=dashboard_password
DB_NAME=dashboard_db
NODE_ENV=development
PORT=4000
```

**frontend/.env:**
```
VITE_API_URL=http://localhost:4000
```