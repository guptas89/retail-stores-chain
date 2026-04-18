from __future__ import annotations

import json
from datetime import date as date_type, datetime, timedelta
from decimal import Decimal, InvalidOperation
from pathlib import Path
from typing import Any

import pandas as pd
from fastapi import BackgroundTasks, Depends, FastAPI, File, Form, HTTPException, Query, UploadFile, status
from sqlalchemy import func
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from database import SessionLocal, get_db
from models import Import, ImportStaging, Pricing, Product, Store
from schemas import (
    ImportCleanupOut,
    ImportCreateOut,
    ImportMapping,
    ImportMappingFieldsOut,
    ImportOut,
    ImportPreviewSummary,
    ImportStagingOut,
    ImportStatusOut,
    Page,
    PricingCreate,
    PricingOut,
    PricingUpdate,
    ProductCreate,
    ProductOut,
    ProductUpdate,
    StoreCreate,
    StoreOut,
    StoreUpdate,
)

app = FastAPI(title="Retail Stores API")


@app.get("/")
def hello() -> dict:
    return {"message": "hello world"}


# -----------------------------
# Products CRUD
# -----------------------------
@app.post("/products", response_model=ProductOut, status_code=status.HTTP_201_CREATED)
def create_product(payload: ProductCreate, db: Session = Depends(get_db)) -> Product:
    # Validate store_id if provided
    if payload.store_id:
        store_exists = db.query(Store.store_id).filter(Store.store_id == payload.store_id).first()
        if not store_exists:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"store not found: {payload.store_id}")
    
    product = Product(sku=payload.sku, product_name=payload.product_name, store_id=payload.store_id)
    db.add(product)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="sku already exists")
    db.refresh(product)
    return product


@app.get("/products", response_model=Page[ProductOut])
def list_products(
    store_id: str | None = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=200),
    db: Session = Depends(get_db),
) -> Page[ProductOut]:
    q = db.query(Product)
    if store_id:
        q = q.filter(Product.store_id == store_id)
    q = q.order_by(Product.id.asc())
    total = q.with_entities(func.count(Product.id)).scalar() or 0
    items = q.offset((page - 1) * page_size).limit(page_size).all()
    return Page[ProductOut].from_items(items=items, total=int(total), page=page, page_size=page_size)


@app.get("/products/{sku}", response_model=ProductOut)
def get_product(sku: str, db: Session = Depends(get_db)) -> Product:
    product = db.query(Product).filter(Product.sku == sku).first()
    if not product:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="product not found")
    return product


@app.put("/products/{sku}", response_model=ProductOut)
def update_product(sku: str, payload: ProductUpdate, db: Session = Depends(get_db)) -> Product:
    product = db.query(Product).filter(Product.sku == sku).first()
    if not product:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="product not found")

    # Validate store_id if provided in update
    if payload.store_id is not None:
        store_exists = db.query(Store.store_id).filter(Store.store_id == payload.store_id).first()
        if not store_exists:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"store not found: {payload.store_id}")

    data = payload.model_dump(exclude_unset=True)
    for key, value in data.items():
        setattr(product, key, value)

    db.commit()
    db.refresh(product)
    return product


@app.delete("/products/{sku}", status_code=status.HTTP_204_NO_CONTENT)
def delete_product(sku: str, db: Session = Depends(get_db)) -> None:
    product = db.query(Product).filter(Product.sku == sku).first()
    if not product:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="product not found")

    db.delete(product)
    db.commit()
    return None


# -----------------------------
# Pricing CRUD
# -----------------------------
def _get_product_id_by_sku(db: Session, sku: str) -> int:
    product = db.query(Product).filter(Product.sku == sku).first()
    if not product:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"product not found for sku: {sku}")
    return product.id


def _ensure_store_exists(db: Session, store_id: str) -> None:
    exists = db.query(Store.store_id).filter(Store.store_id == store_id).first()
    if not exists:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"store not found: {store_id}")


@app.post("/pricing", response_model=PricingOut, status_code=status.HTTP_201_CREATED)
def create_pricing(payload: PricingCreate, db: Session = Depends(get_db)) -> Pricing:
    _ensure_store_exists(db, payload.store_id)
    product_id = _get_product_id_by_sku(db, payload.sku)

    row = Pricing(
        store_id=payload.store_id,
        product_id=product_id,
        sku=payload.sku,
        import_id=payload.import_id,
        price=payload.price,
        date=payload.date,
    )
    db.add(row)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="pricing already exists for store_id+sku+date")
    db.refresh(row)
    return row


