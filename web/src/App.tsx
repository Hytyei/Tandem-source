import { useEffect, useState } from "preact/hooks";
import { AuthScreen, PairScreen } from "./screens/Auth";
import { Home } from "./screens/Home";
import { Echoes } from "./screens/Echoes";
import { CalendarPage } from "./screens/Calendar";
import { ProfilePage } from "./screens/Profile";
import { PlayPage } from "./screens/Play";
import { Icon, Spinner, Toaster } from "./ui";
import { useStore } from "./store";

const TABS: [string, string, string][] = [["today", "Today", "home"], ["echoes", "Echoes", "echoes"], ["calendar", "Calendar", "cal"], ["play", "Play", "play"], ["profile", "Profile", "me"]];

export function App() {
  const { signedIn, sync, loading, error } = useStore();
  const [tab, setTab] = useState(() => location.hash.replace("#", "") || "today");
  useEffect(() => { location.hash = tab; }, [tab]);
  return (
    <>
      <div class="sky" />
      {!signedIn ? <AuthScreen /> : !sync ? (
        <div class="shell" style="justify-content:center">{loading ? <Spinner /> : <div class="page center"><p class="err">{error || "Couldn't load"}</p><button class="btn" onClick={() => location.reload()}>Try again</button></div>}</div>
      ) : !sync.couple.paired ? <div class="shell"><PairScreen /></div> : (
        <div class="shell">
          {tab === "play" ? <PlayPage /> : (
            <>
              {tab === "today" && <Home go={setTab} />}
              {tab === "echoes" && <Echoes />}
              {tab === "calendar" && <CalendarPage />}
              {tab === "profile" && <ProfilePage />}
            </>
          )}
          <nav class="tabs">
            {TABS.map(([k, l, i]) => <button class={"tab" + (tab === k ? " on" : "")} onClick={() => setTab(k)}><Icon name={i} />{l}</button>)}
          </nav>
        </div>
      )}
      <Toaster />
    </>
  );
}
