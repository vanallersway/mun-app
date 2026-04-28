import { useState, useRef } from "react";
import { api } from "../api";
import RollCall from "./RollCall";
import FloorToMotions from "./FloorToMotions";

export default function MainScreen({ session, setSession }) {
  const [log, setLog] = useState(["Conference Log Initialized."]);
  const [debateOpen, setDebateOpen] = useState(false);
  const [motionPhase, setMotionPhase] = useState("select"); // select | open | close
  const [proposer, setProposer] = useState(session.countries[0] || "");
  const [votesFor, setVotesFor] = useState("");
  const [votesAgainst, setVotesAgainst] = useState("");
  const [votesAbstain, setVotesAbstain] = useState("");
  const [modal, setModal] = useState(null); // null | "rollcall" | "floor"
  const [msg, setMsg] = useState(null);
  const logRef = useRef(null);

  function pushLog(entry) {
    setLog((prev) => [...prev, entry]);
    setTimeout(() => {
      if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
    }, 50);
  }

  async function handleOpenDebate() {
    try {
      const r = await api.openDebate({
        proposer,
        votes_for: parseInt(votesFor) || 0,
        votes_against: parseInt(votesAgainst) || 0,
        votes_abstain: parseInt(votesAbstain) || 0,
      });
      pushLog(r.entry);
      if (r.passed) {
        setDebateOpen(true);
        setMsg({ type: "success", text: `Debate opened — ${r.result}` });
      } else {
        setMsg({ type: "error", text: `Motion failed — ${r.result}` });
      }
      setMotionPhase("select");
      resetVotes();
    } catch (e) {
      setMsg({ type: "error", text: e.message });
    }
  }

  async function handleCloseDebate() {
    try {
      const r = await api.closeDebate({ proposer });
      pushLog(r.entry);
      setDebateOpen(false);
      setMotionPhase("select");
      setMsg({ type: "info", text: "Motion to Close Debate proposed and logged." });
    } catch (e) {
      setMsg({ type: "error", text: e.message });
    }
  }

  function resetVotes() {
    setVotesFor("");
    setVotesAgainst("");
    setVotesAbstain("");
  }

  return (
    <div className="fade-in">
      <div className="page-header">
        <div className="un-emblem">🌐</div>
        <div>
          <h1>{session.committee}</h1>
          <p>
            Conference in Session &nbsp;
            <span className={`badge ${debateOpen ? "badge-open" : "badge-closed"}`}>
              {debateOpen ? "Debate Open" : "Debate Closed"}
            </span>
          </p>
        </div>
      </div>

      {/* Conference Log */}
      <div className="card">
        <div className="card-title">📜 Conference Log</div>
        <div className="log-panel" ref={logRef}>
          {log.map((entry, i) => (
            <div
              key={i}
              className={`log-entry ${entry.includes("PASSED") ? "highlight" : ""}`}
            >
              {entry}
            </div>
          ))}
        </div>
      </div>

      {/* Motion Controls */}
      <div className="card">
        <div className="card-title">⚖️ Motions</div>

        {motionPhase === "select" && (
          <div className="btn-group">
            {!debateOpen && (
              <button
                className="btn btn-primary"
                onClick={() => { setMotionPhase("open"); setMsg(null); }}
              >
                Motion to Open Debate
              </button>
            )}
            {debateOpen && (
              <button
                className="btn btn-secondary"
                onClick={() => { setMotionPhase("close"); setMsg(null); }}
              >
                Motion to Close Debate
              </button>
            )}
          </div>
        )}

        {motionPhase === "open" && (
          <div className="fade-in">
            <div className="field">
              <label>Proposed By</label>
              <select value={proposer} onChange={(e) => setProposer(e.target.value)}>
                {session.countries.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div className="field-row-3">
              <div className="field">
                <label>Votes For</label>
                <input type="number" min="0" value={votesFor} onChange={(e) => setVotesFor(e.target.value)} />
              </div>
              <div className="field">
                <label>Votes Against</label>
                <input type="number" min="0" value={votesAgainst} onChange={(e) => setVotesAgainst(e.target.value)} />
              </div>
              <div className="field">
                <label>Abstentions</label>
                <input type="number" min="0" value={votesAbstain} onChange={(e) => setVotesAbstain(e.target.value)} />
              </div>
            </div>
            <div className="btn-group">
              <button className="btn btn-primary" onClick={handleOpenDebate}>Submit Vote</button>
              <button className="btn btn-secondary" onClick={() => { setMotionPhase("select"); setMsg(null); }}>Cancel</button>
            </div>
          </div>
        )}

        {motionPhase === "close" && (
          <div className="fade-in">
            <div className="field">
              <label>Proposed By</label>
              <select value={proposer} onChange={(e) => setProposer(e.target.value)}>
                {session.countries.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div className="btn-group">
              <button className="btn btn-danger" onClick={handleCloseDebate}>Propose Close Debate</button>
              <button className="btn btn-secondary" onClick={() => { setMotionPhase("select"); setMsg(null); }}>Cancel</button>
            </div>
          </div>
        )}

        {msg && (
          <div className={`alert alert-${msg.type} mt-8 fade-in`}>{msg.text}</div>
        )}
      </div>

      {/* Action Buttons */}
      <div className="card">
        <div className="card-title">🔧 Actions</div>
        <div className="btn-group">
          <button
            className="btn btn-secondary"
            disabled={!debateOpen}
            onClick={() => setModal("rollcall")}
          >
            📋 Roll Call
          </button>
          <button
            className="btn btn-gold"
            disabled={!debateOpen}
            onClick={() => setModal("floor")}
          >
            🎙️ Floor to Motions
          </button>
        </div>
        {!debateOpen && (
          <p className="text-muted mt-8">Open debate to enable Roll Call and Floor to Motions.</p>
        )}
      </div>

      {/* Topics */}
      <div className="card">
        <div className="card-title">📌 Topics</div>
        {session.topics.map((t, i) => (
          <div key={i} className="text-muted" style={{ marginBottom: 6, fontSize: "0.9rem" }}>
            <span className="text-blue text-mono" style={{ marginRight: 8 }}>
              T{i + 1}
            </span>
            {t}
          </div>
        ))}
      </div>

      {/* Modals */}
      {modal === "rollcall" && (
        <Modal onClose={() => setModal(null)}>
          <RollCall
            session={session}
            onSubmit={(entry) => { pushLog(entry); setModal(null); }}
            onClose={() => setModal(null)}
          />
        </Modal>
      )}

      {modal === "floor" && (
        <Modal onClose={() => setModal(null)}>
          <FloorToMotions
            session={session}
            onLog={pushLog}
            onClose={() => setModal(null)}
          />
        </Modal>
      )}
    </div>
  );
}

function Modal({ children, onClose }) {
  return (
    <div
      style={{
        position: "fixed", inset: 0,
        background: "rgba(7,17,31,0.88)",
        zIndex: 100,
        overflowY: "auto",
        padding: "40px 16px",
      }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        style={{
          maxWidth: 820,
          margin: "0 auto",
          background: "var(--un-navy)",
          border: "1px solid rgba(0,158,219,0.2)",
          borderRadius: 10,
          padding: 28,
          position: "relative",
        }}
        className="fade-in"
      >
        <button
          onClick={onClose}
          style={{
            position: "absolute", top: 14, right: 14,
            background: "none", border: "none", color: "var(--un-silver)",
            cursor: "pointer", fontSize: "1.3rem", lineHeight: 1,
          }}
        >
          ✕
        </button>
        {children}
      </div>
    </div>
  );
}
