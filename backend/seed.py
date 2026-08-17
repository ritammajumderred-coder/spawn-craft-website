import os
from core import db, new_id, now_iso, hash_password

IMG = {
    "mushroom": "https://images.unsplash.com/photo-1550824730-05ededc35e7a?crop=entropy&cs=srgb&fm=jpg&q=85&w=1200",
    "mushroom2": "https://images.unsplash.com/photo-1621455799534-deab8a1c1d89?crop=entropy&cs=srgb&fm=jpg&q=85&w=1200",
    "veg": "https://images.unsplash.com/photo-1597362925123-77861d3fbac7?crop=entropy&cs=srgb&fm=jpg&q=85&w=1200",
    "veg2": "https://images.unsplash.com/photo-1566385101042-1a0aa0c1268c?crop=entropy&cs=srgb&fm=jpg&q=85&w=1200",
    "flower": "https://images.unsplash.com/photo-1470509037663-253afd7f0f51?crop=entropy&cs=srgb&fm=jpg&q=85&w=1200",
    "fruit": "https://images.unsplash.com/photo-1587049352846-4a222e784d38?crop=entropy&cs=srgb&fm=jpg&q=85&w=1200",
    "agri": "https://images.unsplash.com/photo-1625246333195-78d9c38ad449?crop=entropy&cs=srgb&fm=jpg&q=85&w=1200",
    "supplies": "https://images.unsplash.com/photo-1416879595882-3373a0480b5b?crop=entropy&cs=srgb&fm=jpg&q=85&w=1200",
}

DEFAULT_SETTINGS = {
    "id": "business",
    "brand_name": "SpawnCraft",
    "tagline": "Quality Spawn & Seeds for Better Growth",
    "logo_url": "/spawncraft-logo.png",
    "phone": "", "whatsapp": "", "email": "", "address": "", "gstin": "", "business_hours": "",
    "social": {"facebook": "", "instagram": "", "youtube": "", "twitter": ""},
    "hero_title": "Quality Spawn & Seeds for Better Growth",
    "hero_subtitle": "Explore mushroom spawn, vegetable seeds, flower seeds, fruit seeds and agricultural products for growers, farmers and cultivation enthusiasts.",
    "hero_image": IMG["mushroom"],
    "trust_points": [
        {"title": "Quality Focused", "text": "Carefully prepared spawn and seeds for better germination and growth."},
        {"title": "Grower Support", "text": "Guides and support for beginners and commercial growers alike."},
        {"title": "Pan-India Delivery", "text": "Careful packaging and shipping across India."},
        {"title": "Wholesale Friendly", "text": "Bulk pricing available for farms, distributors and resellers."},
    ],
    "shipping_charge": 60.0, "free_shipping_threshold": 999.0, "dispatch_time": "1-2 business days",
    "cod_enabled": True, "cod_min_order": 0.0, "cod_max_order": 5000.0,
    "announcement": "",
    "analytics": {"ga_id": "", "meta_pixel_id": ""},
}

CATS = [
    ("Mushroom Spawn", "mushroom-spawn", "Premium mushroom spawn for home and commercial cultivation.", IMG["mushroom"]),
    ("Vegetable Seeds", "vegetable-seeds", "Quality vegetable seeds for kitchen gardens and farms.", IMG["veg"]),
    ("Flower Seeds", "flower-seeds", "Beautiful flower seeds for gardens and landscaping.", IMG["flower"]),
    ("Fruit Seeds", "fruit-seeds", "Fruit seeds for orchards and home growing.", IMG["fruit"]),
    ("Agricultural Seeds", "agricultural-seeds", "Farming and field crop seeds.", IMG["agri"]),
    ("Cultivation Supplies", "cultivation-supplies", "Supplies and equipment for cultivation.", IMG["supplies"]),
]


def _var(label, price, sale, stock, weight, sku):
    return {"id": new_id(), "label": label, "price": price, "sale_price": sale,
            "sku": sku, "stock": stock, "weight": weight, "image": "", "available": True,
            "low_stock_threshold": 5}


