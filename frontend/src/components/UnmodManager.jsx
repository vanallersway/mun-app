import { useState, useEffect, useRef } from "react";
import { api } from "../api";

export default function UnmodManager({ session, motion, onLog, onClose }) {
  const totalSec = Math.round((motion.total_time || 5) * 60);
  const [remaining, setRemaining] = useState(totalSec);
  const [running, setRunning] = useState(false);
  const intervalRef = useRef(null);

  useEffect(() => {
    return () => clearInterval(intervalRef.current);
  }, []);

  useEffect(() => {
    if (running) {
      intervalRef.current = setInterval(() => {
        setRemaining((r) => {
          if (r <= 1) {
            clearInterval(intervalRef.current);
            setRunning(false);
            return 0;
          }
          return r - 1;
        });
      }, 1000);
    } else {
      clearInterval(intervalRef.current);
    }
    return () => clearInterval(intervalRef.current);
  }, [running]);

  function fmtTime(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${String(s).padStart(2, "0")}`;
  }

  async function handleEnd() {
    setRunning(false);
    const elapsed = totalSec - remaining;
    const r = await api.logMotionEnd({
      motion_type: "Unmoderated Caucus",
      topic: motion.topic || "",
    });
    onLog(r.entry);
    onClose();
  }

  const pct = totalSec > 0 ? (remaining / totalSec) * 100 : 0;
  const timerClass = remaining <= 30 ? "danger" : remaining <= 60 ? "warning" : "";

  return (
    <div className="fade-in text-center" style={{ padding: "20px 0" }}>
      <div className="card-title" style={{ justifyContent: "center", fontSize: "1.3rem" }}>
        🕐 Unmoderated Caucus
      </div>
      {motion.topic && (
        <p className="text-muted mb-16">{motion.topic}</p>
      )}

      <div className={`timer-display ${timerClass}`} style={{ fontSize: "4rem", margin: "20px auto", maxWidth: 280 }}>
        {fmtTime(remaining)}
      </div>

      {/* Progress bar */}
      <div style={{
        height: 6, background: "rgba(0,0,0,0.3)",
        borderRadius: 3, margin: "0 auto 24px", maxWidth: 300,
        overflow: "hidden",
      }}>
        <div style={{
          height: "100%",
          width: `${pct}%`,
          background: remaining <= 30 ? "var(--danger)" : remaining <= 60 ? "var(--warn)" : "var(--un-blue)",
          transition: "width 1s linear, background 0.5s",
        }} />
      </div>

      <div className="btn-group" style={{ justifyContent: "center" }}>
        <button
          className="btn btn-success"
          onClick={() => setRunning(true)}
          disabled={running || remaining === 0}
        >
          ▶ Start
        </button>
        <button className="btn btn-secondary" onClick={() => setRunning(false)} disabled={!running}>
          ⏸ Pause
        </button>
        <button
          className="btn btn-secondary"
          onClick={() => { setRunning(false); setRemaining(totalSec); }}
        >
          ↺ Restart
        </button>
        <button className="btn btn-danger" onClick={handleEnd}>
          End Caucus
        </button>
      </div>
    </div>
  );
}
