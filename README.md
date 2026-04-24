# Online Examination Registration System (OERS)

A full-stack application for managing student examination registrations, advisor approvals, and administrative tasks.

## Tech Stack
- **Frontend**: React, Vite, Tailwind CSS, Lucide Icons, Axios, React Router.
- **Backend**: Node.js, Express, PostgreSQL (node-pg), JWT Authentication.
- **Tools**: Multer (file uploads), PDFKit (admit card generation), XLSX (data parsing).

## Prerequisites
- [Node.js](https://nodejs.org/) (v16+)
- [PostgreSQL](https://www.postgresql.org/) (v12+)

## Getting Started

### 1. Clone the Repository
```bash
git clone https://github.com/purna247/oers-v1.git
cd oers-v1
```

### 2. Backend Setup
Navigate to the `backend` directory:
```bash
cd backend
```

Install dependencies:
```bash
npm install
```

Set up environment variables:
Create a `.env` file based on `.env.example`:
```bash
cp .env.example .env
```
Update the `DATABASE_URL` and `JWT_SECRET` in `.env`.

Initialize the database:
1. Create a database named `exam_db` (or whatever you specified in `.env`).
2. Run the schema script:
```bash
# Using the npm script (ensure DATABASE_URL is exported or updated in package.json)
npm run schema
```
Alternatively, manually run `backend/config/schema.sql` against your database.

Seed the database (Optional):
```bash
npm run seed
```

Start the backend server:
```bash
npm start
```
The server will run on `http://localhost:5000` by default.

### 3. Frontend Setup
Navigate to the `frontend` directory:
```bash
cd ../frontend
```

Install dependencies:
```bash
npm install
```

Start the development server:
```bash
npm run dev
```
The frontend will be available at `http://localhost:5173`.

## Project Structure
- `backend/`: Express server, database models, controllers, and routes.
- `frontend/`: React application with role-based dashboards (Admin, Advisor, Student).
- `docs/`: Project documentation and reference materials.

## License
ISC
