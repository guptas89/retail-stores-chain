"""
Database configuration for Retail Stores Chain Management System.

Configuration:
    Update DATABASE_URL with your MySQL credentials.
    See backend/README.md for setup instructions.
"""

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base

# Database connection URL
# Replace with your MySQL credentials: mysql+pymysql://user:password@host:port/database
DATABASE_URL = "mysql+pymysql://{user}:{password}@localhost:3306/{DB}"

# Create database engine
engine = create_engine(DATABASE_URL, echo=False)

# Create session factory
SessionLocal = sessionmaker(bind=engine, autocommit=False, autoflush=False)

# Base class for declarative models
Base = declarative_base()


def get_db():
    """Get database session for dependency injection."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()