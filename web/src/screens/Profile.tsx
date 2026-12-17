import { useState } from "preact/hooks";
import { patch } from "../api";
import { Avatar, Field, Sheet, fail, toast } from "../ui";
import { refresh, signOut, useStore } from "../store";

export const WEB_VERSION = "1.0.0";

export function ProfilePage() {
  const { sync: s } = useStore();
  const [edit, setEdit] = useState(false), [date, setDate] = useState(false);
  if (!s) return null;
  const p = s.couple.partner!;
  return (
    <div class="page">
      <h1 class="title">Profile</h1>
      <div class="card row">
        <Avatar name={s.me.displayName} userId={s.me.id} version={s.me.hasAvatar ? s.me.avatarVersion : 0} size={64} />
        <div class="grow"><h3 style="font-size:22px">{s.me.displayName}</h3><div class="small">@{s.me.username}</div>{s.me.bio && <p class="sub" style="margin:4px 0 0">{s.me.bio}</p>}</div>
        <button class="btn ghost sm" onClick={() => setEdit(true)}>Edit</button>
      </div>
      <div class="card row">
        <Avatar name={p.displayName} userId={p.id} version={p.hasAvatar ? p.avatarVersion : 0} size={64} />
        <div class="grow"><h3 style="font-size:22px">{p.displayName}</h3><div class="small">@{p.username}</div>{p.bio && <p class="sub" style="margin:4px 0 0">{p.bio}</p>}</div>
      </div>
      <button class="card row between tap" style="width:100%;text-align:left" onClick={() => setDate(true)}>
        <div><b>Together since</b><div class="sub">{s.couple.anniversary ? new Date(s.couple.anniversary + "T12:00").toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" }) : "Set your date"}</div></div>
        <span class="pill">Change</span>
      </button>
      <button class="btn ghost block" onClick={async () => { await refresh(); toast("Up to date"); }}>Refresh</button>
      <button class="btn danger block" onClick={() => { if (confirm("Sign out of Tandem on this phone?")) signOut(); }}>Sign out</button>
      <p class="small center">Tandem for iPhone {WEB_VERSION}</p>
      {edit && <EditMe onClose={() => setEdit(false)} />}
      {date && <EditDate onClose={() => setDate(false)} />}
    </div>
  );
}

function EditMe({ onClose }: { onClose: () => void }) {
  const { sync: s } = useStore();
  const [name, setName] = useState(s!.me.displayName), [bio, setBio] = useState(s!.me.bio);
  async function save() { try { await patch("/me", { displayName: name.trim(), bio: bio.trim() }); await refresh(); onClose(); } catch (e) { fail(e); } }
  return (
    <Sheet onClose={onClose}>
      <h2>Edit profile</h2>
      <Field label="Name"><input type="text" maxLength={40} value={name} onInput={(e) => setName((e.target as HTMLInputElement).value)} /></Field>
      <Field label="About you"><textarea maxLength={160} value={bio} onInput={(e) => setBio((e.target as HTMLTextAreaElement).value)} /></Field>
      <button class="btn block" disabled={!name.trim()} onClick={save}>Save</button>
    </Sheet>
  );
}

function EditDate({ onClose }: { onClose: () => void }) {
  const { sync: s } = useStore();
  const [d, setD] = useState(s!.couple.anniversary ?? "");
  async function save() { try { await patch("/couple", { anniversary: d }); await refresh(); onClose(); } catch (e) { fail(e); } }
  return (
    <Sheet onClose={onClose}>
      <h2>Together since</h2>
      <input type="date" value={d} onInput={(e) => setD((e.target as HTMLInputElement).value)} />
      <button class="btn block" disabled={!d} onClick={save}>Save</button>
    </Sheet>
  );
}