@app.get("/pricing", response_model=Page[PricingOut])
def list_pricing(
    store_id: str | None = None,
    sku: str | None = None,
    date: date_type | None = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=200),
    db: Session = Depends(get_db),
) -> Page[PricingOut]:
    q = db.query(Pricing)
    if store_id:
        q = q.filter(Pricing.store_id == store_id)
    if sku:
        q = q.filter(Pricing.sku == sku)
    if date:
        q = q.filter(Pricing.date == date)
    q = q.order_by(Pricing.id.asc())
    total = q.with_entities(func.count(Pricing.id)).scalar() or 0
    items = q.offset((page - 1) * page_size).limit(page_size).all()
    return Page[PricingOut].from_items(items=items, total=int(total), page=page, page_size=page_size)


@app.get("/pricing/{pricing_id}", response_model=PricingOut)
def get_pricing(pricing_id: int, db: Session = Depends(get_db)) -> Pricing:
    row = db.query(Pricing).filter(Pricing.id == pricing_id).first()
    if not row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="pricing not found")
    return row


@app.put("/pricing/{pricing_id}", response_model=PricingOut)
def update_pricing(pricing_id: int, payload: PricingUpdate, db: Session = Depends(get_db)) -> Pricing:
    row = db.query(Pricing).filter(Pricing.id == pricing_id).first()
    if not row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="pricing not found")

    data = payload.model_dump(exclude_unset=True)
    for key, value in data.items():
        setattr(row, key, value)

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="pricing update conflicts with existing data")
    db.refresh(row)
    return row


@app.delete("/pricing/{pricing_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_pricing(pricing_id: int, db: Session = Depends(get_db)) -> None:
    row = db.query(Pricing).filter(Pricing.id == pricing_id).first()
    if not row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="pricing not found")

    db.delete(row)
    db.commit()
    return None

@app.post("/stores", response_model=StoreOut, status_code=status.HTTP_201_CREATED)
def create_store(payload: StoreCreate, db: Session = Depends(get_db)) -> Store:
    store = Store(
        store_id=payload.store_id,
        name=payload.name,
        address=payload.address,
        country=payload.country,
        status=payload.status,
        created_by=payload.created_by,
        updated_by=payload.updated_by,
    )
    db.add(store)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="store_id already exists",
        )
    db.refresh(store)
    return store


@app.get("/stores", response_model=Page[StoreOut])
def list_stores(
    country: str | None = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=200),
    db: Session = Depends(get_db),
) -> Page[StoreOut]:
    q = db.query(Store)
    if country:
        q = q.filter(Store.country == country)
    q = q.order_by(Store.id.asc())
    total = q.with_entities(func.count(Store.id)).scalar() or 0
    items = q.offset((page - 1) * page_size).limit(page_size).all()
    return Page[StoreOut].from_items(items=items, total=int(total), page=page, page_size=page_size)


@app.get("/stores/{store_id}", response_model=StoreOut)
def get_store(store_id: str, db: Session = Depends(get_db)) -> Store:
    store = db.query(Store).filter(Store.store_id == store_id).first()
    if not store:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="store not found")
    return store


@app.put("/stores/{store_id}", response_model=StoreOut)
def update_store(store_id: str, payload: StoreUpdate, db: Session = Depends(get_db)) -> Store:
    store = db.query(Store).filter(Store.store_id == store_id).first()
    if not store:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="store not found")

    data = payload.model_dump(exclude_unset=True)
    for key, value in data.items():
        setattr(store, key, value)

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="update conflicts with existing data")
    db.refresh(store)
    return store


@app.delete("/stores/{store_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_store(store_id: str, db: Session = Depends(get_db)) -> None:
    store = db.query(Store).filter(Store.store_id == store_id).first()
    if not store:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="store not found")

    db.delete(store)
    db.commit()
    return None


UPLOAD_DIR = Path(__file__).resolve().parent / "uploads" / "imports"


def _import_csv_path(import_id: int) -> Path:
    return UPLOAD_DIR / f"{import_id}.csv"


