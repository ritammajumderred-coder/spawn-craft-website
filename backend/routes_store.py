import random
import string
import uuid
from datetime import datetime, timezone
from fastapi import APIRouter, Request, HTTPException, Depends, Response, UploadFile, File
from core import db, new_id, now_iso, get_current_user, get_user_optional, put_object, APP_NAME

router = APIRouter(prefix="/api", tags=["store"])

ORDER_STATUSES = ["placed", "confirmed", "processing", "packed", "shipped", "out_for_delivery", "delivered", "cancelled", "refunded"]


def sale_active(p):
    return p.get("sale_price") is not None and p["sale_price"] > 0 and p["sale_price"] < p.get("regular_price", 0)


def product_card(p):
    total_stock = sum(v.get("stock", 0) for v in p.get("variations", [])) if p.get("variations") else 1
    return {
        "id": p["id"], "name": p["name"], "slug": p["slug"], "short_description": p.get("short_description", ""),
        "category_id": p.get("category_id"), "brand": p.get("brand", ""),
        "image": (p.get("images") or [{}])[0].get("url", ""),
        "regular_price": p.get("regular_price"), "sale_price": p.get("sale_price"),
        "on_sale": sale_active(p), "rating_avg": p.get("rating_avg", 0), "rating_count": p.get("rating_count", 0),
        "variations": [{"id": v["id"], "label": v["label"], "price": v["price"], "sale_price": v.get("sale_price"), "stock": v.get("stock", 0)} for v in p.get("variations", [])],
        "in_stock": total_stock > 0 and p.get("status") != "out_of_stock",
        "status": p.get("status"), "featured": p.get("featured", False), "bestseller": p.get("bestseller", False),
        "created_at": p.get("created_at"),
    }


@router.get("/settings")
async def get_settings():
    s = await db.settings.find_one({"id": "business"}, {"_id": 0})
    return s or {}


@router.get("/categories")
async def get_categories():
    cats = await db.categories.find({"active": True}, {"_id": 0}).sort("order", 1).to_list(200)
    counts = {}
    async for row in db.products.aggregate([{"$match": {"status": "published"}}, {"$group": {"_id": "$category_id", "n": {"$sum": 1}}}]):
        counts[row["_id"]] = row["n"]
    for c in cats:
        c["product_count"] = counts.get(c["id"], 0)
    return cats


