# Log Analytics Dashboard

A full-stack web application for analyzing and visualizing web server log files.

## Tech Stack

- **Backend**: Node.js, Express.js, MySQL
- **Frontend**: React, Custom CSS
- **Authentication**: JWT
- **Database**: MySQL with connection pooling

## Setup Guide

### Prerequisites
- Node.js (v14+)
- MySQL (v8.0+)
- npm

### 1. Database Setup
Create a MySQL database:
```sql
CREATE DATABASE log_analytics;
```

### 2. Backend Setup
```bash
cd backend
npm install
```

Create `.env` file in backend directory:
```env
DB_HOST=localhost
DB_USER=your_mysql_username
DB_PASSWORD=your_mysql_password
DB_NAME=log_analytics
DB_PORT=3306
JWT_SECRET=your_super_secret_jwt_key_here
PORT=5000
NODE_ENV=development
```

### 3. Frontend Setup
```bash
cd frontend
npm install
```

Create `.env` file in frontend directory:
```env
REACT_APP_API_URL=http://localhost:5000/api
```

## Run Instructions

### Start Backend
```bash
cd backend
npm start
```
Backend runs on `http://localhost:5000`

### Start Frontend
```bash
cd frontend
npm start
```
Frontend runs on `http://localhost:3000`

## Environment Variables

### Backend (.env)
```env
DB_HOST=localhost
DB_USER=your_mysql_username
DB_PASSWORD=your_mysql_password
DB_NAME=log_analytics
DB_PORT=3306
JWT_SECRET=your_super_secret_jwt_key_here
PORT=5000
NODE_ENV=development
```

### Frontend (.env)
```env
REACT_APP_API_URL=http://localhost:5000/api
```