def _import_mapping_path(import_id: int) -> Path:
    return UPLOAD_DIR / f"{import_id}.mapping.json"


@app.get("/imports", response_model=list[ImportOut])
def list_imports(db: Session = Depends(get_db)) -> list[Import]:
    imports = db.query(Import).order_by(Import.created_at.desc()).all()
    return imports


@app.get("/imports/{import_id}", response_model=ImportOut)
def get_import(import_id: int, db: Session = Depends(get_db)) -> Import:
    imp = db.query(Import).filter(Import.id == import_id).first()
    if not imp:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="import not found")
    return imp


@app.get("/imports/{import_id}/staging", response_model=Page[ImportStagingOut])
def get_import_staging(
    import_id: int,
    store_id: str | None = None,
    product_name: str | None = None,
    status: str | None = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=200),
    db: Session = Depends(get_db),
) -> Page[ImportStagingOut]:
    imp = db.query(Import).filter(Import.id == import_id).first()
    if not imp:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="import not found")
    
    q = db.query(ImportStaging).filter(ImportStaging.import_id == import_id)
    
    if store_id:
        q = q.filter(ImportStaging.store_id == store_id)
    if product_name:
        q = q.filter(ImportStaging.product_name.ilike(f"%{product_name}%"))
    if status:
        q = q.filter(ImportStaging.status == status)
    
    q = q.order_by(ImportStaging.row_number.asc())
    total = q.with_entities(func.count(ImportStaging.id)).scalar() or 0
    items = q.offset((page - 1) * page_size).limit(page_size).all()
    return Page[ImportStagingOut].from_items(items=items, total=int(total), page=page, page_size=page_size)


@app.post("/imports/upload", response_model=ImportCreateOut, status_code=status.HTTP_201_CREATED)
def upload_import(
    file: UploadFile = File(...),
    uploaded_by: str | None = Form(default="admin"),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    if not file.filename or not file.filename.lower().endswith(".csv"):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Please upload a .csv file")

    imp = Import(file_name=file.filename, status="uploaded", uploaded_by=uploaded_by)
    db.add(imp)
    db.commit()
    db.refresh(imp)

    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    dest = _import_csv_path(imp.id)
    with dest.open("wb") as f:
        f.write(file.file.read())

    return {"import_id": imp.id, "file_name": imp.file_name, "status": imp.status}


# Hardcoded target fields for the import mapping UI (keys match ImportMapping / import_staging).
IMPORT_MAPPING_FIELD_OPTIONS: list[dict[str, str]] = [
    {"key": "store_id", "label": "Store ID"},
    {"key": "sku", "label": "SKU"},
    {"key": "product_name", "label": "Product Name"},
    {"key": "price", "label": "Price"},
    {"key": "date", "label": "Date"},
]


@app.get("/imports/{import_id}/mapping-fields", response_model=ImportMappingFieldsOut)
def get_import_mapping_fields(import_id: int, db: Session = Depends(get_db)) -> dict[str, Any]:
    imp = db.query(Import).filter(Import.id == import_id).first()
    if not imp:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="import not found")

    csv_path = _import_csv_path(import_id)
    if not csv_path.exists():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="import file not found on server")

    df = pd.read_csv(csv_path, nrows=0)
    csv_headers = [str(h) for h in df.columns.tolist()]

    return {
        "import_id": import_id,
        "csv_headers": csv_headers,
        "mapping_fields": IMPORT_MAPPING_FIELD_OPTIONS,
    }


@app.post("/imports/{import_id}/mapping", status_code=status.HTTP_200_OK)
def save_import_mapping(import_id: int, mapping: ImportMapping, db: Session = Depends(get_db)) -> dict[str, Any]:
    imp = db.query(Import).filter(Import.id == import_id).first()
    if not imp:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="import not found")

    csv_path = _import_csv_path(import_id)
    if not csv_path.exists():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="import file not found on server")

    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    _import_mapping_path(import_id).write_text(mapping.model_dump_json(), encoding="utf-8")

    imp.status = "mapped"
    db.commit()

    return {"import_id": import_id, "status": imp.status}


def _load_mapping(import_id: int) -> ImportMapping:
    path = _import_mapping_path(import_id)
    if not path.exists():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="mapping not found; call /mapping first")
    return ImportMapping(**json.loads(path.read_text(encoding="utf-8")))


