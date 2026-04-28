import { useState } from "react";
import { api } from "../api";
import MotionManager from "./MotionManager";
import UnmodManager from "./UnmodManager";

const MOTION_WEIGHTS = {
  "Open Primary Speakers List": 2,
  "Set Agenda": 1,
  "Moderated Caucus": 2,
  "Unmoderated Caucus": 2,
  "Custom Motion": 0,
};

const MOD_TIME_OPTIONS = [
  { label: "10 min : 1 min", total: 10, speaker: 1 },
  { label: "9 min : 1 min", total: 9, speaker: 1 },
  { label: "5 min : 1 min", total: 5, speaker: 1 },
  { label: "1 min : 1 min", total: 1, speaker: 1 },
  { label: "9 min : 45 sec", total: 9, speaker: 0.75 },
  { label: "20 min : 30 sec", total: 20, speaker: 0.5 },
];

const UNMOD_TIMES = [5, 10, 15, 30, 60];

function emptyMotion(idx) {
  return {
    id: idx,
    motion_type: "",
    proposer: "",
    topic: "",
    time_label: MOD_TIME_OPTIONS[0].label,
    unmod_time: 5,
  };
}

export default function FloorToMotions({ session, onLog, onClose }) {
  const [phase, setPhase] = useState("entry"); // entry | voting | manager
  const [motionRows, setMotionRows] = useState([0, 1, 2, 3, 4].map(emptyMotion));
  const [orderedMotions, setOrderedMotions] = useState([]);
  const [voteIdx, setVoteIdx] = useState(0);
  const [votes, setVotes] = useState({ for: "", against: "", abstain: "" });
  const [voteResults, setVoteResults] = useState([]);
  const [activeMotion, setActiveMotion] = useState(null);
  const [managerType, setManagerType] = useState(null);
  const [error, setError] = useState("");

  function updateRow(i, field, val) {
    setMotionRows((prev) =>
      prev.map((r, idx) => (idx === i ? { ...r, [field]: val } : r))
    );
  }

  async function handleSubmitMotions() {
    const valid = motionRows.filter((r) => r.motion_type && r.motion_type !== "");
    if (valid.length < 3) {
      setError("You must enter at least 3 motions.");
      return;
    }
    for (const r of valid) {
      if (r.motion_type === "Moderated Caucus" && !r.topic.trim()) {
        setError("Moderated Caucus motions must include a topic.");
        return;
      }
    }
    setError("");

    const motionsPayload = valid.map((r) => {
      let total_time, speaker_time;
      if (r.motion_type === "Unmoderated Caucus") {
        total_time = r.unmod_time;
        speaker_time = r.unmod_time;
      } else if (r.motion_type === "Custom Motion") {
        total_time = 0;
        speaker_time = 0;
      } else {
        const opt = MOD_TIME_OPTIONS.find((o) => o.label === r.time_label) || MOD_TIME_OPTIONS[0];
        total_time = opt.total;
        speaker_time = opt.speaker;
      }
      return {
        motion_type: r.motion_type,
        proposer: r.proposer || session.countries[0],
        topic: r.topic || "(No text)",
        total_time,
        speaker_time,
        votes_for: 0,
        votes_against: 0,
        votes_abstain: 0,
      };
    });

    const res = await api.submitFloorMotions(motionsPayload);
    setOrderedMotions(res.motions);
    setVoteIdx(0);
    setVoteResults([]);
    setVotes({ for: "", against: "", abstain: "" });
    setPhase("voting");
  }

  async function handleVote() {
    const motion = orderedMotions[voteIdx];
    const r = await api.voteOnMotion({
      ...motion,
      votes_for: parseInt(votes.for) || 0,
      votes_against: parseInt(votes.against) || 0,
      votes_abstain: parseInt(votes.abstain) || 0,
    });
    onLog(r.entry);
    setVoteResults((prev) => [...prev, { ...motion, result: r.result, passed: r.passed }]);

    if (r.passed) {
      setActiveMotion({
        ...motion,
        proposed_by: motion.proposer,
      });
      setManagerType(motion.motion_type === "Unmoderated Caucus" ? "unmod" : "mod");
      setPhase("manager");
      return;
    }

    const next = voteIdx + 1;
    if (next >= orderedMotions.length) {
      setPhase("none-passed");
    } else {
      setVoteIdx(next);
      setVotes({ for: "", against: "", abstain: "" });
    }
  }

  if (phase === "manager" && activeMotion) {
    if (managerType === "unmod") {
      return (
        <UnmodManager
          session={session}
          motion={activeMotion}
          onLog={onLog}
          onClose={onClose}
        />
      );
    }
    return (
      <MotionManager
        session={session}
        motion={activeMotion}
        onLog={onLog}
        onClose={onClose}
      />
    );
  }

  if (phase === "none-passed") {
    return (
      <div className="text-center fade-in" style={{ padding: "40px 0" }}>
        <div style={{ fontSize: "2.5rem", marginBottom: 16 }}>🗳️</div>
        <p style={{ color: "var(--un-silver)", marginBottom: 20 }}>No motions passed.</p>
        <div className="btn-group" style={{ justifyContent: "center" }}>
          <button className="btn btn-secondary" onClick={() => setPhase("entry")}>Try Again</button>
          <button className="btn btn-secondary" onClick={onClose}>Close</button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="card-title" style={{ fontSize: "1.3rem", marginBottom: 16 }}>
        🎙️ Floor to Motions
      </div>

      <div className="step-indicator">
        <div className={`step ${phase === "entry" ? "active" : "done"}`}>1. Enter Motions</div>
        <div className={`step ${phase === "voting" ? "active" : phase === "entry" ? "" : "done"}`}>2. Vote</div>
        <div className={`step ${phase === "manager" ? "active" : ""}`}>3. Implement</div>
      </div>

      {/* Entry Phase */}
      {phase === "entry" && (
        <div>
          <p className="text-muted mb-16">Enter 3–5 motions. They will be sorted by disruption score and voted on in order.</p>
          {motionRows.map((row, i) => (
            <div key={row.id} className="motion-row">
              <div className="motion-row-title">Motion {i + 1}</div>
              <div className="field-row">
                <div className="field">
                  <label>Motion Type</label>
                  <select
                    value={row.motion_type}
                    onChange={(e) => updateRow(i, "motion_type", e.target.value)}
                  >
                    <option value="">— Select —</option>
                    {Object.keys(MOTION_WEIGHTS).map((m) => (
                      <option key={m} value={m}>{m}</option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label>Proposed By</label>
                  <select
                    value={row.proposer}
                    onChange={(e) => updateRow(i, "proposer", e.target.value)}
                  >
                    <option value="">— Select —</option>
                    {session.countries.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>
              {row.motion_type && row.motion_type !== "Custom Motion" && (
                <div className="field-row">
                  <div className="field">
                    <label>Topic / Notes</label>
                    <input
                      type="text"
                      value={row.topic}
                      onChange={(e) => updateRow(i, "topic", e.target.value)}
                      placeholder={row.motion_type === "Moderated Caucus" ? "Required" : "Optional"}
                    />
                  </div>
                  <div className="field">
                    <label>Time</label>
                    {row.motion_type === "Unmoderated Caucus" ? (
                      <select
                        value={row.unmod_time}
                        onChange={(e) => updateRow(i, "unmod_time", parseInt(e.target.value))}
                      >
                        {UNMOD_TIMES.map((t) => (
                          <option key={t} value={t}>{t} min</option>
                        ))}
                      </select>
                    ) : (
                      <select
                        value={row.time_label}
                        onChange={(e) => updateRow(i, "time_label", e.target.value)}
                      >
                        {MOD_TIME_OPTIONS.map((o) => (
                          <option key={o.label} value={o.label}>{o.label}</option>
                        ))}
                      </select>
                    )}
                  </div>
                </div>
              )}
            </div>
          ))}

          {error && <div className="alert alert-error">{error}</div>}
          <div className="btn-group">
            <button className="btn btn-primary" onClick={handleSubmitMotions}>
              Submit Motions →
            </button>
            <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
          </div>
        </div>
      )}

      {/* Voting Phase */}
      {phase === "voting" && (
        <div className="fade-in">
          <p className="text-muted mb-16">
            Voting on motion {voteIdx + 1} of {orderedMotions.length} (sorted by disruption score):
          </p>

          {/* Already voted */}
          {voteResults.map((r, i) => (
            <div key={i} className="motion-row" style={{ opacity: 0.55 }}>
              <div className="flex-between">
                <span style={{ fontSize: "0.88rem" }}>
                  {r.motion_type} — {r.proposer}
                </span>
                <span className={`badge ${r.passed ? "badge-passed" : "badge-failed"}`}>
                  {r.result}
                </span>
              </div>
            </div>
          ))}

          {/* Current */}
          {(() => {
            const m = orderedMotions[voteIdx];
            return (
              <div className="motion-row" style={{ borderColor: "rgba(0,158,219,0.4)" }}>
                <div className="motion-row-title">Currently Voting</div>
                <p style={{ fontSize: "0.95rem", marginBottom: 10 }}>
                  <strong>{m.motion_type}</strong> — Proposed by {m.proposer}
                </p>
                {m.topic && (
                  <p className="text-muted mb-8">Topic: {m.topic}</p>
                )}
                <p className="text-muted mb-16" style={{ fontFamily: "var(--font-mono)", fontSize: "0.8rem" }}>
                  Total: {m.total_time} min | Speaker: {m.speaker_time} min
                </p>
                <div className="field-row-3">
                  <div className="field">
                    <label>Votes For</label>
                    <input type="number" min="0" value={votes.for} onChange={(e) => setVotes((v) => ({ ...v, for: e.target.value }))} />
                  </div>
                  <div className="field">
                    <label>Against</label>
                    <input type="number" min="0" value={votes.against} onChange={(e) => setVotes((v) => ({ ...v, against: e.target.value }))} />
                  </div>
                  <div className="field">
                    <label>Abstain</label>
                    <input type="number" min="0" value={votes.abstain} onChange={(e) => setVotes((v) => ({ ...v, abstain: e.target.value }))} />
                  </div>
                </div>
                <button className="btn btn-primary" onClick={handleVote}>
                  Submit Vote →
                </button>
              </div>
            );
          })()}
        </div>
      )}
    </div>
  );
}
