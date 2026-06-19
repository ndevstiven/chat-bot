"use client";

import { type FormEvent, Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, Loader2, WifiOff } from "lucide-react";
import { login, saveAuthSession, NetworkError, ApiClientError } from "@/lib/api-client";
import { cn } from "@/lib/utils";

// ── Error parsing ─────────────────────────────────────────────────────────────

type LoginError =
  | { type: "credentials"; message: string }
  | { type: "network";     message: string }
  | { type: "server";      message: string };

function parseLoginError(err: unknown): LoginError {
  if (err instanceof NetworkError) {
    return {
      type: "network",
      message: "No es posible conectar con el servidor. Verifica tu conexion a internet.",
    };
  }
  if (err instanceof ApiClientError) {
    if (err.status === 401) {
      return {
        type: "credentials",
        message: "Correo o contraseña incorrectos. Verifica tus datos e intenta de nuevo.",
      };
    }
    return {
      type: "server",
      message: `Error del servidor (${err.status}). Intenta de nuevo en unos momentos.`,
    };
  }
  return { type: "server", message: "Ocurrió un error inesperado. Intenta de nuevo." };
}

// ── Error banner ──────────────────────────────────────────────────────────────

function ErrorBanner({ error }: { error: LoginError }) {
  const Icon = error.type === "network" ? WifiOff : AlertCircle;
  return (
    <div
      role="alert"
      className={cn(
        "flex items-start gap-2.5 rounded-lg border px-3 py-2.5 text-sm",
        error.type === "credentials"
          ? "border-red-200 bg-red-50 text-red-700"
          : error.type === "network"
          ? "border-amber-200 bg-amber-50 text-amber-700"
          : "border-orange-200 bg-orange-50 text-orange-700"
      )}
    >
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <span>{error.message}</span>
    </div>
  );
}

// ── Login Form ─────────────────────────────────────────────────────────────────