def _parse_decimal(value: Any) -> Decimal:
    if value is None or (isinstance(value, float) and pd.isna(value)) or (isinstance(value, str) and value.strip() == ""):
        raise InvalidOperation("empty price")
    return Decimal(str(value)).quantize(Decimal("0.01"))


def _parse_date(value: Any) -> date_type:
    if value is None or (isinstance(value, float) and pd.isna(value)) or (isinstance(value, str) and value.strip() == ""):
        raise ValueError("empty date")
    d = pd.to_datetime(value, errors="raise").date()
    return d


@app.post("/imports/{import_id}/preview", response_model=ImportPreviewSummary)
def preview_import(import_id: int, db: Session = Depends(get_db)) -> dict[str, Any]:
    imp = db.query(Import).filter(Import.id == import_id).first()
    if not imp:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="import not found")

    csv_path = _import_csv_path(import_id)
    if not csv_path.exists():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="import file not found on server")

    mapping = _load_mapping(import_id)

    db.query(ImportStaging).filter(ImportStaging.import_id == import_id).delete(synchronize_session=False)
    db.commit()

    df = pd.read_csv(csv_path)

    required_cols = [mapping.store_id, mapping.sku, mapping.price, mapping.date]
    missing = [c for c in required_cols if c not in df.columns]
    if missing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"CSV missing required columns: {', '.join(missing)}",
        )

    existing_store_ids = {s[0] for s in db.query(Store.store_id).all()}
    existing_products_by_sku = {p[0] for p in db.query(Product.sku).all()}

    rows: list[ImportStaging] = []
    error_samples: list[dict] = []

    for idx, record in enumerate(df.to_dict(orient="records"), start=1):
        store_id = record.get(mapping.store_id)
        sku = record.get(mapping.sku)
        product_name = record.get(mapping.product_name) if mapping.product_name else None
        raw_price = record.get(mapping.price)
        raw_date = record.get(mapping.date)

        errors: list[str] = []

        if store_id is None or str(store_id).strip() == "":
            errors.append("store_id is required")
        elif str(store_id) not in existing_store_ids:
            errors.append(f"store not found: {store_id}")

        if sku is None or str(sku).strip() == "":
            errors.append("sku is required")
        elif str(sku) not in existing_products_by_sku:
            errors.append(f"product not found for sku: {sku}")

        parsed_price: Decimal | None = None
        parsed_date: date_type | None = None

        try:
            parsed_price = _parse_decimal(raw_price)
        except Exception:
            errors.append(f"invalid price: {raw_price}")

        try:
            parsed_date = _parse_date(raw_date)
        except Exception:
            errors.append(f"invalid date: {raw_date}")

        status_value = "valid" if not errors else "error"
        error_message = "; ".join(errors) if errors else None

        staging = ImportStaging(
            import_id=import_id,
            row_number=idx,
            store_id=str(store_id).strip() if store_id is not None else None,
            sku=str(sku).strip() if sku is not None else None,
            product_name=str(product_name).strip() if product_name is not None else None,
            price=parsed_price,
            date=parsed_date,
            status=status_value,
            error_message=error_message,
        )
        rows.append(staging)

        if errors and len(error_samples) < 25:
            error_samples.append(
                {
                    "row_number": idx,
                    "store_id": staging.store_id,
                    "sku": staging.sku,
                    "error_message": error_message,
                }
            )

    db.bulk_save_objects(rows)
    imp.status = "previewed"
    db.commit()

    total = len(rows)
    error_count = sum(1 for r in rows if r.status == "error")
    valid_count = total - error_count

    return {
        "import_id": import_id,
        "total_rows": total,
        "valid_rows": valid_count,
        "error_rows": error_count,
        "sample_errors": error_samples,
    }


PREVIEW_BATCH_SIZE = 1000


