const BASE = import.meta.env.VITE_API_URL || "";

async function req(method, path, body) {
  const res = await fetch(`${BASE}/api${path}`, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || `HTTP ${res.status}`);
  }
  return res.json();
}

export const api = {
  // Setup
  getCountries: () => req("GET", "/setup/countries"),
  createConference: (data) => req("POST", "/setup/create", data),

  // Session
  getSession: () => req("GET", "/session/"),
  addLog: (entry) => req("POST", "/session/log", { entry }),

  // Motions
  openDebate: (data) => req("POST", "/motions/open-debate", data),
  closeDebate: (data) => req("POST", "/motions/close-debate", data),
  submitFloorMotions: (motions) => req("POST", "/motions/floor/submit", { motions }),
  voteOnMotion: (data) => req("POST", "/motions/floor/vote", data),
  logSpeaker: (data) => req("POST", "/motions/log-speaker", data),
  logMotionEnd: (data) => req("POST", "/motions/log-motion-end", data),

  // Roll Call
  submitRollCall: (statuses) => req("POST", "/rollcall/submit", { statuses }),
};
