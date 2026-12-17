import { useEffect, useRef, useState } from "preact/hooks";
import { del, get, getToken, post, put } from "../api";
import { DATE_TYPES, MOODS, RATING_LABELS, find, moodArt, moodHeadline, moodTint } from "../catalog";
import { toJpeg } from "../image";
import { Diary, ago, isoDay, meId, nameOf, refresh, useStore } from "../store";
import { Avatar, Field, Hearts, Icon, Img, Segmented, Sheet, fail, toast } from "../ui";
import { Reactions } from "./Home";

export function Echoes() {
  const { sync: s } = useStore();
  const [tab, setTab] = useState("diary");
  const [edit, setEdit] = useState<Diary | "new" | null>(null);
  if (!s) return null;
  return (
    <div class="page">
      <div class="row between"><h1 class="title">Echoes</h1>
        {tab === "diary" && <button class="btn sm" onClick={() => setEdit("new")}><Icon name="plus" size={18} />Write</button>}</div>
      <Segmented value={tab} options={[["diary", "Diary"], ["moods", "Moods"]]} onChange={setTab} />
      {tab === "diary" ? <DiaryFeed onEdit={setEdit} /> : <MoodFeed />}
      {edit && <DiarySheet entry={edit === "new" ? null : edit} onClose={() => setEdit(null)} />}
    </div>
  );
}

function MoodFeed() {
  const { sync: s } = useStore();
  const [more, setMore] = useState<any[]>([]);
  const [done, setDone] = useState(false);
  const all = [...s!.moods, ...more];
  async function older() {
    try {
      const r = await get<{ moods: any[] }>(`/moods?limit=40&before=${all[all.length - 1].createdAt}`);
      setMore([...more, ...r.moods]); if (r.moods.length < 40) setDone(true);
    } catch (e) { fail(e); }
  }
  if (!all.length) return <p class="sub center">No moods yet. Share one from Today.</p>;
  return (
    <div>
      {all.map((m) => (
        <div class="card row" style="margin-bottom:10px;align-items:flex-start">
          <img src={moodArt(m)} alt="" width="64" height="64" style="border-radius:16px;object-fit:cover" loading="lazy" />
          <div class="grow">
            <div class="row between"><b>{moodHeadline(m)}</b><span class="small">{ago(m.createdAt)}</span></div>
            <div class="small" style={`color:${moodTint(m)}`}>{nameOf(m.userId)}</div>
            {m.note && <p class="sub" style="margin:4px 0 0">“{m.note}”</p>}
            <Reactions type="mood" id={m.id} list={m.reactions} owner={m.userId} />
          </div>
        </div>
      ))}
      {!done && all.length >= 60 && <button class="btn ghost block" onClick={older}>Older moods</button>}
    </div>
  );
}

function DiaryFeed({ onEdit }: { onEdit: (d: Diary) => void }) {
  const { sync: s } = useStore();
  const [more, setMore] = useState<Diary[]>([]);
  const [done, setDone] = useState(false);
  const list = [...s!.diary, ...more];
  async function older() {
    try {
      const r = await get<{ entries: Diary[] }>(`/diary?limit=30&offset=${list.length}`);
      setMore([...more, ...r.entries]); if (r.entries.length < 30) setDone(true);
    } catch (e) { fail(e); }
  }
  if (!list.length) return <p class="sub center">No notes yet. Write the first one.</p>;
  return (
    <div>
      {list.map((d) => <DiaryCard d={d} onEdit={onEdit} />)}
      {!done && list.length >= 40 && <button class="btn ghost block" onClick={older}>Older notes</button>}
    </div>
  );
}

