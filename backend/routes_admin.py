import csv
import io
import json
import uuid
from datetime import datetime, timezone, timedelta
from fastapi import APIRouter, Request, HTTPException, Depends, UploadFile, File, Response
from core import db, new_id, now_iso, slugify, require_admin, put_object, get_object, APP_NAME

router = APIRouter(prefix="/api/admin", tags=["admin"], dependencies=[Depends(require_admin)])
img_router = APIRouter(prefix="/api")

PRODUCT_FIELDS = ["name", "slug", "sku", "brand", "category_id", "subcategory", "short_description",
                  "description", "tags", "status", "featured", "bestseller", "is_demo", "images",
                  "regular_price", "sale_price", "cost_price", "tax_percent", "min_qty", "max_qty",
                  "variations", "specifications", "seo_title", "seo_description"]


@router.get("/dashboard")
async def dashboard():
    now = datetime.now(timezone.utc)
    today = now.strftime("%Y-%m-%d")
    month = now.strftime("%Y-%m")
    orders = await db.orders.find({}, {"_id": 0, "total": 1, "status": 1, "created_at": 1, "items": 1}).to_list(10000)
    valid = [o for o in orders if o["status"] not in ("cancelled", "refunded")]
    total_sales = sum(o["total"] for o in valid)
    today_sales = sum(o["total"] for o in valid if o["created_at"][:10] == today)
    month_sales = sum(o["total"] for o in valid if o["created_at"][:7] == month)
    pending = sum(1 for o in orders if o["status"] in ("placed", "confirmed"))
    customers = await db.users.count_documents({"role": "customer"})
    products_count = await db.products.count_documents({"status": {"$ne": "archived"}})
    pending_reviews = await db.reviews.count_documents({"status": "pending"})
    new_enquiries = await db.wholesale_enquiries.count_documents({"status": "new"})
    low_stock = []
    async for p in db.products.find({"status": {"$in": ["published", "out_of_stock"]}}, {"_id": 0, "name": 1, "id": 1, "variations": 1}):
        for v in p.get("variations", []):
            if v.get("stock", 0) <= v.get("low_stock_threshold", 5):
                low_stock.append({"product_id": p["id"], "product": p["name"], "variation": v["label"], "stock": v.get("stock", 0)})
    days = [(now - timedelta(days=i)).strftime("%Y-%m-%d") for i in range(29, -1, -1)]
    sales_series = [{"date": d[5:], "sales": round(sum(o["total"] for o in valid if o["created_at"][:10] == d), 2),
                     "orders": sum(1 for o in orders if o["created_at"][:10] == d)} for d in days]
    prod_sales = {}
    for o in valid:
        for it in o.get("items", []):
            prod_sales[it["product_name"]] = prod_sales.get(it["product_name"], 0) + it["qty"]
    top_products = sorted([{"name": k, "qty": v} for k, v in prod_sales.items()], key=lambda x: -x["qty"])[:5]
    return {"total_sales": round(total_sales, 2), "today_sales": round(today_sales, 2),
            "month_sales": round(month_sales, 2), "total_orders": len(orders), "pending_orders": pending,
            "customers": customers, "products": products_count, "pending_reviews": pending_reviews,
            "wholesale_enquiries": new_enquiries, "low_stock": low_stock[:15],
            "sales_series": sales_series, "top_products": top_products}


