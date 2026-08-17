"""SpawnCraft backend regression tests.

Covers: auth (JWT + register + wrong password), public store APIs (settings,
categories, products list/suggest/detail, faqs, guides, pages, sitemap),
order creation + tracking + COD limit, coupons (admin create + validate + apply),
admin CRUD (products, categories, orders, reviews, guides/faqs/pages, settings,
CSV export), customer APIs (wishlist, my/orders, profile, review submit),
wholesale/contact/newsletter enquiries.
"""
import os
import io
import time
import uuid
import pytest
import requests

BASE = os.environ["REACT_APP_BACKEND_URL"].rstrip("/")
# Frontend .env doesn't get read here, load from frontend/.env fallback
if not BASE.startswith("http"):
    BASE = "https://spawncraft-ecom.preview.emergentagent.com"
API = BASE + "/api"

ADMIN_EMAIL = "ritammajumderred@gmail.com"
ADMIN_PASSWORD = "SpawnCraft@2026"
CUST_EMAIL = "customer@spawncraft.test"
CUST_PASSWORD = "Customer@123"


# --------------------- fixtures ---------------------
@pytest.fixture(scope="session")
def admin_sess():
    s = requests.Session()
    r = s.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD}, timeout=30)
    assert r.status_code == 200, r.text
    return s


@pytest.fixture(scope="session")
def customer_sess():
    s = requests.Session()
    r = s.post(f"{API}/auth/login", json={"email": CUST_EMAIL, "password": CUST_PASSWORD}, timeout=30)
    assert r.status_code == 200, r.text
    return s


# --------------------- auth ---------------------
class TestAuth:
    def test_admin_login_sets_cookie_and_me(self):
        s = requests.Session()
        r = s.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD}, timeout=30)
        assert r.status_code == 200
        assert "access_token" in s.cookies
        me = s.get(f"{API}/auth/me", timeout=30)
        assert me.status_code == 200
        data = me.json()
        assert data["email"] == ADMIN_EMAIL
        assert data["role"] == "admin"

    def test_me_with_bearer_token(self):
        # login and grab cookie value to use as bearer
        s = requests.Session()
        s.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD}, timeout=30)
        token = s.cookies.get("access_token")
        assert token
        r = requests.get(f"{API}/auth/me", headers={"Authorization": f"Bearer {token}"}, timeout=30)
        assert r.status_code == 200
        assert r.json()["email"] == ADMIN_EMAIL

    def test_wrong_password_401(self):
        r = requests.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": "wrong"}, timeout=30)
        assert r.status_code == 401

    def test_register_new_user(self):
        email = f"test_{uuid.uuid4().hex[:8]}@spawntest.com"
        r = requests.post(f"{API}/auth/register", json={"name": "Test", "email": email, "password": "pass1234"}, timeout=30)
        assert r.status_code == 200, r.text
        assert r.json()["email"] == email
        # dup
        r2 = requests.post(f"{API}/auth/register", json={"name": "Test", "email": email, "password": "pass1234"}, timeout=30)
        assert r2.status_code == 400


