import { useState } from "react";
import { api } from "./api";

export function Login({ onLogin }: { onLogin: () => void }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  async function enter(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    try {
      await api.login(email, password);
      onLogin();
    } catch (err) {
      const message = String(err);
      setError(message.includes("429") ? "Muitas tentativas. Espere 15 minutos."
        : /40[01]/.test(message) ? "E-mail ou senha incorretos."
        : "Não foi possível falar com o servidor.");
    }
  }

  return (
    <form className="login" onSubmit={enter}>
      <h1>CRM MVP</h1>
      <input type="email" autoComplete="username" placeholder="E-mail" value={email} onChange={(e) => setEmail(e.target.value)} required />
      <input type="password" autoComplete="current-password" placeholder="Senha" value={password} onChange={(e) => setPassword(e.target.value)} required />
      <button type="submit">Entrar</button>
      {error && <p className="err">{error}</p>}
    </form>
  );
}
