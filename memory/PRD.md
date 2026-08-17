# SpawnCraft — PRD & Build Memory

## Original Problem Statement
Build a complete, professional, scalable e-commerce website for **SpawnCraft** (tagline: "Quality Spawn & Seeds for Better Growth") — an Indian agricultural brand selling mushroom spawn, vegetable/flower/fruit/agricultural seeds and cultivation supplies. The business owner must operate everything (products, categories, orders, coupons, content, settings) from an Admin Dashboard with zero code changes. Brand palette: deep green, earthy brown, cream/off-white, white. Do not invent business info (phone/WhatsApp/address/GSTIN are placeholders in Admin Settings). Demo products marked internally with `is_demo`.

## User Choices
- Payments: **COD + WhatsApp ordering only** for launch (online gateway deferred to phase 2)
- Auth: **Both** JWT email/password AND Emergent-managed Google login
- WhatsApp number: placeholder, editable in Admin → Settings

## Architecture
- FastAPI + MongoDB (motor) + React (CRA, Tailwind, shadcn-style custom components)
- Backend files: `server.py` (assembly+startup seed), `core.py` (db, JWT/bcrypt auth, Emergent object storage), `seed.py` (idempotent seed: admin, customer, 6 categories, 6 demo products, 5 guides, 8 FAQs, 8 pages, settings), `routes_auth.py`, `routes_store.py` (public + orders/wishlist/reviews/enquiries), `routes_admin.py` (all admin CRUD, dashboard, CSV import/export, image upload)
- IDs: uuid hex strings in `id` field; all queries project `{"_id": 0}`
- Images: Emergent Object Storage via POST /api/admin/upload → served publicly at GET /api/img/{path}
- Cart: localStorage client-side; server re-validates prices/stock/coupon at POST /api/orders; stock decremented on order, restored on cancel/refund; COD payment marked paid on delivery
- Design: /app/design_guidelines.json (Cormorant Garamond + Manrope, organic/earthy palette)

## Credentials (also in /app/memory/test_credentials.md)
- Admin: ritammajumderred@gmail.com / SpawnCraft@2026
- Customer: customer@spawncraft.in / Customer@123

## Implemented (June 2026 — MVP, tested by testing agent iteration_1)
- Official round SpawnCraft logo placed: header/footer wordmark lockup, invoices, favicon, OG social image (/frontend/public/spawncraft-logo.png; settings.logo_url). Real oyster mushroom photo set as primary product image
- User deferred: online payments (Stripe/Razorpay) and order confirmation emails — to be added later on request
- Storefront: Home (hero/categories/bestsellers/offers/new arrivals/trust points/guides/wholesale CTA/newsletter), Shop (filters: category/price/stock/sale; sorting; pagination; search + autocomplete), Product detail (gallery+thumbnails+zoom, pack-size variations, qty, specs table, reviews with verified-purchase badge, related products, WhatsApp order button with prefilled message), Cart, Checkout (guest+logged-in, coupon, COD limits), Order Confirmation + printable invoice, Track Order (order# + phone, timeline), Account (orders/Buy Again/wishlist/profile), Guides list+detail, FAQ (searchable), Contact, Wholesale enquiry, About + 7 policy pages, 404
- Auth: JWT (register/login/logout/me/forgot/reset, brute-force lockout, httpOnly cookies) + Emergent Google OAuth (session_id exchange, session_token cookie)
- Admin: Dashboard (sales/orders/customers stats, 30-day charts, low-stock alerts, top products), Products (list w/ filters, add/edit form: images upload+reorder+alt, rich text editor, pricing incl. cost/tax/min-max qty, unlimited variations, flexible specs, SEO, draft/preview/publish, duplicate, delete, CSV import/export), Categories (CRUD, reorder, images, SEO, delete-guard), Orders (status pipeline, courier/tracking, invoice print, stock restore on cancel), Reviews moderation (approve/reject/feature, rating recompute), Coupons (percent/fixed, min order, limits, expiry), Customers list, Enquiries (wholesale/contact/newsletter + CSV export), Content (guides/FAQs/pages editors), Settings (business info, logo upload, hero/homepage text, trust points, shipping/COD config, announcement bar, analytics IDs)
- SEO: slugs, per-entity seo_title/description, sitemap.xml, breadcrumbs, document titles
- WhatsApp: floating button + hero/product/wholesale/contact CTAs (toast when number unset)

## Known Notes
- WhatsApp number intentionally empty until owner sets it in Settings
- Object storage upload depends on Emergent proxy (EMERGENT_LLM_KEY in backend/.env)
- Google OAuth testable only via mongo-created session (see /app/auth_testing.md)

## Backlog (prioritized)
- P0: Owner uploads real logo + sets WhatsApp/phone/email/address in Settings; replace demo products
- P1: Online payments (Razorpay/Stripe) with server-side verification + webhooks; email notifications (order confirmation)
- P1: Saved addresses at checkout
- DONE (June 2026): Photo reviews — customers upload up to 3 photos via POST /api/upload/review (auth-only, 5MB limit), shown in product reviews + admin moderation
- P2: Abandoned cart recovery, referral/affiliate, sub-admin roles (product/order/content managers), subcategory tree UI, structured data (JSON-LD), Meta Pixel/GA script injection from settings