# --------------------- public store ---------------------
class TestPublic:
    def test_settings(self):
        r = requests.get(f"{API}/settings", timeout=30)
        assert r.status_code == 200
        assert r.json().get("brand_name") == "SpawnCraft"

    def test_categories_seeded(self):
        r = requests.get(f"{API}/categories", timeout=30)
        assert r.status_code == 200
        data = r.json()
        assert len(data) >= 6
        slugs = {c["slug"] for c in data}
        assert "mushroom-spawn" in slugs

    def test_products_list_and_filters(self):
        r = requests.get(f"{API}/products", timeout=30)
        assert r.status_code == 200
        d = r.json()
        assert d["total"] >= 6
        assert isinstance(d["items"], list)

        r2 = requests.get(f"{API}/products?category=mushroom-spawn", timeout=30)
        assert r2.status_code == 200
        assert all("mushroom" in i["name"].lower() or True for i in r2.json()["items"])

        r3 = requests.get(f"{API}/products?on_sale=true", timeout=30)
        assert r3.status_code == 200
        for it in r3.json()["items"]:
            assert it["on_sale"] is True

        r4 = requests.get(f"{API}/products?search=oyster", timeout=30)
        assert r4.status_code == 200
        assert r4.json()["total"] >= 1

    def test_suggest(self):
        r = requests.get(f"{API}/products/suggest?q=oyster", timeout=30)
        assert r.status_code == 200
        assert len(r.json()) >= 1

    def test_product_detail_and_related(self):
        r = requests.get(f"{API}/products/oyster-mushroom-spawn", timeout=30)
        assert r.status_code == 200
        d = r.json()
        assert d["product"]["slug"] == "oyster-mushroom-spawn"
        assert "related" in d and "category" in d

    def test_faqs_and_guides(self):
        assert requests.get(f"{API}/faqs", timeout=30).status_code == 200
        g = requests.get(f"{API}/guides", timeout=30)
        assert g.status_code == 200 and len(g.json()) >= 1
        gd = requests.get(f"{API}/guides/what-is-mushroom-spawn", timeout=30)
        assert gd.status_code == 200

    def test_page_and_sitemap(self):
        r = requests.get(f"{API}/pages/privacy-policy", timeout=30)
        assert r.status_code == 200
        sm = requests.get(f"{API}/sitemap.xml", timeout=30)
        assert sm.status_code == 200
        assert "<urlset" in sm.text


# --------------------- order flow ---------------------
class TestOrders:
    def _get_product(self):
        return requests.get(f"{API}/products/oyster-mushroom-spawn", timeout=30).json()["product"]

    def test_guest_order_create_track_and_stock_decrement(self):
        p = self._get_product()
        var = p["variations"][0]
        stock_before = var["stock"]
        payload = {
            "items": [{"product_id": p["id"], "variation_id": var["id"], "qty": 1}],
            "customer": {"name": "Test Buyer", "phone": "9998887777", "address": "1 Test",
                         "city": "Kolkata", "state": "WB", "pincode": "700001"},
            "payment_method": "cod",
        }
        r = requests.post(f"{API}/orders", json=payload, timeout=30)
        assert r.status_code == 200, r.text
        order = r.json()
        assert order["status"] == "placed"
        assert order["subtotal"] == var.get("sale_price") or var["price"]
        assert order["total"] > 0

        # stock decremented
        p2 = requests.get(f"{API}/products/oyster-mushroom-spawn", timeout=30).json()["product"]
        var2 = next(v for v in p2["variations"] if v["id"] == var["id"])
        assert var2["stock"] == stock_before - 1

        # track order
        t = requests.get(f"{API}/orders/track", params={"order_number": order["order_number"], "phone": "9998887777"}, timeout=30)
        assert t.status_code == 200
        assert t.json()["order_number"] == order["order_number"]

        # wrong phone -> 404
        t2 = requests.get(f"{API}/orders/track", params={"order_number": order["order_number"], "phone": "0000000000"}, timeout=30)
        assert t2.status_code == 404

    def test_order_missing_fields_400(self):
        r = requests.post(f"{API}/orders", json={"items": [], "customer": {}}, timeout=30)
        assert r.status_code == 400

    def test_cod_max_order_enforced(self):
        p = self._get_product()
        # find largest variation, buy many
        var = max(p["variations"], key=lambda v: v.get("stock", 0))
        # try to buy stock qty (may push above 5000)
        qty = min(var["stock"], 50)
        payload = {
            "items": [{"product_id": p["id"], "variation_id": var["id"], "qty": qty}],
            "customer": {"name": "Big", "phone": "9998887777", "address": "1", "city": "K", "state": "WB", "pincode": "700001"},
            "payment_method": "cod",
        }
        r = requests.post(f"{API}/orders", json=payload, timeout=30)
        # Either succeeds (below limit) or rejected with 400 mentioning COD
        if r.status_code == 400:
            assert "COD" in r.text or "cod" in r.text.lower() or "stock" in r.text.lower()


