import { useState } from "react";
import { api } from "../api";

export default function RollCall({ session, onSubmit, onClose }) {
  const [statuses, setStatuses] = useState(() =>
    Object.fromEntries(session.countries.map((c) => [c, "Absent"]))
  );
  const [filter, setFilter] = useState("");
  const [loading, setLoading] = useState(false);

  function setStatus(country, status) {
    setStatuses((prev) => ({ ...prev, [country]: status }));
  }

  const filtered = session.countries.filter((c) =>
    c.toLowerCase().includes(filter.toLowerCase())
  );

  const counts = {
    Present: Object.values(statuses).filter((s) => s === "Present").length,
    "P&V": Object.values(statuses).filter((s) => s === "P&V").length,
    Absent: Object.values(statuses).filter((s) => s === "Absent").length,
  };

  async function handleSubmit() {
    setLoading(true);
    try {
      const r = await api.submitRollCall(statuses);
      onSubmit(r.entry);
    } catch (e) {
      alert(e.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <div className="card-title" style={{ fontSize: "1.3rem", marginBottom: 20 }}>
        📋 Roll Call
      </div>

      <div className="flex-between mb-8" style={{ flexWrap: "wrap", gap: 8 }}>
        <input
          type="text"
          placeholder="Filter countries…"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          style={{ width: "55%", marginBottom: 0 }}
        />
        <div style={{ display: "flex", gap: 12, fontSize: "0.82rem", fontFamily: "var(--font-mono)" }}>
          <span className="text-blue">P: {counts.Present}</span>
          <span className="text-gold">P&V: {counts["P&V"]}</span>
          <span className="text-muted">Absent: {counts.Absent}</span>
        </div>
      </div>

      <div style={{ maxHeight: 380, overflowY: "auto", marginBottom: 16 }}>
        {filtered.map((c) => (
          <div key={c} className="rc-row">
            <span style={{ fontSize: "0.85rem" }}>{c}</span>
            <div className="rc-row-btns">
              {["Present", "P&V", "Absent"].map((s) => (
                <button
                  key={s}
                  className={`rc-btn ${s.toLowerCase().replace("&", "").replace(" ", "")} ${
                    statuses[c] === s
                      ? `active-${s.toLowerCase().replace("&", "").replace(" ", "")}`
                      : ""
                  }`}
                  onClick={() => setStatus(c, s)}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="btn-group">
        <button className="btn btn-primary" onClick={handleSubmit} disabled={loading}>
          {loading ? "Submitting…" : "Submit Roll Call"}
        </button>
        <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
      </div>
    </div>
  );
}