# ---------- Products ----------
@router.get("/products")
async def admin_products(search: str = "", category: str = "", status: str = "", stock: str = "", page: int = 1, limit: int = 20):
    q = {}
    if search:
        q["$or"] = [{"name": {"$regex": search, "$options": "i"}}, {"sku": {"$regex": search, "$options": "i"}}]
    if category:
        q["category_id"] = category
    if status:
        q["status"] = status
    items = await db.products.find(q, {"_id": 0}).sort("created_at", -1).to_list(2000)
    if stock == "low":
        items = [p for p in items if any(v.get("stock", 0) <= v.get("low_stock_threshold", 5) for v in p.get("variations", []))]
    elif stock == "out":
        items = [p for p in items if sum(v.get("stock", 0) for v in p.get("variations", [])) == 0]
    total = len(items)
    start = (page - 1) * limit
    return {"items": items[start:start + limit], "total": total, "pages": max(1, -(-total // limit))}


@router.get("/products/export")
async def export_products():
    items = await db.products.find({}, {"_id": 0}).to_list(5000)
    out = io.StringIO()
    w = csv.writer(out)
    w.writerow(["id", "name", "slug", "sku", "brand", "category_id", "status", "regular_price", "sale_price", "tags", "variations_json"])
    for p in items:
        w.writerow([p["id"], p["name"], p["slug"], p.get("sku", ""), p.get("brand", ""), p.get("category_id", ""),
                    p.get("status", ""), p.get("regular_price", ""), p.get("sale_price", ""),
                    "|".join(p.get("tags", [])), json.dumps(p.get("variations", []))])
    return Response(content=out.getvalue(), media_type="text/csv",
                    headers={"Content-Disposition": "attachment; filename=spawncraft-products.csv"})


@router.post("/products/import")
async def import_products(file: UploadFile = File(...)):
    content = (await file.read()).decode("utf-8-sig")
    reader = csv.DictReader(io.StringIO(content))
    updated, created = 0, 0
    for row in reader:
        pid = row.get("id", "").strip()
        update = {}
        for k in ["name", "sku", "brand", "category_id", "status"]:
            if row.get(k):
                update[k] = row[k]
        for k in ["regular_price", "sale_price"]:
            if row.get(k):
                try:
                    update[k] = float(row[k])
                except ValueError:
                    pass
        if row.get("tags"):
            update["tags"] = [t.strip() for t in row["tags"].split("|") if t.strip()]
        if row.get("variations_json"):
            try:
                update["variations"] = json.loads(row["variations_json"])
            except json.JSONDecodeError:
                pass
        if pid and await db.products.find_one({"id": pid}):
            update["updated_at"] = now_iso()
            await db.products.update_one({"id": pid}, {"$set": update})
            updated += 1
        elif update.get("name"):
            update.update({"id": new_id(), "slug": slugify(update["name"]), "status": update.get("status", "draft"),
                           "images": [], "variations": update.get("variations", []), "specifications": [],
                           "tags": update.get("tags", []), "created_at": now_iso(), "updated_at": now_iso(),
                           "rating_avg": 0, "rating_count": 0, "sold_count": 0, "views": 0})
            await db.products.insert_one(dict(update))
            created += 1
    return {"updated": updated, "created": created}


@router.get("/products/{product_id}")
async def admin_get_product(product_id: str):
    p = await db.products.find_one({"id": product_id}, {"_id": 0})
    if not p:
        raise HTTPException(404, "Product not found")
    return p


@router.post("/products")
async def create_product(request: Request):
    body = await request.json()
    if not body.get("name"):
        raise HTTPException(400, "Product name is required")
    p = {k: body.get(k) for k in PRODUCT_FIELDS}
    p["slug"] = slugify(body.get("slug") or body["name"])
    if await db.products.find_one({"slug": p["slug"]}):
        p["slug"] += "-" + new_id()[:4]
    for v in (p.get("variations") or []):
        v.setdefault("id", new_id())
    p.update({"id": new_id(), "status": p.get("status") or "draft", "tags": p.get("tags") or [],
              "images": p.get("images") or [], "variations": p.get("variations") or [],
              "specifications": p.get("specifications") or [], "created_at": now_iso(), "updated_at": now_iso(),
              "rating_avg": 0, "rating_count": 0, "sold_count": 0, "views": 0})
    await db.products.insert_one(dict(p))
    return p


@router.put("/products/{product_id}")
async def update_product(product_id: str, request: Request):
    body = await request.json()
    existing = await db.products.find_one({"id": product_id}, {"_id": 0})
    if not existing:
        raise HTTPException(404, "Product not found")
    update = {k: body[k] for k in PRODUCT_FIELDS if k in body}
    if "slug" in update:
        update["slug"] = slugify(update["slug"] or update.get("name", existing["name"]))
        dup = await db.products.find_one({"slug": update["slug"], "id": {"$ne": product_id}})
        if dup:
            update["slug"] += "-" + new_id()[:4]
    for v in (update.get("variations") or []):
        v.setdefault("id", new_id())
    update["updated_at"] = now_iso()
    await db.products.update_one({"id": product_id}, {"$set": update})
    return await db.products.find_one({"id": product_id}, {"_id": 0})


@router.post("/products/{product_id}/duplicate")
async def duplicate_product(product_id: str):
    p = await db.products.find_one({"id": product_id}, {"_id": 0})
    if not p:
        raise HTTPException(404, "Product not found")
    p["id"] = new_id()
    p["name"] += " (Copy)"
    p["slug"] = slugify(p["name"]) + "-" + new_id()[:4]
    p["sku"] = (p.get("sku") or "") + "-COPY"
    p["status"] = "draft"
    p["created_at"] = p["updated_at"] = now_iso()
    p.update({"rating_avg": 0, "rating_count": 0, "sold_count": 0, "views": 0})
    for v in p.get("variations", []):
        v["id"] = new_id()
    await db.products.insert_one(dict(p))
    return p


@router.delete("/products/{product_id}")
async def delete_product(product_id: str):
    res = await db.products.delete_one({"id": product_id})
    if res.deleted_count == 0:
        raise HTTPException(404, "Product not found")
    return {"success": True}


# ---------- Upload ----------
@router.post("/upload")
async def upload_image(file: UploadFile = File(...)):
    ext = (file.filename or "img").split(".")[-1].lower()
    if ext not in ["jpg", "jpeg", "png", "webp", "gif"]:
        raise HTTPException(400, "Only image files are allowed (jpg, png, webp, gif)")
    data = await file.read()
    if len(data) > 8 * 1024 * 1024:
        raise HTTPException(400, "Image must be under 8MB")
    path = f"{APP_NAME}/products/{uuid.uuid4().hex}.{ext}"
    mime = {"jpg": "image/jpeg", "jpeg": "image/jpeg", "png": "image/png", "webp": "image/webp", "gif": "image/gif"}[ext]
    result = put_object(path, data, mime)
    await db.files.insert_one({"id": new_id(), "storage_path": result["path"], "original_filename": file.filename,
                               "content_type": mime, "size": result["size"], "is_deleted": False, "created_at": now_iso()})
    return {"url": f"/api/img/{result['path']}"}


@img_router.get("/img/{path:path}")
async def serve_image(path: str):
    rec = await db.files.find_one({"storage_path": path, "is_deleted": False}, {"_id": 0})
    if not rec:
        raise HTTPException(404, "Image not found")
    data, ct = get_object(path)
    return Response(content=data, media_type=rec.get("content_type", ct),
                    headers={"Cache-Control": "public, max-age=86400"})


# ---------- Categories ----------
@router.post("/categories")
async def create_category(request: Request):
    body = await request.json()
    if not body.get("name"):
        raise HTTPException(400, "Category name required")
    count = await db.categories.count_documents({})
    c = {"id": new_id(), "name": body["name"], "slug": slugify(body.get("slug") or body["name"]),
         "description": body.get("description", ""), "image": body.get("image", ""),
         "parent_id": body.get("parent_id"), "order": body.get("order", count), "active": body.get("active", True),
         "seo_title": body.get("seo_title", ""), "seo_description": body.get("seo_description", ""), "created_at": now_iso()}
    await db.categories.insert_one(dict(c))
    return c


@router.get("/categories")
async def admin_categories():
    return await db.categories.find({}, {"_id": 0}).sort("order", 1).to_list(200)


@router.put("/categories/{cat_id}")
async def update_category(cat_id: str, request: Request):
    body = await request.json()
    update = {k: body[k] for k in ["name", "slug", "description", "image", "parent_id", "order", "active", "seo_title", "seo_description"] if k in body}
    if "slug" in update:
        update["slug"] = slugify(update["slug"])
    await db.categories.update_one({"id": cat_id}, {"$set": update})
    return await db.categories.find_one({"id": cat_id}, {"_id": 0})


@router.delete("/categories/{cat_id}")
async def delete_category(cat_id: str):
    n = await db.products.count_documents({"category_id": cat_id})
    if n > 0:
        raise HTTPException(400, f"Cannot delete: {n} products use this category. Move them first.")
    await db.categories.delete_one({"id": cat_id})
    return {"success": True}


# ---------- Orders ----------
@router.get("/orders")
async def admin_orders(status: str = "", search: str = "", page: int = 1, limit: int = 20):
    q = {}
    if status:
        q["status"] = status
    if search:
        q["$or"] = [{"order_number": {"$regex": search, "$options": "i"}},
                    {"customer.name": {"$regex": search, "$options": "i"}},
                    {"customer.phone": {"$regex": search, "$options": "i"}}]
    total = await db.orders.count_documents(q)
    items = await db.orders.find(q, {"_id": 0}).sort("created_at", -1).skip((page - 1) * limit).limit(limit).to_list(limit)
    return {"items": items, "total": total, "pages": max(1, -(-total // limit))}


@router.put("/orders/{order_id}")
async def update_order(order_id: str, request: Request):
    body = await request.json()
    order = await db.orders.find_one({"id": order_id}, {"_id": 0})
    if not order:
        raise HTTPException(404, "Order not found")
    update = {}
    if body.get("status") and body["status"] != order["status"]:
        update["status"] = body["status"]
        timeline = order["timeline"] + [{"status": body["status"], "at": now_iso(), "note": body.get("note", "")}]
        update["timeline"] = timeline
        if body["status"] == "delivered" and order["payment_method"] == "cod":
            update["payment_status"] = "paid"
        if body["status"] in ("cancelled", "refunded") and order["status"] not in ("cancelled", "refunded"):
            for it in order["items"]:
                if it.get("variation_id"):
                    await db.products.update_one({"id": it["product_id"], "variations.id": it["variation_id"]},
                                                 {"$inc": {"variations.$.stock": it["qty"], "sold_count": -it["qty"]}})
        if body["status"] == "refunded":
            update["payment_status"] = "refunded"
    for k in ["courier", "tracking_number", "payment_status"]:
        if k in body:
            update[k] = body[k]
    await db.orders.update_one({"id": order_id}, {"$set": update})
    return await db.orders.find_one({"id": order_id}, {"_id": 0})


# ---------- Customers ----------
@router.get("/customers")
async def admin_customers():
    users = await db.users.find({"role": "customer"}, {"_id": 0, "password_hash": 0}).sort("created_at", -1).to_list(1000)
    for u in users:
        u["order_count"] = await db.orders.count_documents({"user_id": u["id"]})
    return users


# ---------- Reviews ----------
@router.get("/reviews")
async def admin_reviews(status: str = ""):
    q = {"status": status} if status else {}
    return await db.reviews.find(q, {"_id": 0}).sort("created_at", -1).to_list(500)


@router.put("/reviews/{review_id}")
async def update_review(review_id: str, request: Request):
    body = await request.json()
    r = await db.reviews.find_one({"id": review_id}, {"_id": 0})
    if not r:
        raise HTTPException(404, "Review not found")
    update = {k: body[k] for k in ["status", "featured"] if k in body}
    await db.reviews.update_one({"id": review_id}, {"$set": update})
    approved = await db.reviews.find({"product_id": r["product_id"], "status": "approved"}, {"_id": 0, "rating": 1}).to_list(1000)
    avg = round(sum(x["rating"] for x in approved) / len(approved), 1) if approved else 0
    await db.products.update_one({"id": r["product_id"]}, {"$set": {"rating_avg": avg, "rating_count": len(approved)}})
    return {"success": True}


@router.delete("/reviews/{review_id}")
async def delete_review(review_id: str):
    await db.reviews.delete_one({"id": review_id})
    return {"success": True}


# ---------- Coupons ----------
@router.get("/coupons")
async def admin_coupons():
    return await db.coupons.find({}, {"_id": 0}).sort("created_at", -1).to_list(200)


@router.post("/coupons")
async def create_coupon(request: Request):
    body = await request.json()
    code = (body.get("code") or "").upper().strip()
    if not code:
        raise HTTPException(400, "Coupon code required")
    if await db.coupons.find_one({"code": code}):
        raise HTTPException(400, "Coupon code already exists")
    c = {"id": new_id(), "code": code, "type": body.get("type", "percent"), "value": float(body.get("value", 0)),
         "min_order": float(body.get("min_order", 0)), "usage_limit": body.get("usage_limit"),
         "used_count": 0, "expires_at": body.get("expires_at"), "active": body.get("active", True),
         "first_order_only": body.get("first_order_only", False), "created_at": now_iso()}
    await db.coupons.insert_one(dict(c))
    return c


@router.put("/coupons/{coupon_id}")
async def update_coupon(coupon_id: str, request: Request):
    body = await request.json()
    update = {k: body[k] for k in ["type", "value", "min_order", "usage_limit", "expires_at", "active", "first_order_only"] if k in body}
    await db.coupons.update_one({"id": coupon_id}, {"$set": update})
    return await db.coupons.find_one({"id": coupon_id}, {"_id": 0})


@router.delete("/coupons/{coupon_id}")
async def delete_coupon(coupon_id: str):
    await db.coupons.delete_one({"id": coupon_id})
    return {"success": True}


# ---------- Enquiries / Newsletter / Contact ----------
@router.get("/wholesale")
async def admin_wholesale():
    return await db.wholesale_enquiries.find({}, {"_id": 0}).sort("created_at", -1).to_list(500)


@router.put("/wholesale/{eid}")
async def update_wholesale(eid: str, request: Request):
    body = await request.json()
    await db.wholesale_enquiries.update_one({"id": eid}, {"$set": {"status": body.get("status", "new")}})
    return {"success": True}


@router.get("/contact")
async def admin_contact():
    return await db.contact_messages.find({}, {"_id": 0}).sort("created_at", -1).to_list(500)


@router.get("/newsletter")
async def admin_newsletter():
    return await db.newsletter.find({}, {"_id": 0}).sort("created_at", -1).to_list(2000)


# ---------- Guides / FAQs / Pages ----------
@router.get("/guides")
async def admin_guides():
    return await db.guides.find({}, {"_id": 0}).sort("order", 1).to_list(500)


@router.post("/guides")
async def create_guide(request: Request):
    body = await request.json()
    if not body.get("title"):
        raise HTTPException(400, "Title required")
    g = {"id": new_id(), "title": body["title"], "slug": slugify(body.get("slug") or body["title"]),
         "category": body.get("category", "Guides"), "excerpt": body.get("excerpt", ""),
         "content": body.get("content", ""), "image": body.get("image", ""), "status": body.get("status", "published"),
         "order": body.get("order", 99), "seo_title": body.get("seo_title", ""),
         "seo_description": body.get("seo_description", ""), "created_at": now_iso()}
    await db.guides.insert_one(dict(g))
    return g


@router.put("/guides/{gid}")
async def update_guide(gid: str, request: Request):
    body = await request.json()
    update = {k: body[k] for k in ["title", "slug", "category", "excerpt", "content", "image", "status", "order", "seo_title", "seo_description"] if k in body}
    if "slug" in update:
        update["slug"] = slugify(update["slug"])
    await db.guides.update_one({"id": gid}, {"$set": update})
    return await db.guides.find_one({"id": gid}, {"_id": 0})


@router.delete("/guides/{gid}")
async def delete_guide(gid: str):
    await db.guides.delete_one({"id": gid})
    return {"success": True}


@router.post("/faqs")
async def create_faq(request: Request):
    body = await request.json()
    f = {"id": new_id(), "question": body.get("question", ""), "answer": body.get("answer", ""),
         "order": body.get("order", 99), "active": body.get("active", True)}
    await db.faqs.insert_one(dict(f))
    return f


@router.put("/faqs/{fid}")
async def update_faq(fid: str, request: Request):
    body = await request.json()
    update = {k: body[k] for k in ["question", "answer", "order", "active"] if k in body}
    await db.faqs.update_one({"id": fid}, {"$set": update})
    return {"success": True}


@router.delete("/faqs/{fid}")
async def delete_faq(fid: str):
    await db.faqs.delete_one({"id": fid})
    return {"success": True}


@router.get("/pages")
async def admin_pages():
    return await db.pages.find({}, {"_id": 0}).to_list(50)


@router.put("/pages/{slug}")
async def update_page(slug: str, request: Request):
    body = await request.json()
    await db.pages.update_one({"slug": slug}, {"$set": {"title": body.get("title"), "content": body.get("content"), "updated_at": now_iso()}}, upsert=True)
    return {"success": True}


# ---------- Settings ----------
@router.put("/settings")
async def update_settings(request: Request):
    body = await request.json()
    body.pop("id", None)
    body.pop("_id", None)
    await db.settings.update_one({"id": "business"}, {"$set": body}, upsert=True)
    return await db.settings.find_one({"id": "business"}, {"_id": 0})