def demo_products(cat_ids):
    ms = cat_ids["mushroom-spawn"]
    vs = cat_ids["vegetable-seeds"]
    fs = cat_ids["flower-seeds"]
    fr = cat_ids["fruit-seeds"]
    return [
        {
            "name": "SpawnCraft Oyster Mushroom Spawn", "slug": "oyster-mushroom-spawn",
            "sku": "SC-OMS", "brand": "SpawnCraft", "category_id": ms, "subcategory": "Oyster Mushroom Spawn",
            "short_description": "Fresh oyster mushroom spawn (mushroom seed) prepared for reliable colonization on straw and other substrates.",
            "description": "<h2>Oyster Mushroom Spawn</h2><p>SpawnCraft oyster mushroom spawn is prepared on sterilized grain for strong, fast colonization. Suitable for beginners and commercial growers.</p><ul><li>Use with pasteurized straw or suitable substrate</li><li>Store in a cool place and use fresh for best results</li><li>Follow our cultivation guide for step-by-step instructions</li></ul>",
            "tags": ["oyster", "mushroom spawn", "mushroom seed", "oyster mushroom seed"],
            "status": "published", "featured": True, "bestseller": True, "is_demo": True,
            "images": [{"url": IMG["mushroom"], "alt": "Oyster mushroom spawn"}, {"url": IMG["mushroom2"], "alt": "Fresh oyster mushrooms"}],
            "regular_price": 120.0, "sale_price": 99.0, "cost_price": 0.0, "tax_percent": 0.0,
            "min_qty": 1, "max_qty": 20,
            "variations": [
                _var("500g", 120.0, 99.0, 50, "500g", "SC-OMS-500"),
                _var("1kg", 220.0, 189.0, 40, "1kg", "SC-OMS-1K"),
                _var("2kg", 420.0, 359.0, 25, "2kg", "SC-OMS-2K"),
                _var("5kg", 999.0, 849.0, 10, "5kg", "SC-OMS-5K"),
            ],
            "specifications": [
                {"key": "Mushroom Variety", "value": "Oyster (Pleurotus)"},
                {"key": "Spawn Type", "value": "Grain spawn"},
                {"key": "Suitable Substrate", "value": "Pasteurized straw, agricultural residues"},
                {"key": "Storage", "value": "Cool, dry place; refrigerate for longer storage"},
                {"key": "Packaging", "value": "Food-grade sealed bag"},
            ],
            "seo_title": "Buy Oyster Mushroom Spawn Online | SpawnCraft",
            "seo_description": "Order fresh oyster mushroom spawn (mushroom seed) online from SpawnCraft. Quality grain spawn for home and commercial mushroom farming.",
        },
        {
            "name": "SpawnCraft Milky Mushroom Spawn", "slug": "milky-mushroom-spawn",
            "sku": "SC-MMS", "brand": "SpawnCraft", "category_id": ms, "subcategory": "Other Mushroom Spawn",
            "short_description": "Milky mushroom spawn suited for warm-climate cultivation.",
            "description": "<h2>Milky Mushroom Spawn</h2><p>Milky mushroom (Calocybe indica) spawn, well suited to warm Indian climates.</p>",
            "tags": ["milky", "mushroom spawn"], "status": "published", "featured": False, "bestseller": False, "is_demo": True,
            "images": [{"url": IMG["mushroom2"], "alt": "Milky mushroom spawn"}],
            "regular_price": 150.0, "sale_price": None, "cost_price": 0.0, "tax_percent": 0.0, "min_qty": 1, "max_qty": 20,
            "variations": [_var("500g", 150.0, None, 30, "500g", "SC-MMS-500"), _var("1kg", 280.0, None, 20, "1kg", "SC-MMS-1K")],
            "specifications": [{"key": "Mushroom Variety", "value": "Milky (Calocybe indica)"}, {"key": "Spawn Type", "value": "Grain spawn"}],
            "seo_title": "Milky Mushroom Spawn | SpawnCraft", "seo_description": "Buy milky mushroom spawn online from SpawnCraft.",
        },
        {
            "name": "SpawnCraft Tomato Hybrid Seeds", "slug": "tomato-hybrid-seeds",
            "sku": "SC-TOM", "brand": "SpawnCraft", "category_id": vs, "subcategory": "Tomato",
            "short_description": "Hybrid tomato seeds for high-yield kitchen gardens and farms.",
            "description": "<h2>Tomato Hybrid Seeds</h2><p>Quality hybrid tomato seeds with good germination.</p><ul><li>Sow in well-drained soil</li><li>Water regularly</li></ul>",
            "tags": ["tomato", "vegetable seeds"], "status": "published", "featured": True, "bestseller": True, "is_demo": True,
            "images": [{"url": IMG["veg"], "alt": "Tomato seeds"}],
            "regular_price": 60.0, "sale_price": 49.0, "cost_price": 0.0, "tax_percent": 0.0, "min_qty": 1, "max_qty": 50,
            "variations": [_var("10g", 60.0, 49.0, 100, "10g", "SC-TOM-10"), _var("25g", 130.0, 110.0, 60, "25g", "SC-TOM-25"), _var("50g", 240.0, 199.0, 40, "50g", "SC-TOM-50")],
            "specifications": [{"key": "Crop Type", "value": "Vegetable"}, {"key": "Seed Type", "value": "Hybrid"}, {"key": "Growing Season", "value": "Year-round in suitable climates"}],
            "seo_title": "Tomato Hybrid Seeds | SpawnCraft", "seo_description": "Buy hybrid tomato seeds online from SpawnCraft.",
        },
        {
            "name": "SpawnCraft Chilli Seeds", "slug": "chilli-seeds",
            "sku": "SC-CHL", "brand": "SpawnCraft", "category_id": vs, "subcategory": "Chilli",
            "short_description": "Hot chilli seeds for gardens and commercial farming.",
            "description": "<p>Quality chilli seeds with strong germination.</p>",
            "tags": ["chilli", "vegetable seeds"], "status": "published", "featured": False, "bestseller": False, "is_demo": True,
            "images": [{"url": IMG["veg2"], "alt": "Chilli seeds"}],
            "regular_price": 50.0, "sale_price": None, "cost_price": 0.0, "tax_percent": 0.0, "min_qty": 1, "max_qty": 50,
            "variations": [_var("10g", 50.0, None, 80, "10g", "SC-CHL-10"), _var("50g", 200.0, None, 30, "50g", "SC-CHL-50")],
            "specifications": [{"key": "Crop Type", "value": "Vegetable"}],
            "seo_title": "Chilli Seeds | SpawnCraft", "seo_description": "Buy chilli seeds online from SpawnCraft.",
        },
        {
            "name": "SpawnCraft Marigold Flower Seeds", "slug": "marigold-flower-seeds",
            "sku": "SC-MRG", "brand": "SpawnCraft", "category_id": fs, "subcategory": "Marigold",
            "short_description": "Vibrant marigold seeds for gardens, borders and festivals.",
            "description": "<h2>Marigold Seeds</h2><p>Easy to grow marigold seeds, ideal for Indian gardens.</p>",
            "tags": ["marigold", "flower seeds"], "status": "published", "featured": True, "bestseller": False, "is_demo": True,
            "images": [{"url": IMG["flower"], "alt": "Marigold flowers"}],
            "regular_price": 45.0, "sale_price": 39.0, "cost_price": 0.0, "tax_percent": 0.0, "min_qty": 1, "max_qty": 50,
            "variations": [_var("50g", 45.0, 39.0, 70, "50g", "SC-MRG-50"), _var("100g", 85.0, 75.0, 40, "100g", "SC-MRG-100")],
            "specifications": [{"key": "Flower", "value": "Marigold"}, {"key": "Growing Season", "value": "Best sown before festive season"}],
            "seo_title": "Marigold Flower Seeds | SpawnCraft", "seo_description": "Buy marigold flower seeds online from SpawnCraft.",
        },
        {
            "name": "SpawnCraft Papaya Seeds", "slug": "papaya-seeds",
            "sku": "SC-PAP", "brand": "SpawnCraft", "category_id": fr, "subcategory": "Papaya",
            "short_description": "Papaya seeds for home orchards and farms.",
            "description": "<p>Quality papaya seeds with good germination.</p>",
            "tags": ["papaya", "fruit seeds"], "status": "published", "featured": False, "bestseller": True, "is_demo": True,
            "images": [{"url": IMG["fruit"], "alt": "Papaya seeds"}],
            "regular_price": 70.0, "sale_price": None, "cost_price": 0.0, "tax_percent": 0.0, "min_qty": 1, "max_qty": 30,
            "variations": [_var("10g", 70.0, None, 50, "10g", "SC-PAP-10"), _var("25g", 150.0, None, 25, "25g", "SC-PAP-25")],
            "specifications": [{"key": "Crop Type", "value": "Fruit"}],
            "seo_title": "Papaya Seeds | SpawnCraft", "seo_description": "Buy papaya seeds online from SpawnCraft.",
        },
    ]


