import { useEffect, useRef } from "react";
import "@/App.css";
import { BrowserRouter, Routes, Route, useLocation, useNavigate, Outlet } from "react-router-dom";
import { Toaster } from "sonner";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { StoreProvider } from "./context/StoreContext";
import { api } from "./lib/api";
import { Header } from "./components/Header";
import { Footer } from "./components/Footer";
import { WhatsAppFloat } from "./components/Shared";

import Home from "./pages/Home";
import Shop from "./pages/Shop";
import ProductDetail from "./pages/ProductDetail";
import CartPage from "./pages/CartPage";
import Checkout from "./pages/Checkout";
import OrderConfirmation from "./pages/OrderConfirmation";
import TrackOrder from "./pages/TrackOrder";
import AuthPage from "./pages/AuthPage";
import Account from "./pages/Account";
import { GuidesList, GuideDetail } from "./pages/Guides";
import { StaticPage, FAQPage, ContactPage, WholesalePage, NotFound } from "./pages/InfoPages";

import AdminLayout from "./admin/AdminLayout";
import Dashboard from "./admin/Dashboard";
import ProductsList from "./admin/ProductsList";
import ProductForm from "./admin/ProductForm";
import CategoriesAdmin from "./admin/CategoriesAdmin";
import OrdersAdmin from "./admin/OrdersAdmin";
import ReviewsCouponsAdmin from "./admin/ReviewsCouponsAdmin";
import EnquiriesAdmin from "./admin/EnquiriesAdmin";
import ContentAdmin from "./admin/ContentAdmin";
import SettingsAdmin from "./admin/SettingsAdmin";

// REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH
function AuthCallback() {
  const hasProcessed = useRef(false);
  const navigate = useNavigate();
  const { setUser } = useAuth();

  useEffect(() => {
    if (hasProcessed.current) return;
    hasProcessed.current = true;
    const hash = window.location.hash;
    const sessionId = new URLSearchParams(hash.substring(1)).get("session_id");
    const finish = (user) => {
      window.history.replaceState(null, "", window.location.pathname);
      navigate(user?.role === "admin" ? "/admin" : "/account", { replace: true, state: { user } });
    };
    if (!sessionId) { finish(null); return; }
    api.post("/auth/session", { session_id: sessionId })
      .then(({ data }) => { setUser(data); finish(data); })
      .catch(() => { navigate("/auth", { replace: true }); });
  }, [navigate, setUser]);

  return <div className="flex min-h-screen items-center justify-center text-sm text-[#5C615E]">Signing you in…</div>;
}

const StoreLayout = () => (
  <>
    <Header />
    <main className="min-h-[60vh]"><Outlet /></main>
    <Footer />
    <WhatsAppFloat />
  </>
);

function AppRouter() {
  const location = useLocation();
  // Check URL fragment for session_id (Emergent Google OAuth callback)
  if (location.hash?.includes("session_id=")) return <AuthCallback />;
  return (
    <Routes>
      <Route element={<StoreLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/shop" element={<Shop />} />
        <Route path="/products/:slug" element={<ProductDetail />} />
        <Route path="/cart" element={<CartPage />} />
        <Route path="/checkout" element={<Checkout />} />
        <Route path="/order-confirmation" element={<OrderConfirmation />} />
        <Route path="/order/:id" element={<OrderConfirmation />} />
        <Route path="/track" element={<TrackOrder />} />
        <Route path="/account" element={<Account />} />
        <Route path="/guides" element={<GuidesList />} />
        <Route path="/guides/:slug" element={<GuideDetail />} />
        <Route path="/faq" element={<FAQPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/wholesale" element={<WholesalePage />} />
        <Route path="/about" element={<StaticPage />} />
        <Route path="/pages/:slug" element={<StaticPage />} />
        <Route path="*" element={<NotFound />} />
      </Route>
      <Route path="/auth" element={<AuthPage />} />
      <Route path="/admin" element={<AdminLayout />}>
        <Route index element={<Dashboard />} />
        <Route path="products" element={<ProductsList />} />
        <Route path="products/new" element={<ProductForm />} />
        <Route path="products/:id" element={<ProductForm />} />
        <Route path="categories" element={<CategoriesAdmin />} />
        <Route path="orders" element={<OrdersAdmin />} />
        <Route path="customers" element={<ReviewsCouponsAdmin />} />
        <Route path="reviews" element={<ReviewsCouponsAdmin />} />
        <Route path="enquiries" element={<EnquiriesAdmin />} />
        <Route path="content" element={<ContentAdmin />} />
        <Route path="settings" element={<SettingsAdmin />} />
      </Route>
    </Routes>
  );
}

function App() {
  return (
    <div className="App">
      <BrowserRouter>
        <AuthProvider>
          <StoreProvider>
            <AppRouter />
            <Toaster position="top-center" richColors />
          </StoreProvider>
        </AuthProvider>
      </BrowserRouter>
    </div>
  );
}

export default App;
