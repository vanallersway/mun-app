import { useState } from "react";
import "./index.css";
import SetupScreen from "./components/SetupScreen";
import MainScreen from "./components/MainScreen";

export default function App() {
  const [session, setSession] = useState(null);
  const [screen, setScreen] = useState("setup"); // setup | main

  function handleSetupComplete(data) {
    setSession(data);
    setScreen("main");
  }

  return (
    <div className="app-shell">
      {screen === "setup" && (
        <SetupScreen onComplete={handleSetupComplete} />
      )}
      {screen === "main" && session && (
        <MainScreen
          session={session}
          setSession={setSession}
        />
      )}
    </div>
  );
}