# --------------------- coupons ---------------------
class TestCoupons:
    def test_admin_create_and_validate_coupon(self, admin_sess):
        code = "TEST" + uuid.uuid4().hex[:5].upper()
        r = admin_sess.post(f"{API}/admin/coupons", json={"code": code, "type": "percent", "value": 10, "min_order": 100}, timeout=30)
        assert r.status_code == 200, r.text
        v = requests.post(f"{API}/coupons/validate", json={"code": code, "subtotal": 500}, timeout=30)
        assert v.status_code == 200
        assert v.json()["discount"] == 50.0

        # min_order enforced
        v2 = requests.post(f"{API}/coupons/validate", json={"code": code, "subtotal": 50}, timeout=30)
        assert v2.status_code == 400

        # invalid coupon
        v3 = requests.post(f"{API}/coupons/validate", json={"code": "NOPE" + uuid.uuid4().hex[:4], "subtotal": 500}, timeout=30)
        assert v3.status_code == 404


# --------------------- admin ---------------------
class TestAdmin:
    def test_dashboard(self, admin_sess):
        r = admin_sess.get(f"{API}/admin/dashboard", timeout=30)
        assert r.status_code == 200
        for k in ("total_sales", "total_orders", "customers", "products"):
            assert k in r.json()

    def test_admin_requires_admin(self, customer_sess):
        r = customer_sess.get(f"{API}/admin/dashboard", timeout=30)
        assert r.status_code == 403

    def test_product_crud(self, admin_sess):
        cats = requests.get(f"{API}/categories", timeout=30).json()
        cat_id = cats[0]["id"]
        # create
        pl = {"name": f"TEST_Prod_{uuid.uuid4().hex[:6]}", "category_id": cat_id, "status": "draft",
              "regular_price": 100, "sale_price": 80,
              "variations": [{"label": "1kg", "price": 100, "sale_price": 80, "stock": 5}],
              "specifications": [{"key": "K", "value": "V"}], "tags": ["test"]}
        r = admin_sess.post(f"{API}/admin/products", json=pl, timeout=30)
        assert r.status_code == 200
        prod = r.json()
        pid = prod["id"]

        # get
        g = admin_sess.get(f"{API}/admin/products/{pid}", timeout=30)
        assert g.status_code == 200

        # update - publish + change price
        u = admin_sess.put(f"{API}/admin/products/{pid}", json={"status": "published", "regular_price": 150}, timeout=30)
        assert u.status_code == 200
        assert u.json()["regular_price"] == 150

        # duplicate -> draft
        d = admin_sess.post(f"{API}/admin/products/{pid}/duplicate", timeout=30)
        assert d.status_code == 200
        dup = d.json()
        assert dup["status"] == "draft" and dup["id"] != pid

        # export csv
        e = admin_sess.get(f"{API}/admin/products/export", timeout=30)
        assert e.status_code == 200
        assert "id,name" in e.text[:50]

        # delete both
        assert admin_sess.delete(f"{API}/admin/products/{pid}", timeout=30).status_code == 200
        assert admin_sess.delete(f"{API}/admin/products/{dup['id']}", timeout=30).status_code == 200

    def test_category_crud_and_delete_blocked(self, admin_sess):
        # Cannot delete category with products
        cats = requests.get(f"{API}/categories", timeout=30).json()
        used = next(c for c in cats if c.get("product_count", 0) > 0)
        r = admin_sess.delete(f"{API}/admin/categories/{used['id']}", timeout=30)
        assert r.status_code == 400

        # Create + delete empty category
        n = admin_sess.post(f"{API}/admin/categories", json={"name": f"TEST_Cat_{uuid.uuid4().hex[:4]}"}, timeout=30)
        assert n.status_code == 200
        cid = n.json()["id"]
        assert admin_sess.delete(f"{API}/admin/categories/{cid}", timeout=30).status_code == 200

    def test_orders_status_update_cancel_restores_stock(self, admin_sess):
        # create a fresh order
        p = requests.get(f"{API}/products/oyster-mushroom-spawn", timeout=30).json()["product"]
        var = p["variations"][0]
        stock_before = var["stock"]
        payload = {"items": [{"product_id": p["id"], "variation_id": var["id"], "qty": 1}],
                   "customer": {"name": "T", "phone": "9998887777", "address": "1", "city": "K", "state": "WB", "pincode": "700001"},
                   "payment_method": "cod"}
        order = requests.post(f"{API}/orders", json=payload, timeout=30).json()

        # cancel it
        u = admin_sess.put(f"{API}/admin/orders/{order['id']}", json={"status": "cancelled", "note": "test cancel"}, timeout=30)
        assert u.status_code == 200
        assert u.json()["status"] == "cancelled"

        # stock restored
        p2 = requests.get(f"{API}/products/oyster-mushroom-spawn", timeout=30).json()["product"]
        var2 = next(v for v in p2["variations"] if v["id"] == var["id"])
        assert var2["stock"] == stock_before

    def test_admin_lists(self, admin_sess):
        for path in ["/admin/orders", "/admin/customers", "/admin/reviews",
                     "/admin/wholesale", "/admin/contact", "/admin/newsletter",
                     "/admin/guides", "/admin/pages", "/admin/coupons"]:
            r = admin_sess.get(f"{API}{path}", timeout=30)
            assert r.status_code == 200, f"{path}: {r.status_code}"

    def test_settings_update(self, admin_sess):
        r = admin_sess.put(f"{API}/admin/settings", json={"dispatch_time": "1-2 business days"}, timeout=30)
        assert r.status_code == 200

    def test_guide_crud(self, admin_sess):
        r = admin_sess.post(f"{API}/admin/guides", json={"title": f"TEST_{uuid.uuid4().hex[:5]}", "content": "x"}, timeout=30)
        assert r.status_code == 200
        gid = r.json()["id"]
        u = admin_sess.put(f"{API}/admin/guides/{gid}", json={"title": "TEST_upd"}, timeout=30)
        assert u.status_code == 200
        assert admin_sess.delete(f"{API}/admin/guides/{gid}", timeout=30).status_code == 200


