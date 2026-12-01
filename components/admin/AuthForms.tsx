"use client";
import { useActionState } from "react";
import { acceptInviteAction, inviteAction, loginAction, setupAction } from "@/app/(admin)/admin/actions";

type St = { error?: string; link?: string; email?: string } | undefined;

export function LoginForm() {
  const [st, act, pending] = useActionState<St, FormData>(loginAction, undefined);
  return (
    <form action={act} className="card auth">
      <h1>Entrar na central</h1>
      <label>E-mail<input name="email" type="email" autoComplete="username" required /></label>
      <label>Senha<input name="password" type="password" autoComplete="current-password" required /></label>
      {st?.error && <p className="err" role="alert">{st.error}</p>}
      <button className="b" disabled={pending}>{pending ? "Entrando…" : "Entrar"}</button>
    </form>
  );
}

export function SetupForm() {
  const [st, act, pending] = useActionState<St, FormData>(setupAction, undefined);
  return (
    <form action={act} className="card auth">
      <h1>Criar a conta principal</h1>
      <p className="mut">Este passo só aparece uma vez. O código de primeiro acesso está nos logs do serviço no Railway (aba Deployments → View logs).</p>
      <label>Código de primeiro acesso<input name="code" required autoComplete="off" /></label>
      <label>Seu nome<input name="name" required autoComplete="name" /></label>
      <label>E-mail<input name="email" type="email" required autoComplete="username" /></label>
      <label>Senha (mínimo 10 caracteres)<input name="password" type="password" minLength={10} required autoComplete="new-password" /></label>
      {st?.error && <p className="err" role="alert">{st.error}</p>}
      <button className="b" disabled={pending}>{pending ? "Criando…" : "Criar conta e entrar"}</button>
    </form>
  );
}

export function InviteAcceptForm({ token, email }: { token: string; email: string }) {
  const [st, act, pending] = useActionState<St, FormData>(acceptInviteAction, undefined);
  return (
    <form action={act} className="card auth">
      <h1>Crie sua senha</h1>
      <p className="mut">Acesso para {email}.</p>
      <input type="hidden" name="token" value={token} />
      <label>Senha (mínimo 10 caracteres)<input name="password" type="password" minLength={10} required autoComplete="new-password" /></label>
      {st?.error && <p className="err" role="alert">{st.error}</p>}
      <button className="b" disabled={pending}>{pending ? "Salvando…" : "Salvar e entrar"}</button>
    </form>
  );
}

export function InviteForm({ origin }: { origin: string }) {
  const [st, act, pending] = useActionState<St, FormData>(inviteAction, undefined);
  return (
    <form action={act} className="card">
      <h2>Convidar pessoa</h2>
      <div className="grid2">
        <label>Nome<input name="name" required /></label>
        <label>E-mail<input name="email" type="email" required /></label>
      </div>
      {st?.error && <p className="err" role="alert">{st.error}</p>}
      {st?.link && (
        <div className="ok">
          <p>Convite criado para <strong>{st.email}</strong>. Envie este link para a pessoa (vale por 7 dias):</p>
          <input readOnly value={origin + st.link} onFocus={(e) => e.currentTarget.select()} />
        </div>
      )}
      <button className="b" disabled={pending}>{pending ? "Gerando…" : "Gerar link de convite"}</button>
    </form>
  );
}
