# Retail Stores Chain Management System

A full-stack web application for managing retail stores, products, and pricing across a multi-country chain of 3000+ stores.

## 🏗️ Architecture

- **Backend**: FastAPI (Python) with MySQL database
- **Frontend**: React 19 + TypeScript + Vite
- **UI Framework**: React Bootstrap
- **Form Management**: Formik
- **Database**: MySQL 8.0+

## 📁 Project Structure

```
retail-stores-chain/
├── backend/           # FastAPI REST API
│   ├── main.py        # Application entry point
│   ├── models.py      # SQLAlchemy models
│   ├── schemas.py     # Pydantic schemas
│   ├── database.py    # Database configuration
│   └── README.md      # Backend setup instructions
│
├── frontend/          # React application
│   ├── src/
│   │   ├── api/       # API client modules
│   │   ├── pages/     # Page components (feature-based)
│   │   ├── components/# Shared components
│   │   ├── layouts/   # Layout components
│   │   └── shared/    # Shared UI components
│   └── README.md      # Frontend setup instructions
│
└── artifacts/         # Documentation and artifacts
```

## ✨ Features

### Store Management

- Create, read, update, and delete stores
- View store details with product listings
- Track store status (Active/Inactive)
- Store metadata (address, created by, updated by)

### Product Management

- Product catalog with SKU tracking
- Product-store associations
- Product details and descriptions

### Pricing Management

- Price history tracking per product per store
- Add, edit, and delete pricing records
- Import pricing data from external sources
- View pricing trends by date

### User Interface

- Responsive design with React Bootstrap
- Feature-based component organization
- Reusable modal components
- Toast notifications for user feedback
- Form validation with Formik

## 🚀 Quick Start

### Prerequisites

- Python 3.8+
- Node.js 16+
- MySQL 8.0+

### Backend Setup

```bash
cd backend
python -m venv .venv
source .venv/bin/activate  # On Windows: .venv\Scripts\activate
pip install -r requirements.txt

# Initialize database
python init_db.py

# Run the server
uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

The API will be available at:

- API: http://127.0.0.1:8000
- Swagger Docs: http://127.0.0.1:8000/docs

See [backend/README.md](backend/README.md) for detailed setup instructions.

### Frontend Setup

```bash
cd frontend
npm install

# Run development server
npm run dev
```

The application will be available at http://localhost:5173

See [frontend/README.md](frontend/README.md) for detailed setup instructions.

## 🛠️ Technology Stack

### Backend

- **FastAPI** - Modern Python web framework
- **SQLAlchemy** - SQL toolkit and ORM
- **Pydantic** - Data validation
- **PyMySQL** - MySQL database driver
- **Pandas** - Data manipulation for imports
- **Uvicorn** - ASGI server

### Frontend

- **React** - UI library
- **TypeScript** - Type safety
- **Vite** - Build tool and dev server
- **React Router** - Client-side routing
- **React Bootstrap** - UI components
- **Formik** - Form state management

## 📚 API Documentation

Full interactive API documentation is available via Swagger UI at:

**http://localhost:8000/docs**

Start the backend server and visit the above URL to explore all available endpoints, test requests, and view response schemas.

## 📄 License

MIT License