def _run_preview_job(import_id: int) -> None:
    db = SessionLocal()
    try:
        imp = db.query(Import).filter(Import.id == import_id).first()
        if not imp:
            return

        csv_path = _import_csv_path(import_id)
        if not csv_path.exists():
            imp.status = "preview_failed"
            db.commit()
            return

        try:
            mapping = _load_mapping(import_id)
        except HTTPException:
            imp.status = "preview_failed"
            db.commit()
            return

        imp.status = "preview_processing"
        db.commit()

        db.query(ImportStaging).filter(ImportStaging.import_id == import_id).delete(synchronize_session=False)
        db.commit()

        # Validate required columns using header-only read.
        header_df = pd.read_csv(csv_path, nrows=0)
        required_cols = [mapping.store_id, mapping.sku, mapping.price, mapping.date]
        missing = [c for c in required_cols if c not in header_df.columns]
        if missing:
            imp.status = "preview_failed"
            db.commit()
            return

        existing_store_ids = {s[0] for s in db.query(Store.store_id).all()}
        existing_products_by_sku = {p[0] for p in db.query(Product.sku).all()}

        row_number = 0
        buffer: list[ImportStaging] = []

        for chunk in pd.read_csv(csv_path, chunksize=PREVIEW_BATCH_SIZE):
            for record in chunk.to_dict(orient="records"):
                row_number += 1

                store_id = record.get(mapping.store_id)
                sku = record.get(mapping.sku)
                product_name = record.get(mapping.product_name) if mapping.product_name else None
                raw_price = record.get(mapping.price)
                raw_date = record.get(mapping.date)

                errors: list[str] = []

                if store_id is None or str(store_id).strip() == "":
                    errors.append("store_id is required")
                elif str(store_id) not in existing_store_ids:
                    errors.append(f"store not found: {store_id}")

                if sku is None or str(sku).strip() == "":
                    errors.append("sku is required")
                elif str(sku) not in existing_products_by_sku:
                    errors.append(f"product not found for sku: {sku}")

                parsed_price: Decimal | None = None
                parsed_date: date_type | None = None

                try:
                    parsed_price = _parse_decimal(raw_price)
                except Exception:
                    errors.append(f"invalid price: {raw_price}")

                try:
                    parsed_date = _parse_date(raw_date)
                except Exception:
                    errors.append(f"invalid date: {raw_date}")

                status_value = "valid" if not errors else "error"
                error_message = "; ".join(errors) if errors else None

                buffer.append(
                    ImportStaging(
                        import_id=import_id,
                        row_number=row_number,
                        store_id=str(store_id).strip() if store_id is not None else None,
                        sku=str(sku).strip() if sku is not None else None,
                        product_name=str(product_name).strip() if product_name is not None else None,
                        price=parsed_price,
                        date=parsed_date,
                        status=status_value,
                        error_message=error_message,
                    )
                )

            if buffer:
                db.bulk_save_objects(buffer)
                db.commit()
                buffer = []

        imp.status = "previewed"
        db.commit()
    except Exception:
        try:
            imp = db.query(Import).filter(Import.id == import_id).first()
            if imp:
                imp.status = "preview_failed"
                db.commit()
        except Exception:
            pass
    finally:
        db.close()


@app.post("/imports/{import_id}/preview/start", status_code=status.HTTP_202_ACCEPTED)
def start_preview_import(import_id: int, background: BackgroundTasks, db: Session = Depends(get_db)) -> dict[str, Any]:
    imp = db.query(Import).filter(Import.id == import_id).first()
    if not imp:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="import not found")

    # Idempotent-ish: allow re-run if previously previewed/failed
    imp.status = "preview_queued"
    db.commit()

    background.add_task(_run_preview_job, import_id)
    return {"import_id": import_id, "status": imp.status}


@app.get("/imports/{import_id}/status", response_model=ImportStatusOut)
def get_import_status(import_id: int, db: Session = Depends(get_db)) -> dict[str, Any]:
    imp = db.query(Import).filter(Import.id == import_id).first()
    if not imp:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="import not found")

    total_rows = db.query(func.count(ImportStaging.id)).filter(ImportStaging.import_id == import_id).scalar() or 0
    valid_rows = (
        db.query(func.count(ImportStaging.id))
        .filter(ImportStaging.import_id == import_id, ImportStaging.status == "valid")
        .scalar()
        or 0
    )
    error_rows = (
        db.query(func.count(ImportStaging.id))
        .filter(ImportStaging.import_id == import_id, ImportStaging.status == "error")
        .scalar()
        or 0
    )

    sample_errors = [
        {"row_number": r.row_number, "store_id": r.store_id, "sku": r.sku, "error_message": r.error_message}
        for r in (
            db.query(ImportStaging)
            .filter(ImportStaging.import_id == import_id, ImportStaging.status == "error")
            .order_by(ImportStaging.row_number.asc())
            .limit(25)
            .all()
        )
    ]

    return {
        "import_id": import_id,
        "status": imp.status,
        "total_rows": int(total_rows),
        "valid_rows": int(valid_rows),
        "error_rows": int(error_rows),
        "sample_errors": sample_errors,
    }