function DiaryCard({ d, onEdit }: { d: Diary; onEdit: (d: Diary) => void }) {
  const mine = d.userId === meId();
  const { sync: s } = useStore();
  const who = mine ? s!.me : s!.couple.partner!;
  const dt = find(DATE_TYPES, d.dateType);
  const day = d.entryDate ?? isoDay(new Date(d.createdAt));
  const [big, setBig] = useState<string | null>(null);
  return (
    <div class="card" style="margin-bottom:12px">
      <div class="row">
        <Avatar name={who.displayName} userId={who.id} version={who.hasAvatar ? who.avatarVersion : 0} size={36} />
        <div class="grow"><b>{mine ? "You" : who.displayName}</b><div class="small">{new Date(day + "T12:00").toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric", year: "numeric" })}</div></div>
        {mine && <button class="back" onClick={() => onEdit(d)} aria-label="Edit"><Icon name="edit" size={18} /></button>}
      </div>
      <p style="margin:12px 0 0;white-space:pre-wrap;user-select:text">{d.text}</p>
      {d.images.length > 0 && (
        <div class="row wrap" style="margin-top:10px;gap:8px">
          {d.images.map((id) => <Img path={`/diary/image/${id}`} style="width:96px;height:96px;object-fit:cover;border-radius:12px" onClick={() => setBig(id)} />)}
        </div>
      )}
      <div class="row wrap" style="margin-top:10px;gap:6px">
        {d.rating && <span class="pill"><Hearts n={d.rating} /> {RATING_LABELS[d.rating]}</span>}
        {dt && <span class="pill">{dt.emoji} {dt.label}</span>}
        {d.placeName && <span class="pill">📍 {d.placeName}</span>}
        {d.mood && <span class="pill">{find(MOODS, d.mood)?.label}</span>}
        {d.updatedAt > 0 && <span class="small">edited</span>}
      </div>
      <Reactions type="diary" id={d.id} list={d.reactions} owner={d.userId} />
      {big && <Sheet onClose={() => setBig(null)}><Img path={`/diary/image/${big}`} style="width:100%;border-radius:16px" /></Sheet>}
    </div>
  );
}

function DiarySheet({ entry, onClose }: { entry: Diary | null; onClose: () => void }) {
  const [text, setText] = useState(entry?.text ?? "");
  const [date, setDate] = useState(entry?.entryDate ?? isoDay());
  const [rating, setRating] = useState<number | null>(entry?.rating ?? null);
  const [dtype, setDtype] = useState<string | null>(entry?.dateType ?? null);
  const [mood, setMood] = useState<string | null>(entry?.mood ?? null);
  const [files, setFiles] = useState<File[]>([]);
  const [images, setImages] = useState<string[]>(entry?.images ?? []);
  const [busy, setBusy] = useState(false);
  const pick = useRef<HTMLInputElement>(null);
  const room = 4 - images.length - files.length;

  async function save() {
    setBusy(true);
    try {
      const body = { text: text.trim(), mood, entryDate: date, rating, dateType: dtype };
      const saved = entry ? await put(`/diary/${entry.id}`, body) : await post("/diary", body);
      let failed = 0;
      for (const f of files) {
        try { await fetch(`/diary/${saved.id}/images`, { method: "POST", headers: { authorization: `Bearer ${getToken()}`, "content-type": "image/jpeg" }, body: await toJpeg(f) }).then((r) => { if (!r.ok) throw 0; }); }
        catch { failed++; }
      }
      await refresh();
      toast(failed ? `Saved, but ${failed} picture${failed > 1 ? "s" : ""} didn't upload` : "Saved", failed > 0);
      onClose();
    } catch (e) { fail(e); setBusy(false); }
  }
  async function remove() {
    if (!entry || !confirm("Delete this note?")) return;
    try { await del(`/diary/${entry.id}`); await refresh(); onClose(); } catch (e) { fail(e); }
  }
  async function dropImage(id: string) {
    try { await del(`/diary/image/${id}`); setImages(images.filter((x) => x !== id)); await refresh(); } catch (e) { fail(e); }
  }
  return (
    <Sheet onClose={onClose}>
      <h2>{entry ? "Edit note" : "New note"}</h2>
      <textarea placeholder="What happened?" maxLength={2000} style="min-height:130px" value={text} onInput={(e) => setText((e.target as HTMLTextAreaElement).value)} />
      <Field label="Day it's about"><input type="date" max={isoDay()} value={date} onInput={(e) => setDate((e.target as HTMLInputElement).value)} /></Field>
      <div><p class="small" style="margin:0 0 6px">How much did it mean?</p>
        <div class="row" style="gap:4px">{[1, 2, 3, 4, 5].map((n) => (
          <button style="font-size:30px;color:#ff5c8a" onClick={() => setRating(rating === n ? null : n)} aria-label={`${n} hearts`}>{rating != null && n <= rating ? "♥" : "♡"}</button>))}
          <span class="sub">{rating ? RATING_LABELS[rating] : ""}</span></div></div>
      <div><p class="small" style="margin:0 0 6px">What did you do?</p>
        <div class="row wrap" style="gap:6px">{DATE_TYPES.map((t) => <button class={"chip" + (dtype === t.key ? " on" : "")} onClick={() => setDtype(dtype === t.key ? null : t.key)}>{t.emoji} {t.label}</button>)}</div></div>
      <div><p class="small" style="margin:0 0 6px">Mood</p>
        <div class="row wrap" style="gap:6px">{MOODS.map((m) => <button class={"chip" + (mood === m.key ? " on" : "")} onClick={() => setMood(mood === m.key ? null : m.key)}>{m.label}</button>)}</div></div>
      <div class="row wrap" style="gap:8px">
        {images.map((id) => <div style="position:relative"><Img path={`/diary/image/${id}`} style="width:76px;height:76px;object-fit:cover;border-radius:12px" />
          <button class="back" style="position:absolute;top:-6px;right:-6px;width:26px;height:26px" onClick={() => dropImage(id)}><Icon name="close" size={14} /></button></div>)}
        {files.map((f, i) => <div style="position:relative"><img src={URL.createObjectURL(f)} style="width:76px;height:76px;object-fit:cover;border-radius:12px" alt="" />
          <button class="back" style="position:absolute;top:-6px;right:-6px;width:26px;height:26px" onClick={() => setFiles(files.filter((_, j) => j !== i))}><Icon name="close" size={14} /></button></div>)}
        {room > 0 && <button class="btn ghost sm" onClick={() => pick.current?.click()}><Icon name="plus" size={16} />Picture</button>}
        <input ref={pick} type="file" accept="image/*" multiple hidden onChange={(e) => { const l = Array.from((e.target as HTMLInputElement).files ?? []).slice(0, room); setFiles([...files, ...l]); (e.target as HTMLInputElement).value = ""; }} />
      </div>
      <button class="btn block" disabled={busy || !text.trim()} onClick={save}>Save</button>
      {entry && <button class="btn danger block" onClick={remove}>Delete note</button>}
    </Sheet>
  );
}
