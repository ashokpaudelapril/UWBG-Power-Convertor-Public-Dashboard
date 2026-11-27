// -----------------------------------------------------------------------------
// CONFIG -- every constant this page's modules share, in one place.
//
// WHY A SEPARATE FILE: supabase-client.js, render.js, and charts.js each
// need a subset of these, and main.js needs all of them -- having one
// source avoids the labels/keys drifting out of sync between modules, and
// means re-pointing this page at a different Supabase project (or a
// different history window) is a one-file change.
// -----------------------------------------------------------------------------

// Reads directly from Supabase's REST (PostgREST) API using the public
// "publishable" key -- safe to embed here by design; the actual security
// boundary is the Row Level Security policy on these two tables (see
// LaptopDashboard/supabase_schema.sql), which grants SELECT to anon and
// nothing else. The write path (LaptopDashboard/supabase_push.py) uses a
// separate secret key that never appears in this page.
export const SUPABASE_URL = "https://rcpzmbtscqvrbcxpjhqh.supabase.co";
export const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_fTXGGhQWrOF3gjTMQ0Sw1A_XB9t0MxQ";

export const POLL_INTERVAL_MS = 5000;
export const HISTORY_LIMIT = 300;   // ~25 minutes at one sample/5s
export const STALE_AFTER_S = 30;    // Older than this -> shown as "board may be offline", not just an old reading

export const POWER_LABELS = {
  solar: "Solar", wind: "Wind", extBattery: "External battery",
  battery: "Battery / boost output",
  load1: "Data center", load2: "EV charging", load3: "LED lamp", load4: "Other load",
};

export const RELAY_LABELS = {
  SOLAR: "Solar", WIND: "Wind",
  LOAD_DC: "Data center load", LOAD_EV: "EV charging load",
  LOAD_LED: "LED lamp load", LOAD_OTHER: "Other load",
  EXT_BATT_SRC: "External battery (source)", EXT_BATT_WIND: "External battery (wind motor)",
};
