# Retail Stores Chain Backend API

FastAPI-based REST API for managing retail stores, products, and pricing data.

## Prerequisites

- Python 3.8+
- MySQL 8.0+

## Setup

### 1. Install Dependencies

```bash
python -m venv .venv
source .venv/bin/activate  # On Windows: .venv\Scripts\activate
pip install -r requirements.txt
```

### 2. Configure MySQL Database

**Create Database:**

```bash
mysql -u root -p
```

```sql
CREATE DATABASE retail_stores_db;
CREATE USER 'retail_app'@'localhost' IDENTIFIED BY 'your_password';
GRANT ALL PRIVILEGES ON retail_stores_db.* TO 'retail_app'@'localhost';
FLUSH PRIVILEGES;
EXIT;
```

**Configure Connection:**

Edit `database.py` and update `DATABASE_URL`:

```python
DATABASE_URL = "mysql+pymysql://retail_app:your_password@localhost:3306/retail_stores_db"
```

### 3. Initialize Database

```bash
python init_db.py
```

## Included Dependencies

- `fastapi` - Modern web framework
- `uvicorn[standard]` - ASGI server
- `python-multipart` - Form data parsing
- `pandas` - Data manipulation for imports
- `sqlalchemy` - SQL toolkit and ORM
- `pymysql` - MySQL database driver

## Run the Application

```bash
uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

The API will be available at:

- API: http://127.0.0.1:8000
- Interactive Docs (Swagger): http://127.0.0.1:8000/docs
- Alternative Docs (ReDoc): http://127.0.0.1:8000/redoc

## API Documentation

Full interactive API documentation is available via Swagger UI:

**http://localhost:8000/docs**

The Swagger interface provides:

- Complete list of all endpoints
- Request/response schemas
- Interactive testing capability
- Parameter descriptions and examples

## Development

### Run with auto-reload (development mode)

```bash
uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

### View SQL queries (debugging)

Edit `database.py` and set `echo=True`:

```python
engine = create_engine(DATABASE_URL, echo=True)
```

### Reset Database

To drop and recreate all tables:

```bash
python
>>> from database import engine, Base
>>> Base.metadata.drop_all(bind=engine)
>>> Base.metadata.create_all(bind=engine)
```

## Troubleshooting

### Connection Refused

- Ensure MySQL server is running: `sudo systemctl status mysql`
- Check if MySQL is listening on port 3306: `netstat -an | grep 3306`

### Access Denied

- Verify username and password in `DATABASE_URL`
- Check user permissions: `SHOW GRANTS FOR 'retail_app'@'localhost';`

### Table Already Exists

- This is normal if you've run `init_db.py` before
- Tables are created only if they don't exist

### Import Errors

- Ensure virtual environment is activated
- Reinstall dependencies: `pip install -r requirements.txt`

## Project Structure

```
backend/
├── main.py          # FastAPI application and routes
├── models.py        # SQLAlchemy database models
├── schemas.py       # Pydantic schemas for validation
├── database.py      # Database configuration
├── init_db.py       # Database initialization script
└── requirements.txt # Python dependencies
```
