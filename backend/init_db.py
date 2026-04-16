"""
Database initialization script.
Creates all database tables defined in models.py.

Usage:
    python init_db.py
"""

from database import engine, Base
import models


def init_db():
    """Create all database tables."""
    print("Creating database tables...")
    try:
        Base.metadata.create_all(bind=engine)
        print("✓ Database tables created successfully!")
        print("\nTables created:")
        for table_name in Base.metadata.tables.keys():
            print(f"  - {table_name}")
    except Exception as e:
        print(f"✗ Error: {e}")
        print("\nMake sure:")
        print("  1. MySQL is running")
        print("  2. Database exists")
        print("  3. DATABASE_URL in database.py is correct")


if __name__ == "__main__":
    init_db()