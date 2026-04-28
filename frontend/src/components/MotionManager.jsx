import { useState, useEffect, useRef } from "react";
import { api } from "../api";


export default function MotionManager({ session, motion, onLog, onClose }) {
  const speakerTimeSec = Math.round((motion.speaker_time || 0) * 60);
  const totalTimeSec = Math.round((motion.total_time || 0) * 60);

  const [speakers, setSpeakers] = useState(() => {
    const list = [];
    if (motion.proposed_by) list.push(motion.proposed_by);
    return list;
  });
  const [addCountry, setAddCountry] = useState(session.countries[0] || "");
  const [currentIdx, setCurrentIdx] = useState(-1);
  const [speakerSec, setSpeakerSec] = useState(speakerTimeSec);
  const [totalSec, setTotalSec] = useState(totalTimeSec);
  const [running, setRunning] = useState(false);
  const [done, setDone] = useState([]);
  const [proposerLast, setProposerLast] = useState(false);
  const [showProposerDialog, setShowProposerDialog] = useState(true);
  const intervalRef = useRef(null);

  // Recommendation
  const maxPossible = speakerTimeSec > 0 ? Math.floor(totalSec / speakerTimeSec) : 0;
  const recommended = Math.ceil(maxPossible * 2 / 3);

  useEffect(() => {
    return () => clearInterval(intervalRef.current);
  }, []);

  useEffect(() => {
    if (running) {
      intervalRef.current = setInterval(() => {
        setSpeakerSec((s) => {
          if (s <= 1) {
            clearInterval(intervalRef.current);
            setRunning(false);
            handleNextSpeakerAuto();
            return 0;
          }
          return s - 1;
        });
        setTotalSec((t) => Math.max(0, t - 1));
      }, 1000);
    } else {
      clearInterval(intervalRef.current);
    }
    return () => clearInterval(intervalRef.current);
  }, [running]);

  async function handleNextSpeakerAuto() {
    if (currentIdx >= 0) {
      const prev = speakers[currentIdx];
      const spokeSec = speakerTimeSec - speakerSec;
      const entry = await api.logSpeaker({
        speaker: prev,
        spoke_sec: spokeSec,
        motion_type: motion.motion_type,
      });
      onLog(entry.entry);
      setDone((d) => [...d, currentIdx]);
    }
    const next = currentIdx + 1;
    setCurrentIdx(next);
    setSpeakerSec(speakerTimeSec);
    if (next < speakers.length) setRunning(true);
  }

  function handleStart() {
    if (currentIdx < 0) {
      setCurrentIdx(0);
      setSpeakerSec(speakerTimeSec);
    }
    setRunning(true);
  }

  function handlePause() {
    setRunning(false);
  }

  function handleRestart() {
    setRunning(false);
    setSpeakerSec(speakerTimeSec);
  }

  function handleNext() {
    setRunning(false);
    handleNextSpeakerAuto();
  }

  function addSpeaker() {
    if (!addCountry || speakers.includes(addCountry)) return;
    setSpeakers((s) => [...s, addCountry]);
  }

  // Drag reorder
  const dragIdx = useRef(null);
  function onDragStart(i) { dragIdx.current = i; }
  function onDragOver(e, i) {
    e.preventDefault();
    const from = dragIdx.current;
    if (from === i || from == null) return;
    setSpeakers((s) => {
      const arr = [...s];
      [arr[from], arr[i]] = [arr[i], arr[from]];
      dragIdx.current = i;
      return arr;
    });
  }

  async function handleEnd() {
    setRunning(false);
    const r = await api.logMotionEnd({ motion_type: motion.motion_type, topic: motion.topic });
    onLog(r.entry);
    onClose();
  }

  function fmtTime(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return m > 0 ? `${m}:${String(s).padStart(2, "0")}` : `${s}s`;
  }

  const timerClass =
    speakerSec <= 5 ? "danger" : speakerSec <= 15 ? "warning" : "";

  const currentSpeaker = currentIdx >= 0 && currentIdx < speakers.length
    ? speakers[currentIdx]
    : null;

  if (showProposerDialog && motion.proposed_by) {
    return (
      <div className="fade-in text-center" style={{ padding: "32px 0" }}>
        <div className="card-title" style={{ justifyContent: "center", fontSize: "1.2rem" }}>
          🎙️ {motion.motion_type}
        </div>
        <p style={{ margin: "16px 0", color: "var(--un-silver)" }}>
          Should <strong style={{ color: "var(--un-white)" }}>{motion.proposed_by}</strong> also speak last (in addition to first)?
        </p>
        <div className="btn-group" style={{ justifyContent: "center" }}>
          <button className="btn btn-primary" onClick={() => { setProposerLast(true); setSpeakers((s) => { const l = [...s]; l.push(motion.proposed_by); return l; }); setShowProposerDialog(false); }}>
            Yes — First &amp; Last
          </button>
          <button className="btn btn-secondary" onClick={() => { setShowProposerDialog(false); }}>
            No — First Only
          </button>
          <button className="btn btn-secondary" onClick={() => { setSpeakers([]); setShowProposerDialog(false); }}>
            No Special Position
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fade-in">
      <div className="card-title" style={{ fontSize: "1.2rem" }}>
        🎙️ {motion.motion_type}
        {motion.topic && <span className="text-muted" style={{ fontWeight: 400, fontSize: "0.85rem" }}> — {motion.topic}</span>}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
        {/* Left: Speaker management */}
        <div>
          <div className="card-title" style={{ fontSize: "0.95rem" }}>Speakers</div>
          <div className="field-row" style={{ marginBottom: 8 }}>
            <select value={addCountry} onChange={(e) => setAddCountry(e.target.value)}>
              {session.countries.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <button className="btn btn-secondary btn-sm" onClick={addSpeaker}>+ Add</button>
          </div>

          <div className="recommendation-box">
            Added: {speakers.length} | Recommended: {recommended} more
          </div>

          <div style={{ maxHeight: 240, overflowY: "auto" }}>
            {speakers.map((sp, i) => (
              <div
                key={i}
                className={`speaker-item ${i === currentIdx ? "current" : done.includes(i) ? "done" : ""}`}
                draggable
                onDragStart={() => onDragStart(i)}
                onDragOver={(e) => onDragOver(e, i)}
              >
                <span>
                  <span className="drag-handle">⠿</span>
                  {sp}
                </span>
                {i === currentIdx && <span style={{ fontSize: "0.75rem", color: "var(--un-blue)" }}>▶ CURRENT</span>}
              </div>
            ))}
            {speakers.length === 0 && (
              <p className="text-muted" style={{ fontSize: "0.85rem", padding: 8 }}>No speakers yet.</p>
            )}
          </div>
        </div>

        {/* Right: Timer */}
        <div>
          <div className="card-title" style={{ fontSize: "0.95rem" }}>
            {currentSpeaker ? `Speaking: ${currentSpeaker}` : "No active speaker"}
          </div>

          <div className={`timer-display ${timerClass}`}>{fmtTime(speakerSec)}</div>
          <p className="text-muted text-center" style={{ fontSize: "0.8rem", marginBottom: 8 }}>
            Speaker Time
          </p>

          <div style={{ textAlign: "center", fontFamily: "var(--font-mono)", fontSize: "0.9rem", color: "var(--un-silver)", marginBottom: 12 }}>
            Motion time remaining: {fmtTime(totalSec)}
          </div>

          <div className="btn-group" style={{ justifyContent: "center" }}>
            <button className="btn btn-success btn-sm" onClick={handleStart} disabled={running || speakers.length === 0}>▶ Start</button>
            <button className="btn btn-secondary btn-sm" onClick={handlePause} disabled={!running}>⏸ Pause</button>
            <button className="btn btn-secondary btn-sm" onClick={handleRestart}>↺ Restart</button>
            <button className="btn btn-secondary btn-sm" onClick={handleNext}>⏭ Next</button>
          </div>

          <div className="btn-group" style={{ justifyContent: "center", marginTop: 16 }}>
            <button className="btn btn-danger btn-sm" onClick={handleEnd}>End Motion</button>
          </div>
        </div>
      </div>
    </div>
  );
}