GUIDES = [
    {"title": "What is Mushroom Spawn?", "slug": "what-is-mushroom-spawn", "category": "Mushroom Guides",
     "excerpt": "Understand what mushroom spawn (often searched as mushroom seed) is and how it works.",
     "content": "<h2>What is Mushroom Spawn?</h2><p>Mushroom spawn is the living mycelium of a mushroom grown on a carrier material such as sterilized grain. Many growers search for it as <strong>mushroom seed</strong> — spawn plays the same role that seeds play for plants.</p><h3>Why quality spawn matters</h3><p>Healthy, fresh spawn colonizes substrate faster, reduces contamination risk and produces better yields.</p>", "image": IMG["mushroom"]},
    {"title": "Oyster Mushroom Cultivation for Beginners", "slug": "oyster-mushroom-cultivation", "category": "Mushroom Guides",
     "excerpt": "Step-by-step beginner guide to growing oyster mushrooms at home using spawn and straw.",
     "content": "<h2>Oyster Mushroom Cultivation</h2><p>Oyster mushrooms are one of the easiest mushrooms to grow.</p><h3>Steps</h3><ol><li>Pasteurize chopped straw</li><li>Mix in oyster mushroom spawn (3-5% of wet substrate weight)</li><li>Fill bags, make small holes</li><li>Incubate in a dark, clean space</li><li>After colonization, provide fresh air, humidity and indirect light</li><li>Harvest when caps flatten</li></ol>", "image": IMG["mushroom2"]},
    {"title": "How to Store Mushroom Spawn", "slug": "mushroom-spawn-storage", "category": "Mushroom Guides",
     "excerpt": "Keep your spawn fresh and viable with proper storage.",
     "content": "<h2>Mushroom Spawn Storage</h2><p>Use spawn as fresh as possible. If you must store it, keep it in a refrigerator (not freezer) and use within the recommended period. Avoid heat and direct sunlight.</p>", "image": IMG["mushroom"]},
    {"title": "Seed Sowing Basics for Indian Gardens", "slug": "seed-sowing-basics", "category": "Seed Guides",
     "excerpt": "Learn the fundamentals of sowing vegetable and flower seeds.",
     "content": "<h2>Seed Sowing Basics</h2><p>Good soil preparation, correct sowing depth and regular watering are the keys to strong germination.</p><ul><li>Sow at a depth of 2-3x the seed size</li><li>Keep soil moist, not waterlogged</li><li>Transplant seedlings carefully</li></ul>", "image": IMG["veg"]},
    {"title": "Vegetable Growing Seasons in India", "slug": "vegetable-growing-seasons", "category": "Seed Guides",
     "excerpt": "Know the right season for each vegetable crop.",
     "content": "<h2>Growing Seasons</h2><p>Indian vegetable growing is broadly divided into Kharif (monsoon), Rabi (winter) and Zaid (summer) seasons. Choose seeds suited to your season and region.</p>", "image": IMG["veg2"]},
]

