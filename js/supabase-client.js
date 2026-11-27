// -----------------------------------------------------------------------------
// SUPABASE CLIENT -- the only module that knows Supabase's REST URL shape.
//
// WHAT: Two functions, each returning plain parsed data (or throwing) --
//       no DOM, no Chart.js, nothing rendering-related lives here. main.js
//       calls these and hands the result to render.js/charts.js.
// -----------------------------------------------------------------------------
import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, HISTORY_LIMIT } from "./config.js?v=20261127-2";

function headers() {
  return {
    apikey: SUPABASE_PUBLISHABLE_KEY,
    Authorization: `Bearer ${SUPABASE_PUBLISHABLE_KEY}`,
  };
}

// Returns { data, updatedAt } for the one telemetry_latest row, or null if
// the table is empty (e.g. the laptop push script hasn't run yet).
export async function fetchLatest() {
  const resp = await fetch(
    `${SUPABASE_URL}/rest/v1/telemetry_latest?select=data,updated_at&id=eq.1`,
    { headers: headers() }
  );
  if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
  const rows = await resp.json();
  if (!rows.length) return null;
  return { data: rows[0].data, updatedAt: rows[0].updated_at };
}

// Returns an array of { data, createdAt }, oldest first -- ready for a
// left-to-right chart with no further reordering by the caller.
export async function fetchHistory() {
  const resp = await fetch(
    `${SUPABASE_URL}/rest/v1/telemetry_history?select=data,created_at&order=created_at.desc&limit=${HISTORY_LIMIT}`,
    { headers: headers() }
  );
  if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
  const rows = await resp.json();
  return rows.reverse().map(r => ({ data: r.data, createdAt: r.created_at }));
}
