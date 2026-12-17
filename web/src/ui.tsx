import { ComponentChildren } from "preact";
import { useEffect, useState } from "preact/hooks";
import { imageUrl } from "./api";

// ---- toast
let toastSet: ((t: { msg: string; bad: boolean } | null) => void) | null = null;
let toastTimer = 0;
export function toast(msg: string, bad = false) {
  toastSet?.({ msg, bad });
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toastSet?.(null), 2600);
}
export function Toaster() {
  const [t, set] = useState<{ msg: string; bad: boolean } | null>(null);
  useEffect(() => { toastSet = set; return () => { toastSet = null; }; }, []);
  return t ? <div class={"toast" + (t.bad ? " bad" : "")} role="status">{t.msg}</div> : null;
}
export const fail = (e: unknown) => toast(e instanceof Error ? e.message : "Something went wrong", true);

// ---- pieces
export function Sheet({ onClose, children }: { onClose: () => void; children: ComponentChildren }) {
  return (
    <div class="sheet-wrap" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div class="sheet" role="dialog"><div class="grab" />{children}</div>
    </div>
  );
}

export function Full({ title, onBack, right, children }: { title: string; onBack: () => void; right?: ComponentChildren; children: ComponentChildren }) {
  return (
    <div class="full">
      <div class="sky" />
      <div class="shell">
        <div class="topbar">
          <button class="back" onClick={onBack} aria-label="Back"><Icon name="back" /></button>
          <h2 class="grow" style="font-size:22px">{title}</h2>{right}
        </div>
        <div class="page" style="padding-top:6px">{children}</div>
      </div>
    </div>
  );
}

export function Segmented({ value, options, onChange }: { value: string; options: [string, string][]; onChange: (v: string) => void }) {
  return <div class="seg">{options.map(([k, l]) => <button class={k === value ? "on" : ""} onClick={() => onChange(k)}>{l}</button>)}</div>;
}

export function Avatar({ name, userId, version, size = 40 }: { name: string; userId?: string; version?: number; size?: number }) {
  const [src, setSrc] = useState("");
  useEffect(() => { setSrc(""); if (userId && version) imageUrl(`/avatar/${userId}?v=${version}`).then(setSrc).catch(() => {}); }, [userId, version]);
  return <div class="avatar" style={`width:${size}px;height:${size}px;font-size:${size * 0.4}px`}>{src ? <img src={src} alt="" /> : (name[0] ?? "?").toUpperCase()}</div>;
}

/** A picture that needs the bearer token. */
export function Img({ path, class: cls, style, onClick }: { path: string; class?: string; style?: string; onClick?: () => void }) {
  const [src, setSrc] = useState("");
  useEffect(() => { let off = false; imageUrl(path).then((u) => { if (!off) setSrc(u); }).catch(() => {}); return () => { off = true; }; }, [path]);
  return src ? <img class={cls} style={style} src={src} alt="" onClick={onClick} /> : <div class={cls} style={style + ";background:#22184f"} />;
}

export function Hearts({ n, max = 5 }: { n: number; max?: number }) {
  return <span class="heart">{"♥".repeat(n)}<span style="opacity:.25">{"♥".repeat(max - n)}</span></span>;
}

export function Spinner() { return <div class="spinner" />; }

export function Field({ label, children }: { label: string; children: ComponentChildren }) {
  return <label class="f field"><span>{label}</span>{children}</label>;
}

const P: Record<string, string> = {
  home: "M3 11.5 12 4l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z",
  echoes: "M12 21s-7-4.5-9-9.2C1.8 8.6 3.6 5 7 5c2 0 3.3 1.1 5 3 1.7-1.9 3-3 5-3 3.4 0 5.2 3.6 4 6.8C19 16.5 12 21 12 21z",
  cal: "M7 3v3M17 3v3M4 8h16M5 5h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z",
  play: "M6 8h12a3 3 0 0 1 3 3v3a3 3 0 0 1-5.4 1.8L14.5 14h-5l-1.1 1.8A3 3 0 0 1 3 14v-3a3 3 0 0 1 3-3zM8 10.5v2M7 11.5h2M16 11h.01M18 12.5h.01",
  me: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5",
  back: "M15 5l-7 7 7 7",
  plus: "M12 5v14M5 12h14",
  close: "M6 6l12 12M18 6 6 18",
  trash: "M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13",
  edit: "M4 20h4L19 9l-4-4L4 16z",
  check: "M5 12.5l4.5 4.5L19 7.5",
  star: "M12 3l2.7 5.8 6.3.7-4.7 4.3 1.3 6.2L12 17l-5.6 3 1.3-6.2L3 9.5l6.3-.7z",
  chev: "M9 5l7 7-7 7",
};
export function Icon({ name, size = 22 }: { name: string; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d={P[name] ?? ""} /></svg>;
}
