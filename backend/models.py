from sqlalchemy import (
    Column,
    Integer,
    String,
    DateTime,
    Date,
    ForeignKey,
    DECIMAL,
    Index,
    UniqueConstraint,
    Text,
)
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from database import Base


# -----------------------------
# 🔹 Mixins
# -----------------------------
class TimestampMixin:
    created_at = Column(DateTime, default=func.now())
    updated_at = Column(DateTime, onupdate=func.now())


class UserAuditMixin:
    created_by = Column(String(100), nullable=True)
    updated_by = Column(String(100), nullable=True)


# -----------------------------
# 🗄️ Store Table
# -----------------------------
class Store(Base, TimestampMixin, UserAuditMixin):
    __tablename__ = "stores"

    id = Column(Integer, primary_key=True, index=True)
    store_id = Column(String(50), unique=True, nullable=False, index=True)

    name = Column(String(255))
    address = Column(String(255))
    country = Column(String(100), nullable=False, index=True)
    status = Column(String(50))

    pricing = relationship("Pricing", back_populates="store")
    products = relationship("Product", back_populates="store")


# -----------------------------
# 🗄️ Product Table (Source of Truth)
# -----------------------------
class Product(Base, TimestampMixin):
    __tablename__ = "products"

    id = Column(Integer, primary_key=True, index=True)
    sku = Column(String(50), unique=True, nullable=False, index=True)
    store_id = Column(String(50), ForeignKey("stores.store_id"), nullable=True, index=True)

    product_name = Column(String(255))

    store = relationship("Store", back_populates="products")
    pricing = relationship("Pricing", back_populates="product")


# -----------------------------
# 🗄️ Import Table
# -----------------------------
class Import(Base):
    __tablename__ = "imports"

    id = Column(Integer, primary_key=True, index=True)
    file_name = Column(String(255))
    status = Column(String(50))  # processing, success, failed
    uploaded_by = Column(String(100))

    created_at = Column(DateTime, default=func.now())

    pricing = relationship("Pricing", back_populates="import_ref")
    staging_rows = relationship("ImportStaging", back_populates="import_ref")


# -----------------------------
# 🗄️ Pricing Table (Hybrid 🔥)
# -----------------------------
class Pricing(Base):
    __tablename__ = "pricing"

    id = Column(Integer, primary_key=True, index=True)

    store_id = Column(String(50), ForeignKey("stores.store_id"), nullable=False)

    # Normalized reference
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False)

    # 🔥 Denormalized field (for fast queries)
    sku = Column(String(50), index=True, nullable=False)

    import_id = Column(Integer, ForeignKey("imports.id"), nullable=True)

    price = Column(DECIMAL(10, 2), nullable=False)
    date = Column(Date, nullable=False)

    created_at = Column(DateTime, default=func.now())

    # Relationships
    store = relationship("Store", back_populates="pricing")
    product = relationship("Product", back_populates="pricing")
    import_ref = relationship("Import", back_populates="pricing")

    # Prevent duplicate entries
    __table_args__ = (
        UniqueConstraint('store_id', 'sku', 'date', name='unique_price_per_day'),
    )


# -----------------------------
# 🔥 Indexes (Performance)
# -----------------------------
Index("idx_store_sku_date", Pricing.store_id, Pricing.sku, Pricing.date)
Index("idx_store", Pricing.store_id)
Index("idx_sku", Pricing.sku)
Index("idx_date", Pricing.date)


# -----------------------------
# 🧪 Import Staging Table
# -----------------------------
class ImportStaging(Base):
    __tablename__ = "import_staging"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)

    import_id = Column(Integer, ForeignKey("imports.id"), nullable=False, index=True)
    row_number = Column(Integer, nullable=False)

    store_id = Column(String(50), nullable=True)
    sku = Column(String(50), nullable=True)
    product_name = Column(String(255), nullable=True)
    price = Column(DECIMAL(10, 2), nullable=True)
    date = Column(Date, nullable=True)

    status = Column(String(50), nullable=False)  # valid / error
    error_message = Column(Text, nullable=True)

    created_at = Column(DateTime, default=func.now())

    import_ref = relationship("Import", back_populates="staging_rows")

    __table_args__ = (
        Index("idx_import_row", "import_id", "row_number"),
    )