FAQS = [
    ("What is mushroom spawn?", "Mushroom spawn is the living mushroom culture grown on grain — it works like seeds do for plants. It is often searched as 'mushroom seed'."),
    ("How should I store mushroom spawn?", "Use it fresh whenever possible. For short-term storage, keep it in a refrigerator away from direct sunlight."),
    ("Do you ship across India?", "Yes, we ship pan-India. Shipping charges and dispatch times are shown at checkout."),
    ("Is Cash on Delivery available?", "Yes, COD is available on eligible orders. Limits are shown at checkout."),
    ("How do I place a wholesale/bulk order?", "Use the Wholesale page to send an enquiry or contact us on WhatsApp. We'll respond with bulk pricing."),
    ("How do I use oyster mushroom spawn?", "Mix spawn with pasteurized straw at 3-5% of wet substrate weight, incubate in a clean dark space, then fruit with fresh air and humidity. See our cultivation guides."),
    ("What is your return policy?", "Please see our Return Policy page. Perishable items like spawn have special conditions."),
    ("How can I track my order?", "Use the Track Order page with your Order ID and phone number, or view orders in your account."),
]

PAGES = [
    ("privacy-policy", "Privacy Policy"), ("terms-and-conditions", "Terms & Conditions"),
    ("shipping-policy", "Shipping Policy"), ("return-policy", "Return Policy"),
    ("refund-policy", "Refund Policy"), ("cancellation-policy", "Cancellation Policy"),
    ("cookie-policy", "Cookie Policy"),
    ("about-us", "About SpawnCraft"),
]

