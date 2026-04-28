import { useState, useEffect } from "react";
import { api } from "../api";

export default function SetupScreen({ onComplete }) {
  const [allCountries, setAllCountries] = useState([]);
  const [committee, setCommittee] = useState("");
  const [topics, setTopics] = useState(["", "", ""]);
  const [selected, setSelected] = useState(new Set());
  const [filter, setFilter] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    api.getCountries().then((r) => setAllCountries(r.countries));
  }, []);

  const filtered = allCountries.filter((c) =>
    c.toLowerCase().includes(filter.toLowerCase())
  );

  function toggle(country) {
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(country) ? next.delete(country) : next.add(country);
      return next;
    });
  }

  function selectAll() {
    setSelected(new Set(filtered));
  }

  function clearAll() {
    setSelected(new Set());
  }

  async function handleCreate() {
    if (!committee.trim()) return setError("Committee name is required.");
    if (!topics[0].trim()) return setError("Topic 1 is required.");
    if (selected.size < 2) return setError("Select at least 2 countries.");
    setError("");
    setLoading(true);
    try {
      const data = await api.createConference({
        committee,
        topics: topics.filter((t) => t.trim()),
        countries: [...selected],
      });
      onComplete(data.data);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fade-in">
      <div className="page-header">
        <div className="un-emblem">🌐</div>
        <div>
          <h1>Model UN Assistant</h1>
          <p>Conference Setup</p>
        </div>
      </div>

      {/* Committee Info */}
      <div className="card">
        <div className="card-title">📋 Committee Information</div>

        <div className="field">
          <label>Committee Name</label>
          <input
            type="text"
            placeholder="e.g. Security Council"
            value={committee}
            onChange={(e) => setCommittee(e.target.value)}
          />
        </div>

        <div className="field">
          <label>Topic 1 *</label>
          <input
            type="text"
            placeholder="Primary topic"
            value={topics[0]}
            onChange={(e) =>
              setTopics((t) => [e.target.value, t[1], t[2]])
            }
          />
        </div>

        <div className="field-row">
          <div className="field">
            <label>Topic 2</label>
            <input
              type="text"
              placeholder="Optional"
              value={topics[1]}
              onChange={(e) =>
                setTopics((t) => [t[0], e.target.value, t[2]])
              }
            />
          </div>
          <div className="field">
            <label>Topic 3</label>
            <input
              type="text"
              placeholder="Optional"
              value={topics[2]}
              onChange={(e) =>
                setTopics((t) => [t[0], t[1], e.target.value])
              }
            />
          </div>
        </div>
      </div>

      {/* Country Selection */}
      <div className="card">
        <div className="card-title">🗺️ Select Member Countries</div>

        <div className="flex-between mb-8">
          <input
            type="text"
            placeholder="Filter countries…"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            style={{ width: "60%", marginBottom: 0 }}
          />
          <div style={{ display: "flex", gap: 8 }}>
            <button className="btn btn-secondary btn-sm" onClick={selectAll}>
              Select All
            </button>
            <button className="btn btn-secondary btn-sm" onClick={clearAll}>
              Clear
            </button>
          </div>
        </div>

        <div
          className="text-mono mb-8"
          style={{ fontSize: "0.8rem", color: "var(--un-silver)" }}
        >
          {selected.size} selected
        </div>

        <div className="country-grid">
          {filtered.map((c) => (
            <label
              key={c}
              className={`country-check ${selected.has(c) ? "checked" : ""}`}
            >
              <input
                type="checkbox"
                checked={selected.has(c)}
                onChange={() => toggle(c)}
              />
              {c}
            </label>
          ))}
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="text-center mt-16">
        <button
          className="btn btn-primary btn-lg"
          onClick={handleCreate}
          disabled={loading}
        >
          {loading ? "Creating…" : "Create Conference →"}
        </button>
      </div>
    </div>
  );
}
