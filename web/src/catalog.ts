// The shared vocabulary. Keys must match the backend (and the Android app's data/Catalog.kt).
export type Opt = { key: string; label: string; tint?: string; emoji?: string };

export const MOODS: Opt[] = [
  { key: "happy", label: "Happy", tint: "#F59E0B" },
  { key: "loved", label: "Loved", tint: "#E11D48" },
  { key: "calm", label: "Calm", tint: "#0EA5E9" },
  { key: "excited", label: "Excited", tint: "#EC4899" },
  { key: "tired", label: "Tired", tint: "#6366F1" },
  { key: "sad", label: "Sad", tint: "#3B82F6" },
  { key: "anxious", label: "Anxious", tint: "#8B5CF6" },
  { key: "angry", label: "Angry", tint: "#DC2626" },
];

export const ACTIVITIES: Opt[] = [
  { key: "gaming", label: "Gaming", tint: "#6D4AE0" }, { key: "sleeping", label: "Napping", tint: "#5B4BB7" },
  { key: "eating", label: "Lunch & dinner", tint: "#E8894A" }, { key: "tv", label: "Watching TV", tint: "#B04A8F" },
  { key: "music", label: "Music", tint: "#A855C7" }, { key: "football", label: "Football", tint: "#3FA66A" },
  { key: "cycling", label: "Cycling", tint: "#3B9AD9" }, { key: "hiking", label: "Hiking", tint: "#4C9A7A" },
  { key: "camping", label: "Camping", tint: "#D9703C" }, { key: "roadtrip", label: "Road trip", tint: "#E0644F" },
  { key: "stargazing", label: "Stargazing", tint: "#5667D6" }, { key: "photography", label: "Photography", tint: "#7C6BC9" },
  { key: "hair", label: "Hair day", tint: "#E26A94" }, { key: "nails", label: "Nail time", tint: "#E0558A" },
  { key: "working", label: "Working", tint: "#6B7FB8" }, { key: "coding", label: "Coding", tint: "#7C5CD6" },
  { key: "studying", label: "Studying", tint: "#B07A4F" }, { key: "partying", label: "Partying", tint: "#D946A8" },
  { key: "shopping", label: "Shopping", tint: "#E4725A" }, { key: "scrolling", label: "Doomscrolling", tint: "#7A55C4" },
];
export const ACTIVITY_GROUPS: [string, string[]][] = [
  ["At home", ["gaming", "tv", "scrolling", "music", "eating", "sleeping", "hair", "nails"]],
  ["Work & study", ["working", "coding", "studying"]],
  ["Out & about", ["football", "cycling", "hiking", "camping", "roadtrip", "stargazing", "photography", "shopping", "partying"]],
];

export const SPECIAL: Opt[] = [
  { key: "birthday", label: "Birthday", emoji: "🎂" }, { key: "valentine", label: "Valentine's Day", emoji: "💘" },
  { key: "anniversary", label: "Anniversary", emoji: "💍" }, { key: "firstdate", label: "First date", emoji: "🌹" },
  { key: "firstkiss", label: "First kiss", emoji: "💋" }, { key: "proposal", label: "Proposal", emoji: "💎" },
  { key: "wedding", label: "Wedding", emoji: "👰" }, { key: "trip", label: "Trip together", emoji: "✈️" },
  { key: "custom", label: "Custom", emoji: "⭐" },
];

export const DATE_TYPES: Opt[] = [
  { key: "datenight", label: "Date night", emoji: "🍷" }, { key: "movie", label: "Movie night", emoji: "🎬" },
  { key: "gaming", label: "Gaming session", emoji: "🎮" }, { key: "dinner", label: "Dinner out", emoji: "🍽️" },
  { key: "coffee", label: "Coffee date", emoji: "☕" }, { key: "walk", label: "Walk & nature", emoji: "🌿" },
  { key: "trip", label: "Trip / getaway", emoji: "✈️" }, { key: "cooking", label: "Cooking together", emoji: "🍳" },
  { key: "concert", label: "Concert / show", emoji: "🎶" }, { key: "workout", label: "Workout", emoji: "🏃" },
  { key: "picnic", label: "Picnic", emoji: "🧺" }, { key: "boardgames", label: "Game night", emoji: "🎲" },
  { key: "cozy", label: "Cozy night in", emoji: "🛋️" }, { key: "shopping", label: "Shopping", emoji: "🛍️" },
  { key: "celebration", label: "Celebration", emoji: "🎉" }, { key: "other", label: "Something else", emoji: "✨" },
];

export const PLACE_CATS: Opt[] = [
  { key: "restaurant", label: "Cafe & Restaurant", emoji: "🍽️", tint: "#E8894A" }, { key: "takeout", label: "Take-out Cafe", emoji: "☕", tint: "#B07A4F" },
  { key: "entertainment", label: "Entertainment", emoji: "🎡", tint: "#A855C7" }, { key: "nature", label: "Parks & Nature", emoji: "🌳", tint: "#3FA66A" },
  { key: "culture", label: "Museums & Culture", emoji: "🏛️", tint: "#5667D6" }, { key: "shopping", label: "Shopping", emoji: "🛍️", tint: "#E26A94" },
  { key: "nightlife", label: "Bars & Nightlife", emoji: "🍸", tint: "#6D4AE0" }, { key: "stay", label: "Hotels & Stays", emoji: "🏨", tint: "#3B9AD9" },
  { key: "sights", label: "Trips & Sights", emoji: "🗺️", tint: "#0EA5E9" }, { key: "special", label: "Special places", emoji: "💞", tint: "#E11D48" },
  { key: "other", label: "Other", emoji: "📍", tint: "#8B8FA8" },
];

export const RATING_LABELS = ["", "Nice", "Good", "Great", "Wonderful", "Unforgettable"];
export const REACTIONS = ["❤️", "😍", "😂", "🥹", "🔥", "👏"];

export const find = (list: Opt[], key?: string | null) => list.find((o) => o.key === key);
export const moodLabel = (key?: string | null) => find(MOODS, key)?.label ?? "";
export const moodTint = (m: { activity?: string | null; mood?: string | null }) =>
  find(ACTIVITIES, m.activity)?.tint ?? find(MOODS, m.mood)?.tint ?? "#FF2D55";
/** The poster for a mood update: the activity art wins, else the mood face. */
export const moodArt = (m: { activity?: string | null; mood?: string | null }) =>
  `/app/art/${find(ACTIVITIES, m.activity) ? "act_" + m.activity : "mood_" + (find(MOODS, m.mood) ? m.mood : "happy")}.webp`;
export const moodHeadline = (m: { activity?: string | null; mood?: string | null }) => {
  const a = find(ACTIVITIES, m.activity)?.label, mo = find(MOODS, m.mood)?.label;
  return a && mo ? `${a} · ${mo}` : a ?? mo ?? "—";
};