@router.get("/products")
async def list_products(search: str = "", category: str = "", sort: str = "newest",
                        min_price: float = 0, max_price: float = 0, in_stock: bool = False,
                        on_sale: bool = False, featured: bool = False, bestseller: bool = False,
                        page: int = 1, limit: int = 24):
    q = {"status": "published"}
    if search:
        q["$or"] = [{"name": {"$regex": search, "$options": "i"}},
                    {"tags": {"$regex": search, "$options": "i"}},
                    {"sku": {"$regex": search, "$options": "i"}},
                    {"short_description": {"$regex": search, "$options": "i"}}]
    if category:
        cat = await db.categories.find_one({"slug": category}, {"_id": 0})
        q["category_id"] = cat["id"] if cat else category
    if featured:
        q["featured"] = True
    if bestseller:
        q["bestseller"] = True
    if on_sale:
        q["$and"] = [{"sale_price": {"$ne": None}}, {"sale_price": {"$gt": 0}}]
    sort_map = {"newest": [("created_at", -1)], "popular": [("sold_count", -1)], "rating": [("rating_avg", -1)],
                "price_asc": [("regular_price", 1)], "price_desc": [("regular_price", -1)]}
    items = await db.products.find(q, {"_id": 0}).sort(sort_map.get(sort, sort_map["newest"])).to_list(1000)
    cards = [product_card(p) for p in items]
    if min_price:
        cards = [c for c in cards if (c["sale_price"] if c["on_sale"] else c["regular_price"]) >= min_price]
    if max_price:
        cards = [c for c in cards if (c["sale_price"] if c["on_sale"] else c["regular_price"]) <= max_price]
    if in_stock:
        cards = [c for c in cards if c["in_stock"]]
    total = len(cards)
    start = (page - 1) * limit
    return {"items": cards[start:start + limit], "total": total, "page": page, "pages": max(1, -(-total // limit))}


@router.get("/products/suggest")
async def suggest(q: str = ""):
    if not q:
        return []
    items = await db.products.find({"status": "published", "name": {"$regex": q, "$options": "i"}},
                                   {"_id": 0, "name": 1, "slug": 1, "images": 1}).limit(6).to_list(6)
    return [{"name": p["name"], "slug": p["slug"], "image": (p.get("images") or [{}])[0].get("url", "")} for p in items]


@router.get("/products/{slug}")
async def get_product(slug: str):
    p = await db.products.find_one({"slug": slug, "status": {"$in": ["published", "out_of_stock"]}}, {"_id": 0, "cost_price": 0})
    if not p:
        raise HTTPException(404, "Product not found")
    await db.products.update_one({"slug": slug}, {"$inc": {"views": 1}})
    related = await db.products.find({"category_id": p["category_id"], "status": "published", "id": {"$ne": p["id"]}}, {"_id": 0}).limit(4).to_list(4)
    cat = await db.categories.find_one({"id": p["category_id"]}, {"_id": 0})
    return {"product": p, "related": [product_card(r) for r in related], "category": cat}


@router.get("/products/{slug}/reviews")
async def product_reviews(slug: str):
    p = await db.products.find_one({"slug": slug}, {"_id": 0, "id": 1})
    if not p:
        raise HTTPException(404, "Product not found")
    reviews = await db.reviews.find({"product_id": p["id"], "status": "approved"}, {"_id": 0}).sort("created_at", -1).to_list(200)
    breakdown = {str(i): 0 for i in range(1, 6)}
    for r in reviews:
        breakdown[str(r["rating"])] += 1
    return {"reviews": reviews, "breakdown": breakdown, "count": len(reviews)}


@router.post("/reviews")
async def create_review(request: Request, user=Depends(get_current_user)):
    body = await request.json()
    product = await db.products.find_one({"id": body.get("product_id")}, {"_id": 0})
    if not product:
        raise HTTPException(404, "Product not found")
    rating = int(body.get("rating", 0))
    if rating < 1 or rating > 5:
        raise HTTPException(400, "Rating must be 1-5")
    verified = await db.orders.find_one({"user_id": user["id"], "items.product_id": product["id"]}) is not None
    review = {"id": new_id(), "product_id": product["id"], "product_name": product["name"],
              "user_id": user["id"], "user_name": user["name"], "rating": rating,
              "title": body.get("title", ""), "comment": body.get("comment", ""),
              "images": body.get("images", []), "verified_purchase": verified,
              "status": "pending", "featured": False, "created_at": now_iso()}
    await db.reviews.insert_one(dict(review))
    return {"message": "Review submitted for approval", "review": review}


@router.post("/upload/review")
async def upload_review_image(file: UploadFile = File(...), user=Depends(get_current_user)):
    ext = (file.filename or "img").split(".")[-1].lower()
    if ext not in ["jpg", "jpeg", "png", "webp"]:
        raise HTTPException(400, "Only image files are allowed (jpg, png, webp)")
    data = await file.read()
    if len(data) > 5 * 1024 * 1024:
        raise HTTPException(400, "Image must be under 5MB")
    path = f"{APP_NAME}/reviews/{uuid.uuid4().hex}.{ext}"
    mime = {"jpg": "image/jpeg", "jpeg": "image/jpeg", "png": "image/png", "webp": "image/webp"}[ext]
    result = put_object(path, data, mime)
    await db.files.insert_one({"id": new_id(), "storage_path": result["path"], "original_filename": file.filename,
                               "content_type": mime, "size": result["size"], "is_deleted": False,
                               "uploaded_by": user["id"], "created_at": now_iso()})
    return {"url": f"/api/img/{result['path']}"}


@router.post("/coupons/validate")
async def validate_coupon(request: Request):
    body = await request.json()
    code = (body.get("code") or "").upper().strip()
    subtotal = float(body.get("subtotal", 0))
    c = await db.coupons.find_one({"code": code, "active": True}, {"_id": 0})
    if not c:
        raise HTTPException(404, "Invalid coupon code")
    if c.get("expires_at") and datetime.fromisoformat(c["expires_at"]) < datetime.now(timezone.utc):
        raise HTTPException(400, "This coupon has expired")
    if c.get("usage_limit") and c.get("used_count", 0) >= c["usage_limit"]:
        raise HTTPException(400, "Coupon usage limit reached")
    if subtotal < c.get("min_order", 0):
        raise HTTPException(400, f"Minimum order of ₹{c['min_order']:.0f} required for this coupon")
    discount = round(subtotal * c["value"] / 100, 2) if c["type"] == "percent" else min(c["value"], subtotal)
    return {"code": code, "discount": discount, "type": c["type"], "value": c["value"]}


def gen_order_number():
    return "SC" + datetime.now(timezone.utc).strftime("%y%m%d") + "".join(random.choices(string.digits, k=4))


@router.post("/orders")
async def create_order(request: Request):
    user = await get_user_optional(request)
    body = await request.json()
    items_in = body.get("items", [])
    customer = body.get("customer", {})
    for f in ["name", "phone", "address", "city", "state", "pincode"]:
        if not customer.get(f):
            raise HTTPException(400, f"Missing field: {f}")
    if not items_in:
        raise HTTPException(400, "Cart is empty")
    settings = await db.settings.find_one({"id": "business"}, {"_id": 0}) or {}
    items, subtotal = [], 0.0
    for it in items_in:
        p = await db.products.find_one({"id": it["product_id"], "status": "published"}, {"_id": 0})
        if not p:
            raise HTTPException(400, "A product in your cart is no longer available")
        qty = max(1, int(it.get("qty", 1)))
        var = next((v for v in p.get("variations", []) if v["id"] == it.get("variation_id")), None)
        if var:
            if var.get("stock", 0) < qty:
                raise HTTPException(400, f"Insufficient stock for {p['name']} ({var['label']})")
            price = var["sale_price"] if var.get("sale_price") else var["price"]
            label, sku = var["label"], var.get("sku", p.get("sku"))
        else:
            price = p["sale_price"] if sale_active(p) else p["regular_price"]
            label, sku = "", p.get("sku", "")
        line_total = round(price * qty, 2)
        subtotal += line_total
        items.append({"product_id": p["id"], "product_name": p["name"], "slug": p["slug"],
                      "image": (p.get("images") or [{}])[0].get("url", ""), "variation_id": it.get("variation_id"),
                      "variation_label": label, "sku": sku, "price": price, "qty": qty,
                      "tax_percent": p.get("tax_percent", 0), "total": line_total})
    discount = 0.0
    coupon_code = (body.get("coupon_code") or "").upper().strip()
    if coupon_code:
        c = await db.coupons.find_one({"code": coupon_code, "active": True}, {"_id": 0})
        if c and subtotal >= c.get("min_order", 0):
            discount = round(subtotal * c["value"] / 100, 2) if c["type"] == "percent" else min(c["value"], subtotal)
            await db.coupons.update_one({"code": coupon_code}, {"$inc": {"used_count": 1}})
        else:
            coupon_code = ""
    tax = round(sum(i["total"] * i["tax_percent"] / 100 for i in items), 2)
    shipping = 0.0 if subtotal - discount >= settings.get("free_shipping_threshold", 999) else settings.get("shipping_charge", 60)
    total = round(subtotal - discount + tax + shipping, 2)
    payment_method = body.get("payment_method", "cod")
    if payment_method == "cod":
        if not settings.get("cod_enabled", True):
            raise HTTPException(400, "Cash on Delivery is currently unavailable")
        if settings.get("cod_max_order") and total > settings["cod_max_order"]:
            raise HTTPException(400, f"COD is available only for orders up to ₹{settings['cod_max_order']:.0f}")
        if total < settings.get("cod_min_order", 0):
            raise HTTPException(400, f"COD requires a minimum order of ₹{settings['cod_min_order']:.0f}")
    order = {"id": new_id(), "order_number": gen_order_number(), "user_id": user["id"] if user else None,
             "customer": customer, "items": items, "subtotal": round(subtotal, 2), "discount": discount,
             "coupon_code": coupon_code, "tax": tax, "shipping": shipping, "total": total,
             "payment_method": payment_method, "payment_status": "pending",
             "status": "placed", "courier": "", "tracking_number": "",
             "timeline": [{"status": "placed", "at": now_iso(), "note": "Order placed"}],
             "created_at": now_iso()}
    # reduce stock
    for it in items:
        if it["variation_id"]:
            await db.products.update_one({"id": it["product_id"], "variations.id": it["variation_id"]},
                                         {"$inc": {"variations.$.stock": -it["qty"], "sold_count": it["qty"]}})
        else:
            await db.products.update_one({"id": it["product_id"]}, {"$inc": {"sold_count": it["qty"]}})
    await db.orders.insert_one(dict(order))
    return order


@router.get("/orders/track")
async def track_order(order_number: str, phone: str):
    order = await db.orders.find_one({"order_number": order_number.upper().strip()}, {"_id": 0})
    if not order or order["customer"]["phone"][-10:] != phone.strip()[-10:]:
        raise HTTPException(404, "Order not found. Check your Order ID and phone number.")
    return order


@router.get("/my/orders")
async def my_orders(user=Depends(get_current_user)):
    return await db.orders.find({"user_id": user["id"]}, {"_id": 0}).sort("created_at", -1).to_list(200)


@router.get("/my/orders/{order_id}")
async def my_order(order_id: str, user=Depends(get_current_user)):
    order = await db.orders.find_one({"id": order_id}, {"_id": 0})
    if not order or (order.get("user_id") != user["id"] and user.get("role") != "admin"):
        raise HTTPException(404, "Order not found")
    return order


@router.get("/my/wishlist")
async def get_wishlist(user=Depends(get_current_user)):
    wl = await db.wishlists.find({"user_id": user["id"]}, {"_id": 0}).to_list(200)
    ids = [w["product_id"] for w in wl]
    products = await db.products.find({"id": {"$in": ids}, "status": "published"}, {"_id": 0}).to_list(200)
    return [product_card(p) for p in products]


@router.post("/my/wishlist/{product_id}")
async def add_wishlist(product_id: str, user=Depends(get_current_user)):
    if not await db.wishlists.find_one({"user_id": user["id"], "product_id": product_id}):
        await db.wishlists.insert_one({"id": new_id(), "user_id": user["id"], "product_id": product_id, "created_at": now_iso()})
    return {"success": True}


@router.delete("/my/wishlist/{product_id}")
async def remove_wishlist(product_id: str, user=Depends(get_current_user)):
    await db.wishlists.delete_one({"user_id": user["id"], "product_id": product_id})
    return {"success": True}


@router.put("/my/profile")
async def update_profile(request: Request, user=Depends(get_current_user)):
    body = await request.json()
    update = {k: body[k] for k in ["name", "phone", "addresses"] if k in body}
    await db.users.update_one({"id": user["id"]}, {"$set": update})
    u = await db.users.find_one({"id": user["id"]}, {"_id": 0, "password_hash": 0})
    return u


@router.get("/guides")
async def list_guides(category: str = ""):
    q = {"status": "published"}
    if category:
        q["category"] = category
    return await db.guides.find(q, {"_id": 0, "content": 0}).sort("order", 1).to_list(200)


@router.get("/guides/{slug}")
async def get_guide(slug: str):
    g = await db.guides.find_one({"slug": slug, "status": "published"}, {"_id": 0})
    if not g:
        raise HTTPException(404, "Guide not found")
    return g


@router.get("/faqs")
async def list_faqs():
    return await db.faqs.find({"active": True}, {"_id": 0}).sort("order", 1).to_list(200)


@router.get("/pages/{slug}")
async def get_page(slug: str):
    p = await db.pages.find_one({"slug": slug}, {"_id": 0})
    if not p:
        raise HTTPException(404, "Page not found")
    return p


@router.post("/wholesale")
async def wholesale_enquiry(request: Request):
    body = await request.json()
    for f in ["name", "phone"]:
        if not body.get(f):
            raise HTTPException(400, f"Missing field: {f}")
    doc = {"id": new_id(), "status": "new", "created_at": now_iso(),
           **{k: body.get(k, "") for k in ["name", "business_name", "phone", "email", "location", "product", "quantity", "message"]}}
    await db.wholesale_enquiries.insert_one(dict(doc))
    return {"message": "Enquiry received. We will contact you soon."}


@router.post("/contact")
async def contact(request: Request):
    body = await request.json()
    for f in ["name", "message"]:
        if not body.get(f):
            raise HTTPException(400, f"Missing field: {f}")
    doc = {"id": new_id(), "status": "new", "created_at": now_iso(),
           **{k: body.get(k, "") for k in ["name", "phone", "email", "subject", "message"]}}
    await db.contact_messages.insert_one(dict(doc))
    return {"message": "Message sent. We will get back to you soon."}


@router.post("/newsletter")
async def newsletter(request: Request):
    body = await request.json()
    email = (body.get("email") or "").lower().strip()
    if "@" not in email:
        raise HTTPException(400, "Valid email required")
    if not await db.newsletter.find_one({"email": email}):
        await db.newsletter.insert_one({"id": new_id(), "email": email, "created_at": now_iso()})
    return {"message": "Subscribed successfully"}


@router.get("/sitemap.xml")
async def sitemap(request: Request):
    base = str(request.base_url).rstrip("/")
    urls = ["/", "/shop", "/guides", "/wholesale", "/about", "/contact", "/faq"]
    for p in await db.products.find({"status": "published"}, {"_id": 0, "slug": 1}).to_list(2000):
        urls.append(f"/products/{p['slug']}")
    for c in await db.categories.find({"active": True}, {"_id": 0, "slug": 1}).to_list(200):
        urls.append(f"/shop?category={c['slug']}")
    for g in await db.guides.find({"status": "published"}, {"_id": 0, "slug": 1}).to_list(500):
        urls.append(f"/guides/{g['slug']}")
    xml = '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'
    xml += "".join(f"<url><loc>{base}{u}</loc></url>" for u in urls) + "</urlset>"
    return Response(content=xml, media_type="application/xml")
