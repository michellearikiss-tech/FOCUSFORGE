
"use client";

import { useEffect, useMemo, useState } from "react";
import { useAudio } from "../context/AudioContext";
import { supabase } from "@/utils/supabase/client";

const backgroundMap: Record<string, string> = {
  Library: "/library-night.png",
  Rain: "/rainforest-study.png",
  Forest: "/meadow-study.png",
  Stars: "/starry-study.png",
};

const sceneMap: Record<string, "library" | "rain" | "forest" | "stars"> = {
  Library: "library",
  Rain: "rain",
  Forest: "forest",
  Stars: "stars",
};

const quietThoughts = [
  "Quiet progress is still progress.",
  "Stay where your feet are.",
  "One page at a time.",
  "Do not rush this hour.",
  "Your future self will thank you.",
  "Small focus becomes real change.",
  "Begin again, gently.",
  "You are building something quietly.",
  "Let this moment be enough.",
  "The work matters because you chose it.",
];

const dailyQuotes = [
  'You do not need to have it all figured out to take the next step.',
  'Progress is made by returning to the work, again and again.',
  'The effort you make today is never wasted.',
  'Trust the quiet work that nobody else can see.',
  'Start where you are. Use what you have. Do what you can.',
  'A little courage can carry you through a difficult page.',
  'You are allowed to learn at your own pace.',
  'Make this moment count, not perfect.',
  'Your attention is a gift. Give it to what matters.',
  'Keep going; the small steps are adding up.',
  'There is strength in choosing to begin.',
  'You can do hard things one step at a time.',
  'Be patient with the person you are becoming.',
  'Today is another chance to make meaningful progress.',
  'Let curiosity lead you through the difficult parts.',
  'Focus on the next page, not the whole mountain.',
  'You are closer than you think when you keep showing up.',
  'Choose steady effort over unnecessary pressure.',
  'Every focused minute is a vote for your future.',
  'Give yourself room to try, fail, and try again.',
  'The beginning does not need to be impressive.',
  'Keep your promise to spend this time on what matters.',
  'Growth often happens quietly, in ordinary moments.',
  'You can reset your attention whenever you need to.',
  'One thoughtful step is better than standing still.',
  "Let today's effort be enough for today.",
  'You are building skills, not chasing perfection.',
  'Stay curious. Stay kind to yourself. Keep moving.',
  'The work you do with care will shape you.',
  'Take a breath, and begin the next small thing.',
];

type Mode = "timer" | "stopwatch";
type Phase = "focus" | "break";
type Journey = {
  focusMinutes: number;
  sessions: number;
  completedTasks: number;
};

