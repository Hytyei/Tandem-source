import { useEffect, useState } from "preact/hooks";
import { del, get, patch, post, put } from "../api";
import { DATE_TYPES, SPECIAL, find } from "../catalog";
import { occasionEvents, upcoming } from "../occasions";
import { Ev, isoDay, meId, pad, parseDay, refresh, useStore } from "../store";
import { Field, Icon, Segmented, Sheet, fail, toast } from "../ui";

export function CalendarPage() {
  const [tab, setTab] = useState("calendar");
  return (
    <div class="page">
      <h1 class="title">Calendar</h1>
      <Segmented value={tab} options={[["calendar", "Calendar"], ["special", "Special"], ["notes", "Notes"]]} onChange={setTab} />
      {tab === "calendar" ? <Month /> : tab === "special" ? <Special /> : <Notes />}
    </div>
  );
}

/** Events that fall on a given day (yearly ones recur; occasions are added by the app). */
export function eventsOn(events: Ev[], day: string): Ev[] {
  const d = parseDay(day);
  return [...events, ...occasionEvents(d)].filter((e) => {
    if (e.date === day) return true;
    if (!e.repeatYearly) return false;
    const o = parseDay(e.date);
    return o.getMonth() === d.getMonth() && o.getDate() === d.getDate() && o.getFullYear() <= d.getFullYear();
  }).filter((e, i, a) => a.findIndex((x) => x.id === e.id) === i);
}