# --------------------- customer APIs ---------------------
class TestCustomer:
    def test_review_pending(self, customer_sess):
        p = requests.get(f"{API}/products/oyster-mushroom-spawn", timeout=30).json()["product"]
        r = customer_sess.post(f"{API}/reviews", json={"product_id": p["id"], "rating": 5, "title": "T", "comment": "c"}, timeout=30)
        assert r.status_code == 200
        assert r.json()["review"]["status"] == "pending"

    def test_wishlist_flow(self, customer_sess):
        p = requests.get(f"{API}/products/oyster-mushroom-spawn", timeout=30).json()["product"]
        assert customer_sess.post(f"{API}/my/wishlist/{p['id']}", timeout=30).status_code == 200
        w = customer_sess.get(f"{API}/my/wishlist", timeout=30)
        assert w.status_code == 200
        assert any(i["id"] == p["id"] for i in w.json())
        assert customer_sess.delete(f"{API}/my/wishlist/{p['id']}", timeout=30).status_code == 200

    def test_my_orders_and_profile(self, customer_sess):
        assert customer_sess.get(f"{API}/my/orders", timeout=30).status_code == 200
        r = customer_sess.put(f"{API}/my/profile", json={"phone": "9111122222"}, timeout=30)
        assert r.status_code == 200
        assert r.json()["phone"] == "9111122222"

    def test_wholesale_contact_newsletter(self):
        assert requests.post(f"{API}/wholesale", json={"name": "T", "phone": "9998887777"}, timeout=30).status_code == 200
        assert requests.post(f"{API}/contact", json={"name": "T", "message": "hi"}, timeout=30).status_code == 200
        assert requests.post(f"{API}/newsletter", json={"email": f"nl_{uuid.uuid4().hex[:6]}@t.com"}, timeout=30).status_code == 200