export default function FocusPage() {
  const {
    startSounds,
    noiseVolume,
    musicVolume,
    setNoiseVolume,
    setMusicVolume,
    stopSounds,
  } = useAudio();

  const [pageReady, setPageReady] = useState(false);
  const [transitioning, setTransitioning] = useState(false);
  const [soundPanelOpen, setSoundPanelOpen] = useState(false);
  const [userId, setUserId] = useState("");
  const [task, setTask] = useState("Deep Work Session");
  const [setting, setSetting] = useState("Library");
  const [mode, setMode] = useState<Mode>("timer");
  const [focusMinutes, setFocusMinutes] = useState(25);
  const [breakMinutes, setBreakMinutes] = useState(5);
  const [started, setStarted] = useState(false);
  const [running, setRunning] = useState(false);
  const [phase, setPhase] = useState<Phase>("focus");
  const [seconds, setSeconds] = useState(25 * 60);
  const [message, setMessage] = useState("");
  const [journey, setJourney] = useState<Journey>({
    focusMinutes: 0,
    sessions: 0,
    completedTasks: 0,
  });

  useEffect(() => {
    setPageReady(true);
  }, []);

  useEffect(() => {
    async function loadUserAndToday() {
      const { data } = await supabase.auth.getUser();
      const id = data.user?.id || "";
      setUserId(id);

      if (id) await loadTodayJourney(id);
    }

    setTask(localStorage.getItem("activeTask") || "Deep Work Session");
    setSetting(localStorage.getItem("focusSetting") || "Library");
    loadUserAndToday();
  }, []);

  useEffect(() => {
    if (!started || !running) return;

    const interval = window.setInterval(() => {
      setSeconds((prev) => {
        if (mode === "stopwatch") return prev + 1;

        if (prev <= 1) {
          if (phase === "focus") {
            setPhase("break");
            return breakMinutes * 60;
          }

          setRunning(false);
          stopSounds();
          return 0;
        }

        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, [started, running, mode, phase, breakMinutes]);

  async function loadTodayJourney(currentUserId: string) {
    const start = new Date();
    start.setHours(0, 0, 0, 0);

    const { data: sessions, error } = await supabase
      .from("study_sessions")
      .select("*")
      .eq("user_id", currentUserId)
      .gte("completed_at", start.toISOString());

    console.log("SESSIONS:", sessions, "ERROR:", error);

    const { data: completedTasks } = await supabase
      .from("tasks")
      .select("id")
      .eq("user_id", currentUserId)
      .eq("done", true)
      .gte("completed_at", start.toISOString());

    const focusTotal =
      sessions?.reduce(
        (sum, item) => sum + Number(item.duration_minutes || 0),
        0
      ) || 0;

    setJourney({
      focusMinutes: focusTotal,
      sessions: sessions?.length || 0,
      completedTasks: completedTasks?.length || 0,
    });
  }

  const backgroundImage = backgroundMap[setting] || backgroundMap.Library;
  const scene = sceneMap[setting] || "library";

  const totalSeconds = useMemo(
    () =>
      mode === "stopwatch"
        ? Math.max(seconds, 1)
        : phase === "focus"
        ? focusMinutes * 60
        : breakMinutes * 60,
    [mode, seconds, phase, focusMinutes, breakMinutes]
  );

  const progress = useMemo(
    () =>
      mode === "stopwatch"
        ? Math.min(seconds / Math.max(focusMinutes * 60, 1), 1)
        : 1 - seconds / Math.max(totalSeconds, 1),
    [mode, seconds, totalSeconds, focusMinutes]
  );

  const quietThought = useMemo(() => {
    const d = new Date();
    const seed =
      d.getFullYear() * 10000 +
      (d.getMonth() + 1) * 100 +
      d.getDate();

    return quietThoughts[seed % quietThoughts.length];
  }, []);

  const dailyQuote = useMemo(() => {
    const day = Math.floor((Date.now() - new Date(new Date().getFullYear(), 0, 1).getTime()) / 86400000);
    return dailyQuotes[day % dailyQuotes.length];
  }, []);

  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;

  const todayHours = Math.floor(journey.focusMinutes / 60);
  const todayMins = journey.focusMinutes % 60;

  const todayText =
    journey.focusMinutes <= 0
      ? "0 min"
      : todayHours > 0
      ? `${todayHours}h ${todayMins}m`
      : `${journey.focusMinutes} min`;

  async function chooseSpace(name: string) {
    setSetting(name);
    localStorage.setItem("focusSetting", name);
    await startSounds(sceneMap[name] || "library");
  }

  async function beginSession() {
    if (transitioning) return;

    setMessage("");
    setTransitioning(true);

    try {
      await startSounds(scene);
    } catch (error) {
      console.error("Audio start error:", error);
    }

    window.setTimeout(() => {
      setStarted(true);
      setRunning(true);
      setPhase("focus");
      setSeconds(mode === "timer" ? focusMinutes * 60 : 0);

      window.setTimeout(() => {
        setTransitioning(false);
      }, 750);
    }, 350);
  }

  function pauseOrResume() {
    if (running) {
      setRunning(false);
      stopSounds();
    } else {
      setRunning(true);
      startSounds(scene);
    }
  }

  function resetSession() {
    stopSounds();
    setStarted(false);
    setRunning(false);
    setPhase("focus");
    setSeconds(focusMinutes * 60);
    setMessage("");
    setTransitioning(false);
  }

  async function completeSession() {
    stopSounds();
    setRunning(false);

    const durationMinutes =
      mode === "timer"
        ? phase === "focus"
          ? Math.max(1, focusMinutes - Math.ceil(seconds / 60))
          : focusMinutes
        : Math.max(1, Math.floor(seconds / 60));

    if (!userId) {
      window.location.href = "/complete";
      return;
    }

    const { error } = await supabase.from("study_sessions").insert({
      user_id: userId,
      task_name: task,
      duration_minutes: durationMinutes,
      completed_at: new Date().toISOString(),
      scene: setting,
      space: setting,
    });

    if (error) {
      console.error(error);
      alert(JSON.stringify(error, null, 2));
      setMessage("Session finished, but it could not be saved.");
      return;
    }

    setJourney((prev) => ({
      ...prev,
      focusMinutes: prev.focusMinutes + durationMinutes,
      sessions: prev.sessions + 1,
    }));

    window.location.href = "/complete";
  }

  return (
    <main
      className={`focus-page scene-${scene} ${
        pageReady ? "page-ready" : ""
      }`}
    >
      <div
        className="background"
        style={{ backgroundImage: `url('${backgroundImage}')` }}
      />
      <div className="overlay" />

      <div
        className={`content ${
          started ? "session-mode session-enter" : "setup-mode"
        } ${transitioning ? "setup-exit" : ""}`}
      >
        {!started ? (
          <section className="setup-screen">
            <div className="setup-intro">
              <p className="brand">FocusForge</p>
              <h1>
                Stay with
                <br />
                the moment.
              </h1>
              <p className="intro">A quiet hour for what matters.</p>

              <nav>
                <a href="/forge">Forge</a>
                <a href="/calendar">Calendar</a>
              </nav>
            </div>

            <div className="setup-card">
              <p className="eyebrow">Focus Setup</p>

              <div className="task-block">
                <p className="tiny-title">Today&apos;s Task</p>
                <h2>{task}</h2>
              </div>

              <div className="mode-switch">
                <button
                  type="button"
                  onClick={() => {
                    setMode("timer");
                    setSeconds(focusMinutes * 60);
                  }}
                  className={mode === "timer" ? "active" : ""}
                >
                  ◷ &nbsp; Timer
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMode("stopwatch");
                    setSeconds(0);
                  }}
                  className={mode === "stopwatch" ? "active" : ""}
                >
                  ◴ &nbsp; Stopwatch
                </button>
              </div>

              {mode === "timer" ? (
                <div className="duration-area">
                  <div>
                    <p className="section-label">Focus Duration</p>
                    <div className="option-grid">
                      {[15, 25, 45, 60].map((min) => (
                        <button
                          key={min}
                          type="button"
                          onClick={() => {
                            setFocusMinutes(min);
                            setSeconds(min * 60);
                          }}
                          className={focusMinutes === min ? "active" : ""}
                        >
                          {min} min
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <p className="section-label">Break Duration</p>
                    <div className="option-grid break-grid">
                      {[5, 10, 15].map((min) => (
                        <button
                          key={min}
                          type="button"
                          onClick={() => setBreakMinutes(min)}
                          className={breakMinutes === min ? "active" : ""}
                        >
                          {min} min
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <p className="stopwatch-note">
                  Stopwatch counts upward until you choose to complete.
                </p>
              )}

              <button
                type="button"
                className={`begin-button ${
                  transitioning ? "transitioning" : ""
                }`}
                onClick={beginSession}
                disabled={transitioning}
              >
                Begin Session <span>→</span>
              </button>
            </div>

            <aside className="setup-side">
              <p className="eyebrow">Choose your space</p>

              <div className="space-grid">
                {[
                  ["Library", "Quiet shelves"],
                  ["Rain", "Soft rainfall"],
                  ["Forest", "Among the trees"],
                  ["Stars", "Night sky"],
                ].map(([name, sub]) => (
                  <button
                    key={name}
                    type="button"
                    className={`space-choice ${
                      setting === name ? "selected" : ""
                    }`}
                    onClick={() => chooseSpace(name)}
                  >
                    <span
                      className={`space-thumb space-${name.toLowerCase()}`}
                    />
                    <span className="space-name">{name}</span>
                    <span className="space-sub">{sub}</span>
                    <span className="space-check">
                      {setting === name ? "●" : "○"}
                    </span>
                  </button>
                ))}
              </div>

              <div className="setup-quote">
                <span className="eyebrow">A quiet thought</span>
                <p>{quietThought}</p>
              </div>
            </aside>
          </section>
        ) : (
          <section className="session-screen bottom-dock-layout">
            <div className="timer-card">
              <div className="session-heading">
                <h2>{task}</h2>
                <p className="phase-label">{phase === "focus" ? "FOCUS" : "BREAK"}</p>
              </div>

              <div className="timer-text">
                {String(minutes).padStart(2, "0")}:{String(remainingSeconds).padStart(2, "0")}
              </div>

              <div className="timer-controls">
                <button type="button" className="main-control" onClick={pauseOrResume}>
                  {running ? "Ⅱ" : "▶"} <span>{running ? "Pause" : "Resume"}</span>
                </button>
                <button type="button" className="dock-secondary reset-control" onClick={resetSession}>
                  ↺ <span>Reset</span>
                </button>
              </div>
              <p className="daily-quote">“{dailyQuote}”</p>
              {message && <p className="message">{message}</p>}
            </div>

            <div className={`sound-control ${soundPanelOpen ? "open" : ""}`}>
              <button type="button" className="sound-toggle" onClick={() => setSoundPanelOpen((v) => !v)}>
                <span className="sound-symbol">♫</span>
                <span>Sound</span>
                <span className="sound-chevron">{soundPanelOpen ? "−" : "+"}</span>
              </button>
              {soundPanelOpen && (
                <div className="sound-panel">
                  <p className="eyebrow">Sound Space</p>
                  <SoundSlider label="Nature" value={noiseVolume} onChange={setNoiseVolume} />
                  <SoundSlider label="Music" value={musicVolume} onChange={setMusicVolume} />
                </div>
              )}
            </div>

            <div className="session-dock">
              <div className="dock-journey">
                <span className="dock-kicker">TODAY</span>
                <span className="dock-total">{todayText}</span>
                <span className="dock-divider" />
                <span className="dock-summary">{journey.sessions} {journey.sessions === 1 ? "session" : "sessions"}</span>
                <span className="dock-divider" />
                <span className="dock-summary">{journey.completedTasks} {journey.completedTasks === 1 ? "task" : "tasks"}</span>
              </div>
              <div className="dock-actions">
                <button type="button" className="dock-complete" onClick={completeSession}>Complete Session →</button>
              </div>
            </div>
          </section>
        )}
      </div>

      <style jsx>{`
        .focus-page {
          --text: #eee1ce;
          --muted: rgba(238, 225, 206, 0.66);
          position: relative;
          opacity: 0;
          transition: opacity 0.35s;
          width: 100vw;
          height: 100svh;
          overflow: hidden;
          background: #100906;
          color: var(--text);
        }

        .page-ready {
          opacity: 1;
        }

        .background {
          position: fixed;
          inset: 0;
          z-index: 0;
          background-size: cover;
          background-position: center;
          transform: scale(1.015);
          transition: background-image 0.4s ease;
        }

        .overlay {
          position: fixed;
          inset: 0;
          z-index: 1;
          background:
            linear-gradient(
              90deg,
              rgba(13, 8, 5, 0.55),
              rgba(13, 8, 5, 0.2) 48%,
              rgba(13, 8, 5, 0.48)
            ),
            linear-gradient(
              to bottom,
              rgba(10, 5, 3, 0.08),
              rgba(10, 5, 3, 0.24)
            );
        }

        .content {
          position: relative;
          z-index: 3;
          height: 100svh;
        }

        .setup-mode {
          padding: 34px 4.5vw;
          transition:
            opacity 0.45s ease,
            transform 0.45s ease,
            filter 0.45s ease;
        }

        .setup-exit {
          opacity: 0;
          transform: translateY(10px) scale(0.985);
          filter: blur(3px);
          pointer-events: none;
        }

        .setup-screen {
          height: 100%;
          display: grid;
          grid-template-columns:
            minmax(250px, 0.78fr)
            minmax(430px, 1.12fr)
            minmax(300px, 0.82fr);
          align-items: center;
          gap: clamp(24px, 3.2vw, 58px);
          max-width: 1580px;
          margin: auto;
        }

        .setup-intro {
          align-self: center;
          transform: translateY(-8px);
          min-width: 0;
        }

        .brand,
        .eyebrow {
          margin: 0;
          letter-spacing: 0.24em;
          text-transform: uppercase;
          color: rgba(238, 225, 206, 0.62);
          font-size: 10px;
        }

        .brand {
          font-size: 11px;
        }

        .setup-intro h1 {
          font-family: Cormorant Garamond, Georgia, serif;
          font-weight: 300;
          font-size: clamp(3.2rem, 5.2vw, 6rem);
          line-height: 0.92;
          margin: 18px 0 24px;
          letter-spacing: -0.02em;
        }

        .intro {
          font-family: Cormorant Garamond, Georgia, serif;
          font-style: italic;
          font-size: 20px;
          color: rgba(238, 225, 206, 0.62);
          line-height: 1.45;
          max-width: 270px;
        }

        .setup-intro nav {
          display: flex;
          flex-wrap: wrap;
          gap: 12px;
          margin-top: 32px;
        }

        .setup-intro nav a {
          border: 1px solid rgba(238, 225, 206, 0.2);
          border-radius: 999px;
          background: rgba(18, 12, 8, 0.3);
          color: rgba(238, 225, 206, 0.82);
          padding: 11px 20px;
          text-decoration: none;
          font-size: 13px;
          letter-spacing: 0.02em;
          backdrop-filter: blur(8px);
          transition:
            background 0.3s,
            border-color 0.3s,
            transform 0.3s;
        }

        .setup-intro nav a:hover {
          background: rgba(238, 225, 206, 0.12);
          border-color: rgba(238, 225, 206, 0.4);
          transform: translateY(-2px);
        }

        .setup-card {
          width: 100%;
          box-sizing: border-box;
          transform: translateY(-24px);
          border: 1px solid rgba(238, 225, 206, 0.2);
          border-radius: 28px;
          background: rgba(20, 14, 10, 0.43);
          padding: clamp(24px, 3vw, 38px);
          box-shadow: 0 25px 70px rgba(0, 0, 0, 0.2);
          backdrop-filter: blur(14px);
        }

        .setup-card > .eyebrow {
          text-align: center;
          margin-bottom: 26px;
        }

        .task-block {
          text-align: center;
          margin-bottom: 20px;
        }

        .tiny-title {
          margin: 0;
          color: rgba(238, 225, 206, 0.62);
          font-size: 13px;
        }

        .setup-card h2,
        .timer-card h2 {
          font-family: Cormorant Garamond, Georgia, serif;
          font-weight: 300;
          font-size: clamp(2.3rem, 3.5vw, 3.3rem);
          line-height: 1;
          margin: 9px 0 22px;
          color: #eee1ce;
        }

        .mode-switch {
          display: grid;
          grid-template-columns: 1fr 1fr;
          border: 1px solid rgba(238, 225, 206, 0.22);
          border-radius: 999px;
          padding: 3px;
          gap: 3px;
          margin-bottom: 22px;
          background: rgba(255, 255, 255, 0.025);
        }

        .mode-switch button,
        .option-grid button {
          min-height: 40px;
          border-radius: 999px;
          border: 1px solid transparent;
          background: transparent;
          color: rgba(238, 225, 206, 0.68);
          cursor: pointer;
          font-size: 13px;
          transition: all 0.2s;
        }

        .mode-switch button.active,
        .option-grid button.active {
          background: rgba(238, 225, 206, 0.13);
          border-color: rgba(238, 225, 206, 0.24);
          color: #eee1ce;
          box-shadow: 0 3px 9px rgba(0, 0, 0, 0.12);
        }

        .duration-area {
          display: grid;
          gap: 18px;
        }

        .section-label {
          margin: 10px 0 8px;
          letter-spacing: 0.14em;
          text-transform: uppercase;
          color: rgba(238, 225, 206, 0.5);
          font-size: 10px;
        }

        .option-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 7px;
        }

        .option-grid button {
          border-color: rgba(238, 225, 206, 0.18);
          background: rgba(255, 255, 255, 0.035);
        }

        .break-grid {
          grid-template-columns: repeat(3, minmax(0, 1fr));
        }

        .stopwatch-note {
          padding: 12px;
          border-radius: 15px;
          background: rgba(238, 225, 206, 0.06);
          color: rgba(238, 225, 206, 0.68);
          font-size: 13px;
        }

        .begin-button {
          margin-top: 26px;
          width: 100%;
          min-height: 56px;
          border-radius: 999px;
          border: 1px solid rgba(238, 225, 206, 0.28);
          background: rgba(238, 225, 206, 0.11);
          color: #eee1ce;
          cursor: pointer;
          font-family: Cormorant Garamond, Georgia, serif;
          font-size: 21px;
          letter-spacing: 0.04em;
          transition:
            transform 0.3s ease,
            opacity 0.3s ease,
            background 0.3s ease;
        }

        .begin-button:hover {
          transform: translateY(-2px);
          filter: brightness(1.12);
        }

        .begin-button span {
          margin-left: 18px;
        }

        .begin-button.transitioning {
          opacity: 0.65;
          transform: scale(0.98);
          pointer-events: none;
        }

        .begin-button:disabled {
          cursor: default;
        }

        .setup-side {
          align-self: center;
          min-width: 0;
          transform: translateY(-16px);
        }

        .setup-side > .eyebrow {
          margin-bottom: 15px;
        }

        .space-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 10px;
        }

        .space-choice {
          position: relative;
          text-align: left;
          border: 1px solid rgba(238, 225, 206, 0.2);
          border-radius: 18px;
          background: rgba(18, 12, 8, 0.36);
          padding: 9px;
          color: var(--text);
          cursor: pointer;
          backdrop-filter: blur(9px);
          transition:
            transform 0.2s,
            border-color 0.2s,
            background 0.2s;
        }

        .space-choice:hover {
          transform: translateY(-2px);
        }

        .space-choice.selected {
          border-color: rgba(238, 225, 206, 0.55);
          background: rgba(238, 225, 206, 0.1);
        }

        .space-thumb {
          display: block;
          height: 80px;
          border-radius: 11px;
          margin-bottom: 10px;
          background-size: cover;
          background-position: center;
          box-shadow: inset 0 0 30px rgba(0, 0, 0, 0.18);
        }

        .space-library {
          background-image:
            linear-gradient(rgba(0, 0, 0, 0.08), rgba(0, 0, 0, 0.18)),
            url("/library-night.png");
        }

        .space-rain {
          background-image:
            linear-gradient(rgba(0, 0, 0, 0.1), rgba(0, 0, 0, 0.2)),
            url("/rainforest-study.png");
        }

        .space-forest {
          background-image:
            linear-gradient(rgba(0, 0, 0, 0.1), rgba(0, 0, 0, 0.2)),
            url("/meadow-study.png");
        }

        .space-stars {
          background-image:
            linear-gradient(rgba(0, 0, 0, 0.1), rgba(0, 0, 0, 0.2)),
            url("/starry-study.png");
        }

        .space-name {
          display: block;
          font-family: Cormorant Garamond, Georgia, serif;
          font-size: 20px;
        }

        .space-sub {
          display: block;
          color: rgba(238, 225, 206, 0.56);
          font-size: 11px;
          margin-top: 3px;
        }

        .space-check {
          position: absolute;
          right: 12px;
          bottom: 12px;
          color: rgba(238, 225, 206, 0.72);
          font-size: 11px;
        }

        .setup-quote {
          margin-top: 28px;
          border-top: 1px solid rgba(238, 225, 206, 0.15);
          padding-top: 20px;
        }

        .setup-quote p {
          font-family: Cormorant Garamond, Georgia, serif;
          font-size: clamp(1.5rem, 2vw, 2.2rem);
          font-weight: 300;
          line-height: 1.12;
          color: rgba(238, 225, 206, 0.82);
          margin: 12px 0 0;
        }

        /* SESSION — immersive timer with bottom dock */
        .session-mode {
          padding: 18px 24px;
        }

        .session-screen {
          position: relative;
          width: 100%;
          height: calc(100svh - 36px);
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .session-enter .session-screen {
          animation: sessionReveal 0.8s cubic-bezier(0.22, 0.61, 0.36, 1) both;
        }

        @keyframes sessionReveal {
          0% { opacity: 0; transform: translateY(18px) scale(0.985); filter: blur(6px); }
          60% { filter: blur(1px); }
          100% { opacity: 1; transform: translateY(0) scale(1); filter: blur(0); }
        }

        .timer-card {
          width: min(100%, 1100px);
          min-height: 0;
          border: none;
          background: transparent;
          box-shadow: none;
          backdrop-filter: none;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          text-align: center;
          padding: 20px 20px 150px;
          margin-top: 0;
        }
        .session-heading { margin-bottom: 12px; }
        .session-task-label { display:block; font-size:11px; letter-spacing:.2em; color:rgba(238,225,206,.48); margin-bottom:8px; }
        .timer-card h2 {
          font-family: Cormorant Garamond, Georgia, serif;
          font-weight: 300;
          font-size: clamp(2rem, 4vw, 3.5rem);
          line-height:1.05;
          margin: 0 0 10px;
          color: #eee1ce;
        }
        .phase-label { margin: 0; letter-spacing: .18em; font-size: 11px; color: rgba(238,225,206,.5); }
        .timer-text {
          font-family: Cormorant Garamond, Georgia, serif;
          font-weight: 300;
          font-variant-numeric: tabular-nums;
          font-size: clamp(7rem, 15vw, 13.5rem);
          line-height: .92;
          letter-spacing: -.035em;
          color: rgba(238,225,206,.86);
          text-shadow: 0 4px 30px rgba(0,0,0,.12);
          margin: 14px 0 26px;
          white-space:nowrap;
        }

        .timer-controls {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 18px;
  margin-top: 75px;
}

.daily-quote {
  margin-top: 38px;
  max-width: 760px;
  text-align: center;
  font-family: "Cormorant Garamond", serif;
  font-size: 23px;
  line-height: 1.6;
  color: rgba(237, 224, 205, 0.82);
}
}

        .main-control, .dock-secondary {
          border: 1px solid rgba(238,225,206,.25);
          background: rgba(238,225,206,.16);
          color: rgba(238,225,206,.95);
          backdrop-filter: blur(14px);
          cursor: pointer;
          transition: background .25s, transform .25s, border-color .25s;
        }
        .main-control:hover, .dock-secondary:hover, .dock-complete:hover {
          background: rgba(238,225,206,.24);
          border-color: rgba(238,225,206,.38);
          transform: translateY(-2px);
        }
        .main-control {
          min-width: 72px;
          min-height: 72px;
          border-radius: 999px;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 3px;
          font-size: 22px;
        }
        .main-control span { font-size: 12px; }
        .dock-secondary {
          min-width: 72px;
          min-height: 72px;
          border-radius: 999px;
          display: flex;
          flex-direction: column;
          justify-content: center;
          align-items: center;
          font-size: 22px;
        }
        .dock-secondary span { font-size: 12px; }
        .session-hint {
          margin: 24px 0 0;
          color: rgba(238,225,206,.58);
          font-size: 14px;
        }

        .sound-control {
          position: absolute;
          right: 30px;
          top: 26px;
          z-index: 5;
        }
        .sound-toggle {
          display:flex;
          align-items:center;
          gap:10px;
          padding:11px 16px;
          border-radius:999px;
          border:1px solid rgba(238,225,206,.22);
          background:rgba(20,14,10,.26);
          backdrop-filter:blur(16px);
          color:rgba(238,225,206,.78);
          font-size:13px;
          cursor:pointer;
          transition:background .25s,border-color .25s;
        }
        .sound-toggle:hover {
          background:rgba(238,225,206,.12);
          border-color:rgba(238,225,206,.34);
        }
        .sound-symbol { font-size:17px; opacity:.85; }
        .sound-chevron { opacity:.55; font-size:15px; }
        .sound-panel {
          margin-top:10px;
          width:260px;
          padding:16px 18px;
          border:1px solid rgba(238,225,206,.18);
          border-radius:20px;
          background:rgba(15,10,7,.45);
          backdrop-filter:blur(20px);
          box-shadow:0 12px 40px rgba(0,0,0,.15);
          animation:soundReveal .2s ease both;
        }
        .sound-panel .eyebrow { margin-bottom:12px; }
        .sound-panel :global(.slider) + :global(.slider) { margin-top:13px; }
        @keyframes soundReveal {
          from { opacity:0; transform:translateY(-5px); }
          to { opacity:1; transform:translateY(0); }
        }

        .session-dock {
          position: absolute;
          bottom: 22px;
          left: 50%;
          transform: translateX(-50%);
          width: min(980px, calc(100% - 48px));
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 24px;
          padding: 16px 22px;
          border: 1px solid rgba(238,225,206,.18);
          border-radius: 20px;
          background: rgba(18,12,8,.26);
          backdrop-filter: blur(16px);
        }
        .dock-journey { display:flex; align-items:center; gap:14px; flex-wrap:wrap; }
        .dock-kicker { font-size:10px; letter-spacing:.18em; color:rgba(238,225,206,.48); }
        .dock-total { font-family: Cormorant Garamond, Georgia, serif; font-size:1.65rem; line-height:1; }
        .dock-divider { width:1px; height:22px; background:rgba(238,225,206,.2); }
        .dock-summary { font-size:14px; color:rgba(238,225,206,.7); }
        .dock-actions { display:flex; align-items:center; }
        .dock-complete {
          min-height: 50px;
          padding: 0 24px;
          border-radius: 999px;
          border: 1px solid rgba(238,225,206,.25);
          background: rgba(238,225,206,.14);
          color: rgba(238,225,206,.9);
          cursor: pointer;
          transition: .25s;
        }
        .message { margin: 10px 0 0; color: rgba(238,225,206,.66); font-size: 13px; }

        /* Refined session hierarchy */
        .session-screen { height: calc(100svh - 36px); }
        .timer-card { padding: 24px 24px 120px; transform: translateY(-12px); }
        .session-heading { margin-bottom: 4px; }
        .session-task-label { font-size: 13px; letter-spacing: .22em; margin-bottom: 12px; }
        .timer-card h2 { font-size: clamp(2.6rem, 5vw, 4.2rem); margin-bottom: 12px; }
        .phase-label { font-size: 13px; letter-spacing: .22em; }
        .timer-text { font-size: clamp(8rem, 16vw, 14rem); margin: 16px 0 6px; }
        .timer-controls { gap: 22px; margin-top: 34px; }
        .main-control, .dock-secondary { min-width: 84px; min-height: 84px; font-size: 25px; }
        .daily-quote { max-width: 620px; margin: 30px auto 0; font-family: Cormorant Garamond, Georgia, serif; font-size: clamp(1.2rem, 1.7vw, 1.65rem); line-height: 1.45; color: rgba(238,225,206,.78); text-align: center; letter-spacing: .015em; }
        .main-control span, .dock-secondary span { font-size: 14px; }
        .sound-control { top: 22px; right: 28px; }
        .sound-toggle { padding: 13px 19px; font-size: 15px; gap: 12px; }
        .sound-panel { width: 300px; padding: 20px; }
        .sound-panel .eyebrow { font-size: 11px; margin-bottom: 16px; }
        .session-dock { bottom: 24px; width: min(1080px, calc(100% - 60px)); padding: 12px 8px; border: none; border-radius: 0; background: transparent; backdrop-filter: none; box-shadow: none; }
        .dock-journey { gap: 16px; }
        .dock-kicker { font-size: 12px; }
        .dock-total { font-size: 1.8rem; }
        .dock-summary { font-size: 16px; }
        .dock-divider { height: 25px; }
        .dock-complete { min-height: 56px; padding: 0 30px; font-size: 16px; }

        /* RESPONSIVE */

        @media (max-width: 1100px) {
          .setup-mode {
            padding: 24px;
          }

          .setup-screen {
            grid-template-columns:
              minmax(210px, 0.72fr)
              minmax(370px, 1.1fr)
              minmax(260px, 0.78fr);
            gap: 22px;
          }

          .setup-intro h1 {
            font-size: clamp(2.8rem, 5vw, 4.8rem);
          }

          .space-thumb {
            height: 64px;
          }
        }

        @media (max-width: 850px) {
          .setup-mode {
            overflow-y: auto;
            height: 100svh;
            padding: 18px;
          }

          .setup-card,
          .setup-side {
            transform: none;
          }

          .setup-screen {
            height: auto;
            min-height: 100%;
            grid-template-columns: 1fr 1fr;
            gap: 20px;
          }

          .setup-intro {
            grid-column: 1 / -1;
            display: flex;
            align-items: center;
            gap: 18px;
            flex-wrap: wrap;
          }

          .setup-intro h1 {
            font-size: 3rem;
            margin: 5px 0;
          }

          .intro {
            display: none;
          }

          .setup-intro nav {
            margin: 0;
          }

          .setup-card {
            padding: 28px 30px;
          }

          .session-mode { padding: 12px; }
          .sound-control { right: 18px; top: 18px; }
          .timer-card { margin-top: 0; padding: 18px 16px 135px; transform: translateY(-8px); }
          .timer-text { font-size: clamp(7rem, 18vw, 12rem); }
          .session-dock { width: calc(100% - 28px); bottom: 12px; }
        }

        @media (max-width: 600px) {
          .focus-page {
            height: 100svh;
            overflow: hidden;
          }

          .setup-mode,
          .session-mode {
            padding: 12px;
          }

          .setup-intro,
          .setup-card,
          .setup-side {
            transform: none;
          }

          .setup-screen {
            display: flex;
            flex-direction: column;
            overflow-y: auto;
            align-items: stretch;
            gap: 18px;
          }

          .setup-intro {
            align-items: flex-start;
            justify-content: space-between;
          }

          .setup-intro h1 {
            font-size: 2.8rem;
          }

          .setup-intro nav {
            width: 100%;
            gap: 10px;
          }

          .setup-intro nav a {
            padding: 8px 13px;
            font-size: 11px;
          }

          .setup-card {
            padding: 20px;
            border-radius: 24px;
            width: 100%;
          }

          .setup-card h2 {
            font-size: 2.5rem;
          }

          .option-grid {
            gap: 5px;
          }

          .option-grid button {
            font-size: 11px;
            min-height: 35px;
          }

          .setup-side {
            padding: 2px 0 12px;
          }

          .space-grid {
            gap: 8px;
          }

          .space-thumb {
            height: 72px;
          }

          .setup-quote {
            margin-top: 18px;
            padding-top: 15px;
          }

          .setup-quote p {
            font-size: 1.7rem;
          }

          .session-screen { height: calc(100svh - 24px); }
          .sound-control { right: 10px; top: 10px; }
          .sound-panel { width: min(250px, calc(100vw - 40px)); }
          .timer-card { margin-top: 0; padding: 8px 8px 135px; }
          .timer-text { font-size: clamp(5.5rem, 22vw, 9rem); margin: 8px 0 20px; }
          .session-dock { bottom: 10px; width: calc(100% - 20px); padding: 12px 14px; flex-wrap:wrap; gap:12px; }
          .dock-journey { width:100%; justify-content:center; gap:10px; }
          .dock-total { font-size:1.35rem; }
          .dock-summary { font-size:12px; }
          .dock-actions { width:100%; }
          .dock-complete { width:100%; min-height:44px; }
          .main-control, .dock-secondary { min-width:58px; min-height:58px; }
          .timer-controls { gap:12px; }
        }

        @media (max-height: 750px) and (min-width: 851px) {
          .session-tabs span { padding: 10px 18px; }
          .timer-text { font-size: clamp(7rem, 16vw, 13rem); }
          .timer-card { margin-top: -40px; }
          .session-dock { bottom: 10px; }
          .sound-control { top: 10px; right: 12px; }
          .setup-card {
            padding: 22px 30px;
          }

          .setup-card > .eyebrow {
            margin-bottom: 18px;
          }

          .setup-card h2 {
            font-size: 2.7rem;
          }

          .section-label {
            margin: 9px 0 5px;
          }

          .option-grid button {
            min-height: 34px;
          }

          .begin-button {
            min-height: 48px;
            margin-top: 16px;
          }

          .space-thumb {
            height: 55px;
          }
        }
      `}</style>
    </main>
  );
}

function SoundSlider({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className="slider">
      <span>{label}</span>
      <input
        type="range"
        min="0"
        max="1"
        step="0.01"
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
      <output>{Math.round(value * 100)}%</output>

      <style jsx>{`
        .slider {
          display: grid;
          grid-template-columns: 48px 1fr 38px;
          gap: 9px;
          align-items: center;
          color: rgba(241, 228, 209, 0.76);
          font-size: 12px;
        }

        .slider input {
          width: 100%;
          accent-color: #c8b8a2;
          cursor: pointer;
        }

        .slider output {
          text-align: right;
          font-variant-numeric: tabular-nums;
          color: rgba(241, 228, 209, 0.65);
        }

        @media (max-width: 600px) {
          .slider {
            grid-template-columns: 44px 1fr 34px;
            gap: 7px;
            font-size: 11px;
          }
        }
      `}</style>
    </label>
  );
}
