from __future__ import annotations

from datetime import date as DateType, datetime
from decimal import Decimal
from math import ceil
from typing import Generic, Optional, TypeVar

from pydantic import BaseModel, ConfigDict, Field

T = TypeVar("T")


class Page(BaseModel, Generic[T]):
    items: list[T]
    total: int
    page: int = Field(ge=1)
    page_size: int = Field(ge=1)
    pages: int = Field(ge=0)

    @staticmethod
    def from_items(*, items: list[T], total: int, page: int, page_size: int) -> "Page[T]":
        pages = int(ceil(total / page_size)) if total > 0 else 0
        return Page(items=items, total=total, page=page, page_size=page_size, pages=pages)


class StoreBase(BaseModel):
    store_id: str = Field(min_length=1, max_length=50)
    name: Optional[str] = Field(default=None, max_length=255)
    address: Optional[str] = Field(default=None, max_length=255)
    country: str = Field(min_length=2, max_length=100)
    status: Optional[str] = Field(default=None, max_length=50)
    created_by: Optional[str] = Field(default=None, max_length=100)
    updated_by: Optional[str] = Field(default=None, max_length=100)


class StoreCreate(StoreBase):
    pass


class StoreUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=255)
    address: Optional[str] = Field(default=None, max_length=255)
    country: Optional[str] = Field(default=None, min_length=2, max_length=100)
    status: Optional[str] = Field(default=None, max_length=50)
    updated_by: Optional[str] = Field(default=None, max_length=100)


class StoreOut(StoreBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


# (Not used yet, but handy for later endpoints)
class PricingOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    store_id: str
    product_id: int
    sku: str
    import_id: Optional[int] = None
    price: Decimal
    date: DateType
    created_at: Optional[datetime] = None


class ImportCreateOut(BaseModel):
    import_id: int
    file_name: str
    status: str


class ImportMapping(BaseModel):
    store_id: str
    sku: str
    product_name: Optional[str] = None
    price: str
    date: str


class ImportPreviewSummary(BaseModel):
    import_id: int
    total_rows: int
    valid_rows: int
    error_rows: int
    sample_errors: list[dict]


class MappingFieldOption(BaseModel):
    """Target field for CSV column mapping (label shown in UI; key used in ImportMapping)."""

    key: str
    label: str


class ImportMappingFieldsOut(BaseModel):
    import_id: int
    csv_headers: list[str]
    mapping_fields: list[MappingFieldOption]


class ImportStatusOut(BaseModel):
    import_id: int
    status: str
    total_rows: int
    valid_rows: int
    error_rows: int
    sample_errors: list[dict]


class ImportOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    file_name: str
    status: str
    uploaded_by: Optional[str] = None
    created_at: datetime


class ImportStagingOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    row_number: int
    store_id: Optional[str] = None
    sku: Optional[str] = None
    product_name: Optional[str] = None
    price: Optional[Decimal] = None
    date: Optional[DateType] = None
    status: str
    error_message: Optional[str] = None


class ProductBase(BaseModel):
    sku: str = Field(min_length=1, max_length=50)
    product_name: Optional[str] = Field(default=None, max_length=255)
    store_id: Optional[str] = Field(default=None, max_length=50)


class ProductCreate(ProductBase):
    pass


class ProductUpdate(BaseModel):
    product_name: Optional[str] = Field(default=None, max_length=255)
    store_id: Optional[str] = Field(default=None, max_length=50)


class ProductOut(ProductBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


class PricingCreate(BaseModel):
    store_id: str = Field(min_length=1, max_length=50)
    sku: str = Field(min_length=1, max_length=50)
    price: Decimal
    date: DateType
    import_id: Optional[int] = None


class PricingUpdate(BaseModel):
    price: Optional[Decimal] = None
    import_id: Optional[int] = None


class ImportCleanupOut(BaseModel):
    """Response for import cleanup operation."""

    deleted_imports: int
    deleted_staging_rows: int
    deleted_files: int
    cutoff_date: datetime


