import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { api, apiError } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { Logo } from "../components/Logo";
import { useStore } from "../context/StoreContext";
import { toast } from "sonner";

export default function AuthPage() {
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [busy, setBusy] = useState(false);
  const { setUser } = useAuth();
  const { settings } = useStore();
  const navigate = useNavigate();

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === "forgot") {
        const { data } = await api.post("/auth/forgot-password", { email: form.email });
        toast.success(data.message);
        setMode("login");
        return;
      }
      const url = mode === "login" ? "/auth/login" : "/auth/register";
      const { data } = await api.post(url, mode === "login" ? { email: form.email, password: form.password } : form);
      setUser(data);
      toast.success(`Welcome${data.name ? ", " + data.name : ""}!`);
      navigate(data.role === "admin" ? "/admin" : "/account");
    } catch (err) { toast.error(apiError(err)); } finally { setBusy(false); }
  };

  const googleLogin = () => {
    // REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH
    const redirectUrl = window.location.origin + "/account";
    window.location.href = `https://auth.emergentagent.com/?redirect=${encodeURIComponent(redirectUrl)}`;
  };

  return (
    <div className="mx-auto flex max-w-md flex-col items-center px-4 py-16" data-testid="auth-page">
      <Logo settings={settings} />
      <h1 className="mt-6 font-serif text-3xl font-semibold text-[#113826]">
        {mode === "login" ? "Welcome back" : mode === "register" ? "Create account" : "Reset password"}
      </h1>
      <form onSubmit={submit} className="mt-6 w-full space-y-3">
        {mode === "register" && (
          <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Full name" required
            data-testid="auth-name-input" className="w-full rounded-lg border border-[#DCD7CB] bg-white px-4 py-3 text-sm outline-none focus:border-[#113826]" />
        )}
        <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="Email" required
          data-testid="auth-email-input" className="w-full rounded-lg border border-[#DCD7CB] bg-white px-4 py-3 text-sm outline-none focus:border-[#113826]" />
        {mode !== "forgot" && (
          <input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="Password" required
            data-testid="auth-password-input" className="w-full rounded-lg border border-[#DCD7CB] bg-white px-4 py-3 text-sm outline-none focus:border-[#113826]" />
        )}
        <button type="submit" disabled={busy} data-testid="auth-submit-btn"
          className="w-full rounded-full bg-[#113826] py-3 text-sm font-bold text-white transition-colors hover:bg-[#1a4d35] disabled:opacity-50">
          {busy ? "Please wait…" : mode === "login" ? "Login" : mode === "register" ? "Create Account" : "Send Reset Link"}
        </button>
      </form>
      <button onClick={googleLogin} data-testid="google-login-btn"
        className="mt-3 w-full rounded-full border border-[#DCD7CB] bg-white py-3 text-sm font-bold text-[#0F1A15] transition-colors hover:border-[#113826]">
        Continue with Google
      </button>
      <div className="mt-5 space-y-1 text-center text-sm text-[#5C615E]">
        {mode === "login" ? (
          <>
            <p>New here? <button onClick={() => setMode("register")} data-testid="switch-to-register" className="font-bold text-[#113826] underline">Create an account</button></p>
            <p><button onClick={() => setMode("forgot")} data-testid="forgot-password-link" className="underline">Forgot password?</button></p>
          </>
        ) : (
          <p>Already have an account? <button onClick={() => setMode("login")} data-testid="switch-to-login" className="font-bold text-[#113826] underline">Login</button></p>
        )}
        <p className="pt-2"><Link to="/" className="underline">← Back to store</Link></p>
      </div>
    </div>
  );
}