function Month() {
  const { sync: s } = useStore();
  const [cur, setCur] = useState(() => { const t = new Date(); return new Date(t.getFullYear(), t.getMonth(), 1); });
  const [sel, setSel] = useState(isoDay());
  const [edit, setEdit] = useState<Ev | "new" | null>(null);
  const events = s!.events;
  const first = cur.getDay(), days = new Date(cur.getFullYear(), cur.getMonth() + 1, 0).getDate();
  const cells = [...Array(first).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  const today = isoDay();
  const dayEvents = eventsOn(events, sel);
  const soon = upcoming(events, 30).slice(0, 6);
  return (
    <>
      <div class="card">
        <div class="row between" style="margin-bottom:10px">
          <button class="back" onClick={() => setCur(new Date(cur.getFullYear(), cur.getMonth() - 1, 1))}><Icon name="back" /></button>
          <h3 style="font-size:20px">{cur.toLocaleDateString(undefined, { month: "long", year: "numeric" })}</h3>
          <button class="back" style="transform:scaleX(-1)" onClick={() => setCur(new Date(cur.getFullYear(), cur.getMonth() + 1, 1))}><Icon name="back" /></button>
        </div>
        <div style="display:grid;grid-template-columns:repeat(7,1fr);text-align:center;gap:2px">
          {["S", "M", "T", "W", "T", "F", "S"].map((d) => <div class="small">{d}</div>)}
          {cells.map((n) => {
            if (!n) return <div />;
            const ds = `${cur.getFullYear()}-${pad(cur.getMonth() + 1)}-${pad(n)}`;
            const has = eventsOn(events, ds).length > 0;
            return (
              <button onClick={() => setSel(ds)} style={`height:42px;border-radius:12px;position:relative;${ds === sel ? "background:var(--accent);color:#1a1240;font-weight:600" : ds === today ? "border:1px solid var(--ter)" : ""}`}>
                {n}{has && <i style={`position:absolute;left:50%;bottom:5px;width:5px;height:5px;margin-left:-2.5px;border-radius:50%;background:${ds === sel ? "#1a1240" : "var(--me)"}`} />}
              </button>
            );
          })}
        </div>
      </div>
      <div class="row between"><h3 style="font-size:19px">{parseDay(sel).toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}</h3>
        <button class="btn sm" onClick={() => setEdit("new")}><Icon name="plus" size={18} />Add</button></div>
      {dayEvents.length === 0 ? <p class="sub">Nothing planned.</p> : dayEvents.map((e) => <EventRow e={e} onEdit={setEdit} />)}
      {soon.length > 0 && <><h3 style="font-size:19px;margin-top:22px">Next 30 days</h3>
        {soon.map((u) => <div class="card row"><span class="emoji">{u.emoji}</span><div class="grow"><b>{u.title}</b><div class="small">{u.when}</div></div></div>)}</>}
      {edit && <EventSheet ev={edit === "new" ? null : edit} day={sel} special={false} onClose={() => setEdit(null)} />}
    </>
  );
}

function EventRow({ e, onEdit }: { e: Ev; onEdit: (e: Ev) => void }) {
  const occ = e.kind === "occasion";
  return (
    <button class="card row tap" style="width:100%;text-align:left" onClick={() => !occ && onEdit(e)} disabled={occ}>
      <span class="emoji">{e.emoji}</span>
      <div class="grow"><b>{e.title}</b><div class="small">{e.time ?? (occ ? "Occasion" : "All day")}{e.repeatYearly ? " · every year" : ""}</div></div>
    </button>
  );
}

function Special() {
  const { sync: s } = useStore();
  const [edit, setEdit] = useState<Ev | "new" | null>(null);
  const list = s!.events.filter((e) => e.kind === "special").map((e) => {
    let d = parseDay(e.date); const t = parseDay(isoDay());
    if (e.repeatYearly) { d = new Date(t.getFullYear(), d.getMonth(), d.getDate()); if (d < t) d = new Date(t.getFullYear() + 1, d.getMonth(), d.getDate()); }
    return { e, n: Math.round((d.getTime() - t.getTime()) / 86400000) };
  }).sort((a, b) => (a.n >= 0 ? a.n : 1e6 - a.n) - (b.n >= 0 ? b.n : 1e6 - b.n));
  return (
    <>
      <div class="row between"><p class="sub" style="margin:0">Days worth counting down to</p><button class="btn sm" onClick={() => setEdit("new")}><Icon name="plus" size={18} />Add</button></div>
      {list.length === 0 && <p class="sub center">No special days yet.</p>}
      {list.map(({ e, n }) => (
        <button class="card row tap" style="width:100%;text-align:left" onClick={() => setEdit(e)}>
          <span class="emoji" style="font-size:30px">{e.emoji}</span>
          <div class="grow"><b>{e.title}</b><div class="small">{parseDay(e.date).toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric" })}</div></div>
          <div class="center"><div class="title" style="font-size:28px">{Math.abs(n)}</div><div class="small">{n === 0 ? "today" : n > 0 ? "days left" : "days ago"}</div></div>
        </button>
      ))}
      {edit && <EventSheet ev={edit === "new" ? null : edit} day={isoDay()} special onClose={() => setEdit(null)} />}
    </>
  );
}

function EventSheet({ ev, day, special, onClose }: { ev: Ev | null; day: string; special: boolean; onClose: () => void }) {
  const [title, setTitle] = useState(ev?.title ?? ""), [date, setDate] = useState(ev?.date ?? day), [time, setTime] = useState(ev?.time ?? "");
  const [yearly, setYearly] = useState(ev?.repeatYearly ?? special), [notes, setNotes] = useState(ev?.notes ?? "");
  const [emoji, setEmoji] = useState(ev?.emoji ?? (special ? "⭐" : "❤️"));
  const [cat, setCat] = useState<string | null>(ev?.category ?? (special ? "custom" : null));
  const [dtype, setDtype] = useState<string | null>(ev?.dateType ?? null);
  const [busy, setBusy] = useState(false);
  async function save() {
    setBusy(true);
    const body = { title: title.trim(), emoji, date, time: special || !time ? null : time, repeatYearly: yearly, notes: notes.trim(), kind: special ? "special" : "event", category: special ? cat : null, dateType: special ? null : dtype };
    try { ev ? await put(`/events/${ev.id}`, body) : await post("/events", body); await refresh(); onClose(); } catch (e) { fail(e); setBusy(false); }
  }
  async function remove() { if (!ev || !confirm("Delete this?")) return; try { await del(`/events/${ev.id}`); await refresh(); onClose(); } catch (e) { fail(e); } }
  return (
    <Sheet onClose={onClose}>
      <h2>{ev ? "Edit" : special ? "New special day" : "New event"}</h2>
      {special && <div class="row wrap" style="gap:6px">{SPECIAL.map((c) => <button class={"chip" + (cat === c.key ? " on" : "")} onClick={() => { setCat(c.key); setEmoji(c.emoji!); if (!title) setTitle(c.label); }}>{c.emoji} {c.label}</button>)}</div>}
      <Field label="Title"><input type="text" maxLength={60} value={title} onInput={(e) => setTitle((e.target as HTMLInputElement).value)} /></Field>
      <Field label="Date"><input type="date" value={date} onInput={(e) => setDate((e.target as HTMLInputElement).value)} /></Field>
      {!special && <Field label="Time (optional)"><input type="time" value={time} onInput={(e) => setTime((e.target as HTMLInputElement).value)} /></Field>}
      {!special && <div class="row wrap" style="gap:6px">{DATE_TYPES.map((t) => <button class={"chip" + (dtype === t.key ? " on" : "")} onClick={() => { setDtype(dtype === t.key ? null : t.key); if (dtype !== t.key) setEmoji(t.emoji!); }}>{t.emoji} {t.label}</button>)}</div>}
      <label class="row"><input type="checkbox" checked={yearly} onChange={(e) => setYearly((e.target as HTMLInputElement).checked)} style="width:22px;height:22px" /><span>Repeat every year</span></label>
      <Field label="Notes"><textarea maxLength={300} value={notes} onInput={(e) => setNotes((e.target as HTMLTextAreaElement).value)} /></Field>
      <button class="btn block" disabled={busy || !title.trim()} onClick={save}>Save</button>
      {ev && <button class="btn danger block" onClick={remove}>Delete</button>}
    </Sheet>
  );
}

// ---- shared notes and checklists
type Note = { id: string; title: string; body: string; kind: "note" | "list"; pinned: boolean; updatedAt: number; items: { id: string; text: string; done: boolean }[] };

function Notes() {
  const [notes, setNotes] = useState<Note[] | null>(null);
  const [open, setOpen] = useState<Note | "new" | null>(null);
  const load = () => get<{ notes: Note[] }>("/notes").then((r) => setNotes(r.notes)).catch(fail);
  useEffect(() => { load(); const t = setInterval(load, 30000); return () => clearInterval(t); }, []);
  if (!notes) return <p class="sub center">Loading…</p>;
  return (
    <>
      <div class="row between"><p class="sub" style="margin:0">Shared notes and lists</p><button class="btn sm" onClick={() => setOpen("new")}><Icon name="plus" size={18} />New</button></div>
      {notes.length === 0 && <p class="sub center">Nothing here yet.</p>}
      {notes.map((n) => (
        <button class="card tap" style="width:100%;text-align:left" onClick={() => setOpen(n)}>
          <b>{n.pinned ? "📌 " : ""}{n.title || (n.kind === "list" ? "List" : "Note")}</b>
          {n.kind === "list"
            ? <div class="small">{n.items.filter((i) => i.done).length} of {n.items.length} done</div>
            : <div class="sub trunc" style="margin-top:2px">{n.body}</div>}
        </button>
      ))}
      {open && <NoteSheet note={open === "new" ? null : open} onClose={() => { setOpen(null); load(); }} />}
    </>
  );
}

function NoteSheet({ note, onClose }: { note: Note | null; onClose: () => void }) {
  const [n, setN] = useState<Note | null>(note);
  const [kind, setKind] = useState<"note" | "list">(note?.kind ?? "note");
  const [title, setTitle] = useState(note?.title ?? ""), [body, setBody] = useState(note?.body ?? ""), [newItem, setNewItem] = useState("");
  const [busy, setBusy] = useState(false);
  async function save() {
    setBusy(true);
    try {
      if (n) setN(await put(`/notes/${n.id}`, { title: title.trim(), body: body.trim() }));
      else setN(await post("/notes", { title: title.trim(), body: body.trim(), kind }));
      toast("Saved");
      if (!n && kind === "note") onClose();
    } catch (e) { fail(e); } finally { setBusy(false); }
  }
  async function add() {
    if (!newItem.trim()) return;
    try {
      let cur = n;
      if (!cur) cur = await post("/notes", { title: title.trim(), body: "", kind: "list" });
      setN(await post(`/notes/${cur!.id}/items`, { text: newItem.trim() })); setNewItem("");
    } catch (e) { fail(e); }
  }
  async function tick(id: string, done: boolean) { try { setN(await put(`/notes/items/${id}`, { done })); } catch (e) { fail(e); } }
  async function drop(id: string) { try { await del(`/notes/items/${id}`); setN({ ...n!, items: n!.items.filter((i) => i.id !== id) }); } catch (e) { fail(e); } }
  async function pin() { try { setN(await put(`/notes/${n!.id}`, { pinned: !n!.pinned })); } catch (e) { fail(e); } }
  async function remove() { if (n && confirm("Delete this note?")) { try { await del(`/notes/${n.id}`); onClose(); } catch (e) { fail(e); } } }
  return (
    <Sheet onClose={onClose}>
      {!note && <Segmented value={kind} options={[["note", "Note"], ["list", "List"]]} onChange={(v) => setKind(v as any)} />}
      <input type="text" placeholder="Title" maxLength={60} value={title} onInput={(e) => setTitle((e.target as HTMLInputElement).value)} />
      {kind === "note"
        ? <textarea placeholder="Write something" maxLength={2000} style="min-height:180px" value={body} onInput={(e) => setBody((e.target as HTMLTextAreaElement).value)} />
        : <>
          {n?.items.map((i) => (
            <div class="row"><button class="back" onClick={() => tick(i.id, !i.done)} style={i.done ? "background:var(--accent);color:#1a1240" : ""}>{i.done && <Icon name="check" size={18} />}</button>
              <span class="grow" style={i.done ? "text-decoration:line-through;opacity:.5" : ""}>{i.text}</span>
              <button onClick={() => drop(i.id)} aria-label="Remove"><Icon name="close" size={18} /></button></div>))}
          <div class="row"><input type="text" placeholder="Add an item" maxLength={120} value={newItem} onInput={(e) => setNewItem((e.target as HTMLInputElement).value)} onKeyDown={(e) => e.key === "Enter" && add()} />
            <button class="btn sm" onClick={add}>Add</button></div></>}
      {(kind === "note" || n) && <button class="btn block" disabled={busy} onClick={save}>Save</button>}
      {n && <div class="row"><button class="btn ghost sm grow" onClick={pin}>{n.pinned ? "Unpin" : "Pin"}</button><button class="btn danger sm grow" onClick={remove}>Delete</button></div>}
    </Sheet>
  );
}
