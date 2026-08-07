import React, { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "./supabaseClient";

const BROWN = "#5C2E00";

export default function Auth({ children }: { children: (session: Session) => React.ReactNode }) {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => listener.subscription.unsubscribe();
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setInfo("");
    setBusy(true);
    try {
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      } else {
        const { error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
        setInfo("Cuenta creada. Si tu proyecto de Supabase pide confirmar el email, revisá tu correo antes de entrar.");
      }
    } catch (err: any) {
      setError(err.message || "Algo salió mal.");
    } finally {
      setBusy(false);
    }
  }

  if (session === undefined) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "-apple-system, BlinkMacSystemFont, sans-serif" }}>
        <span style={{ color: BROWN, fontWeight: 700 }}>Josefina</span>
      </div>
    );
  }

  if (session) {
    return <>{children(session)}</>;
  }

  return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#FFFFFF", fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Text', Inter, sans-serif", padding: 20 }}>
      <form onSubmit={handleSubmit} style={{ width: "100%", maxWidth: 340, display: "flex", flexDirection: "column", gap: 12 }}>
        <h1 style={{ color: BROWN, fontSize: 24, fontWeight: 700, textAlign: "center", marginBottom: 4 }}>Josefina</h1>
        <p style={{ color: "#A9877A", fontSize: 13, textAlign: "center", marginBottom: 12 }}>
          {mode === "signin" ? "Entrá con tu cuenta" : "Creá tu cuenta"}
        </p>
        <input
          type="email"
          required
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          style={{ border: "1.5px solid #F2D9DF", borderRadius: 12, padding: "11px 14px", fontSize: 14, outline: "none" }}
        />
        <input
          type="password"
          required
          minLength={6}
          placeholder="Contraseña"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          style={{ border: "1.5px solid #F2D9DF", borderRadius: 12, padding: "11px 14px", fontSize: 14, outline: "none" }}
        />
        {error && <p style={{ color: "#A95F75", fontSize: 12, margin: 0 }}>{error}</p>}
        {info && <p style={{ color: "#A95F75", fontSize: 12, margin: 0 }}>{info}</p>}
        <button
          type="submit"
          disabled={busy}
          style={{ background: BROWN, color: "#FFFFFF", border: "none", borderRadius: 14, padding: "12px 18px", fontSize: 14, fontWeight: 600, cursor: "pointer" }}
        >
          {mode === "signin" ? "Entrar" : "Crear cuenta"}
        </button>
        <button
          type="button"
          onClick={() => { setMode(mode === "signin" ? "signup" : "signin"); setError(""); setInfo(""); }}
          style={{ background: "none", border: "none", color: "#A95F75", fontSize: 13, cursor: "pointer" }}
        >
          {mode === "signin" ? "¿No tenés cuenta? Creá una" : "¿Ya tenés cuenta? Entrá"}
        </button>
      </form>
    </div>
  );
}
