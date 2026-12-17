import { useState } from "preact/hooks";
import { post } from "../api";
import { signIn, refresh, store } from "../store";
import { Field, fail, toast } from "../ui";

export function AuthScreen() {
  const [mode, setMode] = useState<"in" | "up">("in");
  const [username, setU] = useState(""), [password, setP] = useState(""), [name, setN] = useState("");
  const [busy, setBusy] = useState(false);
  async function go(e: Event) {
    e.preventDefault();
    setBusy(true);
    try {
      const r = mode === "in"
        ? await post("/auth/login", { username: username.trim(), password })
        : await post("/auth/register", { username: username.trim(), password, displayName: name.trim() || username.trim() });
      signIn(r.token);
    } catch (err) { fail(err); } finally { setBusy(false); }
  }
  return (
    <div class="shell">
      <div class="page" style="display:flex;flex-direction:column;justify-content:center;gap:22px;padding-top:calc(var(--sat) + 40px)">
        <div class="center">
          <img src="/app/icon-192.png" width="84" height="84" style="border-radius:22px" alt="" />
          <h1 class="title" style="margin-top:14px">Tandem</h1>
          <p class="sub" style="margin:6px 0 0">A little world for two.</p>
        </div>
        <form class="card" onSubmit={go}>
          <Field label="Username"><input type="text" autoCapitalize="none" autoCorrect="off" autocomplete="username" value={username} onInput={(e) => setU((e.target as HTMLInputElement).value)} /></Field>
          {mode === "up" && <Field label="Your name"><input type="text" autocomplete="name" value={name} onInput={(e) => setN((e.target as HTMLInputElement).value)} /></Field>}
          <Field label="Password"><input type="password" autocomplete={mode === "in" ? "current-password" : "new-password"} value={password} onInput={(e) => setP((e.target as HTMLInputElement).value)} /></Field>
          <button class="btn block" style="margin-top:16px" disabled={busy || !username || !password}>{mode === "in" ? "Sign in" : "Create account"}</button>
        </form>
        <button class="sub center" onClick={() => setMode(mode === "in" ? "up" : "in")}>{mode === "in" ? "New here? Create an account" : "I already have an account"}</button>
        <p class="small center">Signed up with Google on your phone? Open Tandem there, go to Profile, and set a password. Then sign in here with your username and that password.</p>
      </div>
    </div>
  );
}

export function PairScreen() {
  const s = store().sync!;
  const [code, setCode] = useState(""), [busy, setBusy] = useState(false);
  const mine = s.couple.inviteCode;
  async function create() { setBusy(true); try { await post("/couple"); await refresh(); } catch (e) { fail(e); } finally { setBusy(false); } }
  async function join() { setBusy(true); try { await post("/couple/join", { code: code.trim().toUpperCase() }); await refresh(); toast("Paired"); } catch (e) { fail(e); } finally { setBusy(false); } }
  return (
    <div class="page">
      <h1 class="title">Find your person</h1>
      <p class="sub">Hi {s.me.displayName}. Share your code with your partner, or enter theirs.</p>
      <div class="card">
        <h3>Your invite code</h3>
        {mine
          ? <p class="title" style="letter-spacing:6px;margin:10px 0 0">{mine}</p>
          : <button class="btn block" style="margin-top:12px" disabled={busy} onClick={create}>Create my code</button>}
      </div>
      <div class="card">
        <h3>Have a code?</h3>
        <Field label="Partner's code"><input type="text" autoCapitalize="characters" autoCorrect="off" value={code} onInput={(e) => setCode((e.target as HTMLInputElement).value)} /></Field>
        <button class="btn block" style="margin-top:14px" disabled={busy || code.trim().length < 4} onClick={join}>Join</button>
      </div>
    </div>
  );
}