function LoginForm() {
  const router       = useRouter();
  const searchParams = useSearchParams();

  const [email,    setEmail]    = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [error,    setError]    = useState<LoginError | null>(null);
  const [loading,  setLoading]  = useState(false);

  const emailInvalid    = email.length > 0    && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  const passwordInvalid = password.length > 0 && password.length < 4;

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!email || !password || emailInvalid || passwordInvalid) return;

    setLoading(true);
    setError(null);

    try {
      const session = await login({ email, password });
      saveAuthSession(session);
      router.push(searchParams.get("next") || "/");
    } catch (err) {
      setError(parseLoginError(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen w-full">
      {/* ── Left panel: Branding ─────────────────────────────────── */}
      <section className="hidden lg:flex lg:w-[45%] relative overflow-hidden flex-col p-8 bg-[var(--color-primary-container)]">
        {/* Branding */}
        <div className="relative z-10 mb-auto">
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-lg bg-[var(--color-secondary)]">
              <span className="material-symbols-outlined text-white text-[20px]">hexagon</span>
            </div>
            <span className="text-lg font-bold text-white tracking-tight">BHEEX AI</span>
          </div>
        </div>

        {/* Center illustration area */}
        <div className="relative z-10 flex-grow flex items-center justify-center py-8">
          <div className="w-full max-w-sm">
            <div className="absolute inset-0 bg-[var(--color-secondary)] opacity-10 blur-3xl rounded-full pointer-events-none" />
            <div className="grid grid-cols-2 gap-4 relative">
              {[
                { icon: "hub",                    title: "Omnichannel",  desc: "Unified messaging across every customer channel." },
                { icon: "psychology",             title: "Smart IA",     desc: "Context-aware intelligence for complex queries." },
                { icon: "auto_mode",              title: "Automation",   desc: "Seamless workflows that scale with your growth." },
                { icon: "integration_instructions",title: "Zendesk",    desc: "Deep integration with your existing CRM tools." },
              ].map(({ icon, title, desc }) => (
                <div
                  key={title}
                  className="p-4 rounded-lg border border-white/10 bg-white/5 backdrop-blur-sm hover:bg-white/10 transition-colors"
                >
                  <span className="material-symbols-outlined text-[var(--color-secondary-fixed-dim)] mb-2 text-[24px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                    {icon}
                  </span>
                  <h3 className="text-sm font-semibold text-white mb-1">{title}</h3>
                  <p className="text-xs text-[var(--color-on-primary-container)] leading-relaxed">{desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="relative z-10 mt-auto">
          <p className="text-[11px] text-[var(--color-on-primary-container)]">
            © 2025 BHEEX AI. All Rights Reserved.
          </p>
        </div>
      </section>

      {/* ── Right panel: Form ────────────────────────────────────── */}
      <main className="w-full lg:w-[55%] flex items-center justify-center bg-[var(--color-surface)] px-6 py-12">
        {/* Mobile logo */}
        <div className="lg:hidden absolute top-6 left-6 flex items-center gap-2">
          <div className="flex size-8 items-center justify-center rounded-lg bg-[var(--color-primary-container)]">
            <span className="material-symbols-outlined text-[var(--color-on-primary-container)] text-[16px]">hexagon</span>
          </div>
          <span className="text-sm font-bold text-[var(--color-on-surface)]">BHEEX AI</span>
        </div>

        {/* Card */}
        <div className="w-full max-w-[450px] p-8 bg-white border border-[var(--color-outline-variant)] rounded-xl shadow-md">
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-[var(--color-on-surface)] tracking-tight">Welcome Back</h1>
            <p className="mt-1 text-sm text-[var(--color-on-surface-variant)]">
              Sign in to manage your customer operations hub.
            </p>
          </div>

          <form className="space-y-5" onSubmit={onSubmit} noValidate>
            {/* Email */}
            <div className="space-y-1.5">
              <label htmlFor="email" className="block text-xs font-semibold text-[var(--color-on-surface-variant)] uppercase tracking-wider">
                Email Address
              </label>
              <div className="relative group">
                <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-outline)] group-focus-within:text-[var(--color-secondary)] transition-colors text-[20px]">
                  mail
                </span>
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => { setEmail(e.target.value); setError(null); }}
                  placeholder="name@company.com"
                  disabled={loading}
                  required
                  className={cn(
                    "w-full h-10 pl-10 pr-4 bg-white border rounded-lg text-sm outline-none transition-all",
                    "focus:ring-2 focus:ring-[var(--color-secondary)]/20 focus:border-[var(--color-secondary)]",
                    emailInvalid
                      ? "border-[var(--color-error)] focus:ring-[var(--color-error)]/20 focus:border-[var(--color-error)]"
                      : "border-[var(--color-outline-variant)]"
                  )}
                />
              </div>
              {emailInvalid && (
                <p className="text-xs text-[var(--color-error)]" role="alert">
                  Ingresa un correo electrónico válido
                </p>
              )}
            </div>

            {/* Password */}
            <div className="space-y-1.5">
              <label htmlFor="password" className="block text-xs font-semibold text-[var(--color-on-surface-variant)] uppercase tracking-wider">
                Password
              </label>
              <div className="relative group">
                <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-outline)] group-focus-within:text-[var(--color-secondary)] transition-colors text-[20px]">
                  lock
                </span>
                <input
                  id="password"
                  type={showPass ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => { setPassword(e.target.value); setError(null); }}
                  placeholder="••••••••"
                  disabled={loading}
                  required
                  className={cn(
                    "w-full h-10 pl-10 pr-10 bg-white border rounded-lg text-sm outline-none transition-all",
                    "focus:ring-2 focus:ring-[var(--color-secondary)]/20 focus:border-[var(--color-secondary)]",
                    passwordInvalid
                      ? "border-[var(--color-error)] focus:ring-[var(--color-error)]/20 focus:border-[var(--color-error)]"
                      : "border-[var(--color-outline-variant)]"
                  )}
                />
                <button
                  type="button"
                  onClick={() => setShowPass((p) => !p)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--color-outline)] hover:text-[var(--color-on-surface)] transition-colors"
                  aria-label={showPass ? "Ocultar contraseña" : "Mostrar contraseña"}
                >
                  <span className="material-symbols-outlined text-[20px]">
                    {showPass ? "visibility_off" : "visibility"}
                  </span>
                </button>
              </div>
              {passwordInvalid && (
                <p className="text-xs text-[var(--color-error)]" role="alert">
                  La contraseña parece muy corta
                </p>
              )}
            </div>

            {/* Remember me + recover */}
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  className="size-4 rounded border-[var(--color-outline-variant)] text-[var(--color-secondary)] focus:ring-[var(--color-secondary)]/20"
                />
                <span className="text-xs font-medium text-[var(--color-on-surface-variant)]">Remember Me</span>
              </label>
              <a href="#" className="text-xs font-semibold text-[var(--color-secondary)] hover:text-[var(--color-secondary-container)] transition-colors">
                Recover Password
              </a>
            </div>

            {/* Error banner */}
            {error && <ErrorBanner error={error} />}

            {/* Submit */}
            <button
              type="submit"
              disabled={loading || !email || !password || emailInvalid || passwordInvalid}
              className={cn(
                "w-full h-12 rounded-lg font-semibold text-sm text-white flex items-center justify-center gap-2 transition-all",
                "bg-[var(--color-secondary)] hover:bg-[var(--color-secondary-container)] active:scale-[0.98]",
                "disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100"
              )}
            >
              {loading ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  Verificando…
                </>
              ) : (
                <>
                  Sign In
                  <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                </>
              )}
            </button>
          </form>

          {/* SSO */}
          <div className="mt-6 pt-6 border-t border-[var(--color-outline-variant)]">
            <p className="text-center text-xs font-semibold text-[var(--color-on-surface-variant)] mb-4 uppercase tracking-widest">
              Or Continue With
            </p>
            <div className="grid grid-cols-2 gap-3">
              <button className="h-10 border border-[var(--color-outline-variant)] rounded-lg flex items-center justify-center gap-2 hover:bg-[var(--color-surface-container-low)] transition-colors">
                <span className="text-sm text-[var(--color-on-surface)] font-medium">Google</span>
              </button>
              <button className="h-10 border border-[var(--color-outline-variant)] rounded-lg flex items-center justify-center gap-2 hover:bg-[var(--color-surface-container-low)] transition-colors">
                <span className="material-symbols-outlined text-[var(--color-on-surface)] text-[18px]">hub</span>
                <span className="text-sm text-[var(--color-on-surface)] font-medium">Zendesk</span>
              </button>
            </div>
          </div>

          <p className="mt-5 text-center text-xs text-[var(--color-on-surface-variant)]">
            {"Don't have an account? "}
            <a href="#" className="font-bold text-[var(--color-secondary)] hover:underline">Contact Sales</a>
          </p>
        </div>

        {/* Small footer */}
        <p className="absolute bottom-4 text-[11px] text-[var(--color-outline)]">
          © 2025 BHEEX AI. All Rights Reserved. | Privacy Policy
        </p>
      </main>
    </div>
  );
}

// ── Page export ───────────────────────────────────────────────────────────────

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="grid min-h-screen place-items-center">
          <Loader2 className="size-5 animate-spin text-[var(--color-outline)]" aria-label="Cargando" />
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