ABOUT_CONTENT = "<h2>About SpawnCraft</h2><p>SpawnCraft is an agricultural e-commerce brand focused on quality mushroom spawn and seeds for growers, farmers and cultivation enthusiasts.</p><h3>Our Mission</h3><p>To make quality spawn and seeds accessible to every grower in India.</p><h3>Our Products</h3><p>Mushroom spawn, vegetable seeds, flower seeds, fruit seeds and agricultural products.</p><h3>Our Quality Commitment</h3><p>We focus on freshness, careful preparation and honest information.</p><h3>Why Choose Us</h3><p>Grower-first support, educational guides and wholesale-friendly service.</p>"


async def seed_all():
    # admin + test user
    admin_email = os.environ.get("ADMIN_EMAIL")
    admin_password = os.environ.get("ADMIN_PASSWORD")
    existing = await db.users.find_one({"email": admin_email})
    if not existing:
        await db.users.insert_one({"id": new_id(), "email": admin_email, "name": "SpawnCraft Admin",
                                   "password_hash": hash_password(admin_password), "role": "admin",
                                   "phone": "", "addresses": [], "created_at": now_iso()})
    elif not verify_pw_safe(admin_password, existing.get("password_hash")):
        await db.users.update_one({"email": admin_email}, {"$set": {"password_hash": hash_password(admin_password), "role": "admin"}})
    if not await db.users.find_one({"email": "customer@spawncraft.in"}):
        await db.users.insert_one({"id": new_id(), "email": "customer@spawncraft.in", "name": "Test Customer",
                                   "password_hash": hash_password("Customer@123"), "role": "customer",
                                   "phone": "", "addresses": [], "created_at": now_iso()})

    if not await db.settings.find_one({"id": "business"}):
        await db.settings.insert_one(dict(DEFAULT_SETTINGS))

    if await db.categories.count_documents({}) == 0:
        cat_ids = {}
        for i, (name, slug, desc, img) in enumerate(CATS):
            cid = new_id()
            cat_ids[slug] = cid
            await db.categories.insert_one({"id": cid, "name": name, "slug": slug, "description": desc,
                                            "image": img, "parent_id": None, "order": i, "active": True,
                                            "seo_title": f"{name} | SpawnCraft", "seo_description": desc,
                                            "created_at": now_iso()})
        for p in demo_products(cat_ids):
            p.update({"id": new_id(), "created_at": now_iso(), "updated_at": now_iso(),
                      "rating_avg": 0.0, "rating_count": 0, "sold_count": 0, "views": 0})
            await db.products.insert_one(p)

    if await db.guides.count_documents({}) == 0:
        for i, g in enumerate(GUIDES):
            g = dict(g)
            g.update({"id": new_id(), "status": "published", "order": i, "created_at": now_iso(),
                      "seo_title": g["title"] + " | SpawnCraft", "seo_description": g["excerpt"]})
            await db.guides.insert_one(g)

    if await db.faqs.count_documents({}) == 0:
        for i, (q, a) in enumerate(FAQS):
            await db.faqs.insert_one({"id": new_id(), "question": q, "answer": a, "order": i, "active": True})

    if await db.pages.count_documents({}) == 0:
        for slug, title in PAGES:
            content = ABOUT_CONTENT if slug == "about-us" else f"<h2>{title}</h2><p>This page content is editable from the Admin Dashboard (Content → Pages). Please add your official {title.lower()} here before launch.</p>"
            await db.pages.insert_one({"id": new_id(), "slug": slug, "title": title, "content": content, "updated_at": now_iso()})

    # indexes
    await db.users.create_index("email", unique=True)
    await db.users.create_index("id")
    await db.products.create_index("slug")
    await db.products.create_index("status")
    await db.products.create_index("category_id")
    await db.orders.create_index("order_number")
    await db.orders.create_index("user_id")
    await db.user_sessions.create_index("session_token")
    await db.reviews.create_index("product_id")


def verify_pw_safe(pw, hashed):
    from core import verify_password
    if not hashed:
        return False
    return verify_password(pw, hashed)