@app.post("/imports/{import_id}/finalize", status_code=status.HTTP_200_OK)
def finalize_import(import_id: int, db: Session = Depends(get_db)) -> dict[str, Any]:
    imp = db.query(Import).filter(Import.id == import_id).first()
    if not imp:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="import not found")

    valid_rows = (
        db.query(ImportStaging)
        .filter(ImportStaging.import_id == import_id, ImportStaging.status == "valid")
        .order_by(ImportStaging.row_number.asc())
        .all()
    )

    if not valid_rows:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="no valid rows to import")

    products = {p.sku: p.id for p in db.query(Product).all()}

    inserted = 0
    failed = 0

    for r in valid_rows:
        product_id = products.get(r.sku or "")
        if not product_id:
            r.status = "error"
            r.error_message = (r.error_message + "; " if r.error_message else "") + "product not found during finalize"
            failed += 1
            continue

        pricing = Pricing(
            store_id=r.store_id,
            product_id=product_id,
            sku=r.sku,
            import_id=import_id,
            price=r.price,
            date=r.date,
        )
        db.add(pricing)

        try:
            db.flush()
            inserted += 1
        except IntegrityError:
            db.rollback()
            r.status = "error"
            r.error_message = (r.error_message + "; " if r.error_message else "") + "duplicate price for store/sku/date"
            db.add(r)
            failed += 1

    db.commit()

    imp.status = "imported" if failed == 0 else "imported_with_errors"
    db.commit()

    return {"import_id": import_id, "inserted": inserted, "failed": failed, "status": imp.status}


@app.delete("/imports/cleanup", response_model=ImportCleanupOut)
def cleanup_old_imports(days: int = Query(default=7, ge=1, le=365), db: Session = Depends(get_db)) -> dict[str, Any]:
    """
    Delete import records and staging data older than specified days.
    
    Args:
        days: Number of days to retain (default: 7, min: 1, max: 365)
        
    Returns:
        Statistics about deleted records
        
    Note:
        - Deletes Import records older than X days
        - Deletes associated ImportStaging records
        - Deletes associated CSV files from disk
        - Sets import_id to NULL in Pricing records (preserves business data)
        - Does NOT delete Pricing records themselves
    """
    cutoff_date = datetime.now() - timedelta(days=days)
    
    # Find old imports
    old_imports = db.query(Import).filter(Import.created_at < cutoff_date).all()
    
    if not old_imports:
        return {
            "deleted_imports": 0,
            "deleted_staging_rows": 0,
            "deleted_files": 0,
            "cutoff_date": cutoff_date,
        }
    
    import_ids = [imp.id for imp in old_imports]
    
    # Count staging rows before deletion
    staging_count = (
        db.query(func.count(ImportStaging.id))
        .filter(ImportStaging.import_id.in_(import_ids))
        .scalar()
        or 0
    )
    
    # Nullify import_id in pricing records (preserve business data)
    db.query(Pricing).filter(Pricing.import_id.in_(import_ids)).update(
        {Pricing.import_id: None}, synchronize_session=False
    )
    
    # Delete staging rows (explicit deletion before imports)
    db.query(ImportStaging).filter(ImportStaging.import_id.in_(import_ids)).delete(synchronize_session=False)
    
    # Delete import records
    deleted_imports = db.query(Import).filter(Import.id.in_(import_ids)).delete(synchronize_session=False)
    
    db.commit()
    
    # Delete associated files from disk
    deleted_files = 0
    for import_id in import_ids:
        csv_file = _import_csv_path(import_id)
        mapping_file = _import_mapping_path(import_id)
        
        if csv_file.exists():
            csv_file.unlink()
            deleted_files += 1
            
        if mapping_file.exists():
            mapping_file.unlink()
            deleted_files += 1
    
    return {
        "deleted_imports": deleted_imports,
        "deleted_staging_rows": int(staging_count),
        "deleted_files": deleted_files,
        "cutoff_date": cutoff_date,
    }

