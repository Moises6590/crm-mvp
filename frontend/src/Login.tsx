import { useState } from "react";
import { api } from "./api";
import { LoginBackground } from "./LoginBackground";

export function Login({ onLogin }: { onLogin: () => void }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function enter(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    setError("");
    setLoading(true);
    try {
      await api.login(email, password);
      onLogin();
    } catch (err) {
      const message = String(err);
      setError(message.includes("429") ? "Muitas tentativas. Espere 15 minutos."
        : /40[01]/.test(message) ? "E-mail ou senha incorretos."
        : "Não foi possível falar com o servidor.");
      setLoading(false);
    }
  }

  return (
    <main className="login-page">
      <LoginBackground />
      <form className="login" onSubmit={enter}>
        <header>
          <h1>CRM MVP</h1>
          <p>Contatos, empresas e negócios em um só lugar.</p>
        </header>
        <label>
          E-mail
          <input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <label>
          Senha
          <input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </label>
        {/* aria-disabled em vez de disabled: o botão não perde o foco do teclado durante o envio. */}
        <button type="submit" aria-disabled={loading}>{loading ? "Entrando…" : "Entrar"}</button>
        {error && <p className="err" role="alert">{error}</p>}
      </form>
    </main>
  );
}
