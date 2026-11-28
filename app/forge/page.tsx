
"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/utils/supabase/client";
import type { User } from "@supabase/supabase-js";

const backgroundMap: Record<string, string> = {
  Library: "/library-night.png",
  Rain: "/rainforest-study.png",
  Forest: "/meadow-study.png",
  Stars: "/starry-study.png",
};

const columns = [
  { key: "now", title: "NOW", label: "Do first", hint: "The one thing that needs your attention first." },
  { key: "next", title: "NEXT", label: "Plan", hint: "Important, but not immediate." },
  { key: "later", title: "LATER", label: "Keep for later", hint: "Worth keeping, not worth starting now." },
  { key: "letgo", title: "LET GO", label: "Release", hint: "Noise, distractions, and things to release." },
];

type Task = {
  id: string;
  user_id: string;
  column_key: string;
  text: string;
  done: boolean;
  created_at?: string;
  completed_at?: string;
};

type TaskMap = Record<string, Task[]>;

export default function ForgePage() {
  const [user, setUser] = useState<User | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [setting, setSetting] = useState("Library");
  const [message, setMessage] = useState("Checking login...");
  const [tasks, setTasks] = useState<TaskMap>({
    now: [],
    next: [],
    later: [],
    letgo: [],
  });
  const [selectedTask, setSelectedTask] = useState<{ task: Task; column: string } | null>(null);

  const [headerVisible, setHeaderVisible] = useState(false);
  const [cardsVisible, setCardsVisible] = useState([false, false, false, false]);
  const [modalVisible, setModalVisible] = useState(false);

  useEffect(() => {
    const timers = [
      window.setTimeout(() => setHeaderVisible(true), 100),
      window.setTimeout(() => setCardsVisible([true, false, false, false]), 450),
      window.setTimeout(() => setCardsVisible([true, true, false, false]), 600),
      window.setTimeout(() => setCardsVisible([true, true, true, false]), 750),
      window.setTimeout(() => setCardsVisible([true, true, true, true]), 900),
    ];

    return () => timers.forEach(window.clearTimeout);
  }, []);

  useEffect(() => {
    setSetting(localStorage.getItem("focusSetting") || "Library");

    let alive = true;

    async function checkAuth() {
      const {
        data: { user },
        error,
      } = await supabase.auth.getUser();

      if (!alive) return;

      if (error) {
        setUser(null);
        setAuthChecked(true);
        setMessage(error.message);
        return;
      }

      setUser(user);
      setAuthChecked(true);

      if (user) {
        setMessage("");
        loadTasks(user.id);
      } else {
        setMessage("Please log in before adding tasks.");
      }
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      const currentUser = session?.user ?? null;

      setUser(currentUser);
      setAuthChecked(true);

      if (currentUser) {
        setMessage("");
        loadTasks(currentUser.id);
      } else {
        setTasks({ now: [], next: [], later: [], letgo: [] });
        setMessage("Please log in before adding tasks.");
      }
    });

    checkAuth();

    return () => {
      alive = false;
      subscription.unsubscribe();
    };
  }, []);

  async function loadTasks(userId: string) {
    const { data, error } = await supabase
      .from("tasks")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: true });

    if (error) {
      setMessage(`Could not load tasks: ${error.message}`);
      return;
    }

    const grouped: TaskMap = { now: [], next: [], later: [], letgo: [] };

    const today = new Date();
    const todayString = `${today.getFullYear()}-${String(
      today.getMonth() + 1
    ).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;

    data?.forEach((task) => {
      if (!grouped[task.column_key]) return;

      if (!task.done) {
        grouped[task.column_key].push(task);
        return;
      }

      if (task.completed_at) {
        const completedDate = new Date(task.completed_at);
        const completedDateString = `${completedDate.getFullYear()}-${String(
          completedDate.getMonth() + 1
        ).padStart(2, "0")}-${String(completedDate.getDate()).padStart(2, "0")}`;

        if (completedDateString === todayString) {
          grouped[task.column_key].push(task);
        }
      }
    });

    setTasks(grouped);
  }

  async function logout() {
    await supabase.auth.signOut();
    setUser(null);
    setTasks({ now: [], next: [], later: [], letgo: [] });
    setMessage("Logged out.");
  }

  async function addTask(column: string, text: string) {
    if (!user) {
      window.location.href = "/login";
      return;
    }

    const cleanText = text.trim();
    if (!cleanText) return;

    const { data, error } = await supabase
      .from("tasks")
      .insert({
        user_id: user.id,
        column_key: column,
        text: cleanText,
        done: false,
      })
      .select()
      .single();

    if (error) {
      setMessage(`Could not add task: ${error.message}`);
      return;
    }

    setTasks((prev) => ({
      ...prev,
      [column]: [...prev[column], data],
    }));

    setMessage("");
  }

  async function completeTask() {
    if (!selectedTask) return;

    const { task, column } = selectedTask;
    const completedTime = new Date().toISOString();

    const { error } = await supabase
      .from("tasks")
      .update({
        done: true,
        completed_at: completedTime,
      })
      .eq("id", task.id);

    if (error) {
      setMessage(`Could not complete task: ${error.message}`);
      return;
    }

    setTasks((prev) => ({
      ...prev,
      [column]: prev[column].map((item) =>
        item.id === task.id
          ? {
              ...item,
              done: true,
              completed_at: completedTime,
            }
          : item
      ),
    }));

    closeModal();
  }

  async function deleteTask() {
    if (!selectedTask) return;

    const { task, column } = selectedTask;

    const { error } = await supabase.from("tasks").delete().eq("id", task.id);

    if (error) {
      setMessage(`Could not delete task: ${error.message}`);
      return;
    }

    setTasks((prev) => ({
      ...prev,
      [column]: prev[column].filter((item) => item.id !== task.id),
    }));

    closeModal();
  }

  function startFocus() {
    if (!selectedTask) return;

    localStorage.setItem("activeTask", selectedTask.task.text);
    window.location.href = "/focus";
  }

  function openModal(task: Task, column: string) {
    setSelectedTask({ task, column });
    setModalVisible(false);

    window.setTimeout(() => {
      setModalVisible(true);
    }, 20);
  }

  function closeModal() {
    setModalVisible(false);

    window.setTimeout(() => {
      setSelectedTask(null);
    }, 260);
  }

  const backgroundImage = backgroundMap[setting] || backgroundMap.Library;

  const totalTasks = Object.values(tasks).reduce((sum, list) => sum + list.length, 0);
  const completedTasks = Object.values(tasks).reduce(
    (sum, list) => sum + list.filter((task) => task.done).length,
    0
  );

  return (
    <main className="forge-page" style={{ position: "relative", minHeight: "100vh", overflowX: "hidden" }}>
      {/* BACKGROUND */}
      <div
        style={{
          position: "fixed",
          inset: 0,
          zIndex: 0,
          backgroundImage: `url('${backgroundImage}')`,
          backgroundSize: "cover",
          backgroundPosition: "center",
          filter: "blur(6px)",
          transform: "scale(1.04)",
        }}
      />

      {/* OVERLAY */}
      <div
        style={{
          position: "fixed",
          inset: 0,
          zIndex: 1,
          background:
            "linear-gradient(to bottom, rgba(0,0,0,0.58), rgba(0,0,0,0.48), rgba(0,0,0,0.62))",
        }}
      />

      {/* CONTENT */}
      <div style={pageContentStyle}>
        <header
          style={{
            ...headerStyle,
            opacity: headerVisible ? 1 : 0,
            transform: headerVisible ? "translateY(0)" : "translateY(14px)",
            transition:
              "opacity 750ms ease, transform 750ms cubic-bezier(0.22, 1, 0.36, 1)",
          }}
        >
          <div className="forge-heading">
            <p style={smallLabel}>FocusForge</p>
            <h1 style={mainTitle}>What matters now?</h1>

            <p className="forge-reflection">
              A little clarity goes a long way.
            </p>
          </div>

          <div style={headerActionsStyle}>
            <div style={{ textAlign: "right" }}>
              <p style={{ margin: 0, fontSize: "13px", color: "rgba(241,232,218,0.5)" }}>
                {!authChecked ? "Checking account" : user ? "Signed in as" : "Not signed in"}
              </p>

              <p style={{ margin: "4px 0 0", fontSize: "14px", color: "rgba(241,232,218,0.78)" }}>
                {!authChecked ? "Please wait..." : user?.email || "Login needed to save tasks"}
              </p>
            </div>

            <div style={actionRowStyle}>
              <a href="/calendar" style={featureButtonStyle}>Calendar</a>
              <a href="/check-in" style={secondaryFeatureButtonStyle}>Change Space</a>

              {user ? (
                <button type="button" onClick={logout} style={logoutButton}>Logout</button>
              ) : (
                <a href="/login" style={logoutButton}>Login</a>
              )}
            </div>
          </div>
        </header>

        <div
          className="forge-overview"
          style={{
            opacity: headerVisible ? 1 : 0,
            transition: "opacity 900ms ease 250ms",
          }}
        >
          <div className="forge-overview-left">
            <span className="forge-overview-dot" />
            <span>{totalTasks === 0 ? "A fresh page" : `${totalTasks} thoughts collected`}</span>
          </div>

          <div className="forge-overview-right">
            {completedTasks > 0 && <span>{completedTasks} completed</span>}
            <span className="forge-overview-line" />
            <span>Take it one at a time</span>
          </div>
        </div>

        {message && <div style={messageStyle}>{message}</div>}

        {/* QUADRANTS */}
        <section style={quadrantGrid}>
          {columns.map((column, index) => (
            <div
              key={column.key}
              style={{
                opacity: cardsVisible[index] ? 1 : 0,
                transform: cardsVisible[index] ? "translateY(0)" : "translateY(24px)",
                transition:
                  "opacity 800ms ease, transform 800ms cubic-bezier(0.22, 1, 0.36, 1)",
              }}
            >
              <Quadrant
                title={column.title}
                label={column.label}
                hint={column.hint}
                tasks={tasks[column.key]}
                columnKey={column.key}
                disabled={false}
                onAdd={(text) => addTask(column.key, text)}
                onSelect={(task) => openModal(task, column.key)}
              />
            </div>
          ))}
        </section>
      </div>

      {/* TASK MODAL */}
      {selectedTask && (
        <div
          style={{
            ...modalOverlay,
            opacity: modalVisible ? 1 : 0,
            transition: "opacity 300ms ease",
          }}
          onClick={closeModal}
        >
          <div
            className="forge-modal"
            onClick={(e) => e.stopPropagation()}
            style={{
              opacity: modalVisible ? 1 : 0,
              transform: modalVisible
                ? "translateY(0) scale(1)"
                : "translateY(18px) scale(0.985)",
              transition:
                "opacity 350ms ease, transform 450ms cubic-bezier(0.22, 1, 0.36, 1)",
            }}
          >
            <button type="button" onClick={closeModal} className="forge-modal-close">
              ×
            </button>

            <div className="forge-modal-topline">
              <span className="forge-modal-mark" />
              <p className="forge-modal-eyebrow">A MOMENT TO FOCUS</p>
            </div>

            <p className="forge-modal-subtitle">A thought worth your attention</p>

            <h2 className="forge-modal-title">{selectedTask.task.text}</h2>

            <p className="forge-modal-message">
              You don't need to do everything. Just begin here.
            </p>

            <div className="forge-modal-action-area">
              <button type="button" onClick={startFocus} className="forge-begin-button">
                <span className="forge-begin-inner">
                  <span className="forge-begin-label">Begin Focus Session</span>
                  <span className="forge-begin-arrow">↗</span>
                </span>
              </button>

              <p className="forge-begin-caption">
                Give this task your undivided attention.
              </p>
            </div>

            <div className="forge-modal-divider" />

            <div className="forge-modal-secondary-actions">
              <button
                type="button"
                onClick={completeTask}
                className="forge-modal-secondary"
              >
                <span className="forge-complete-icon">✓</span>
                Mark Complete
              </button>

              <button
                type="button"
                onClick={deleteTask}
                className="forge-modal-delete"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* LOCAL STYLES */}
      <style jsx global>{`
        .forge-page {
          color: rgba(241,232,218,0.92);
        }

        .forge-heading {
          position: relative;
        }

        .forge-reflection {
          margin: 18px 0 0;
          color: rgba(241,232,218,0.45);
          font-size: 14px;
          letter-spacing: 0.045em;
          font-style: italic;
        }

        .forge-overview {
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 14px;
          margin: 28px 0 20px;
          padding: 0 3px;
          color: rgba(241,232,218,0.48);
          font-size: 12px;
          letter-spacing: 0.08em;
        }

        .forge-overview-left,
        .forge-overview-right {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .forge-overview-dot {
          display: inline-block;
          width: 5px;
          height: 5px;
          border-radius: 50%;
          background: rgba(205,165,115,0.8);
          box-shadow: 0 0 9px rgba(205,165,115,0.25);
        }

        .forge-overview-line {
          width: 24px;
          height: 1px;
          background: rgba(241,232,218,0.22);
        }

        .forge-card {
          position: relative;
          border-radius: 28px;
          overflow: hidden;
          transition:
            transform 450ms cubic-bezier(0.22,1,0.36,1),
            border-color 450ms ease,
            background 450ms ease,
            box-shadow 450ms ease;
          will-change: transform;
        }

        .forge-card:hover {
          transform: translateY(-4px);
          border-color: rgba(218,183,143,0.36) !important;
          background: rgba(18,14,11,0.46) !important;
          box-shadow:
            0 15px 38px rgba(0,0,0,0.12),
            0 0 20px rgba(196,155,110,0.035);
        }

        .forge-card-now {
          border-color: rgba(201,158,112,0.30) !important;
        }

        .forge-card-now:hover {
          border-color: rgba(220,181,137,0.48) !important;
          box-shadow:
            0 15px 38px rgba(0,0,0,0.12),
            0 0 24px rgba(196,155,110,0.07);
        }

        .forge-card-arrow {
          display: inline-block;
          transition:
            transform 400ms cubic-bezier(0.22,1,0.36,1),
            color 400ms ease;
        }

        .forge-card:hover .forge-card-arrow {
          transform: translateX(4px);
          color: rgba(241,232,218,0.75) !important;
        }

        .forge-task {
          display: flex;
          align-items: center;
          gap: 12px;
          width: 100%;
          text-align: left;
          border: 1px solid rgba(241,232,218,0.13);
          border-radius: 16px;
          background: rgba(255,255,255,0.035);
          padding: 13px 15px;
          color: rgba(241,232,218,0.84);
          font-size: 15px;
          cursor: pointer;
          transition:
            border-color 300ms ease,
            background 300ms ease,
            transform 300ms ease,
            color 300ms ease;
        }

        .forge-task:hover {
          border-color: rgba(241,232,218,0.24);
          background: rgba(255,255,255,0.075);
          transform: translateX(2px);
        }

        .forge-task.done {
          color: rgba(241,232,218,0.40);
          background: rgba(255,255,255,0.022);
        }

        .forge-task.done:hover {
          background: rgba(255,255,255,0.045);
        }

        .forge-task-circle {
          flex-shrink: 0;
          display: flex;
          justify-content: center;
          align-items: center;
          width: 17px;
          height: 17px;
          border-radius: 50%;
          border: 1px solid rgba(241,232,218,0.42);
          color: rgba(241,232,218,0.70);
          font-size: 10px;
          transition:
            border-color 300ms ease,
            background 300ms ease,
            color 300ms ease;
        }

        .forge-task.done .forge-task-circle {
          border-color: rgba(190,158,120,0.42);
          background: rgba(190,158,120,0.16);
          color: rgba(241,232,218,0.65);
        }

        .forge-task-text {
          flex: 1;
          min-width: 0;
          line-height: 1.5;
          word-break: break-word;
          transition: opacity 300ms ease;
        }

        .forge-task.done .forge-task-text {
          text-decoration: line-through;
          opacity: 0.65;
        }

        .forge-add-form {
          position: relative;
        }

        .forge-add-input {
          transition:
            border-color 300ms ease,
            background 300ms ease,
            box-shadow 300ms ease;
        }

        .forge-add-input:hover {
          border-color: rgba(241,232,218,0.30) !important;
          background: rgba(255,255,255,0.06) !important;
        }

        .forge-add-input:focus {
          border-color: rgba(204,171,133,0.48) !important;
          background: rgba(255,255,255,0.065) !important;
          box-shadow: 0 0 0 3px rgba(204,171,133,0.045);
        }

        /* MODAL */

        .forge-modal {
          position: relative;
          width: min(500px, calc(100vw - 36px));
          max-height: calc(100dvh - 50px);
          overflow-y: auto;
          border-radius: 32px;
          border: 1px solid rgba(225,201,170,0.26);
          background:
            radial-gradient(
              ellipse at 15% 0%,
              rgba(154,112,72,0.10),
              transparent 55%
            ),
            linear-gradient(
              145deg,
              rgba(21,17,14,0.97),
              rgba(9,8,7,0.98)
            );
          box-shadow:
            0 35px 100px rgba(0,0,0,0.38),
            inset 0 1px 0 rgba(255,255,255,0.035);
          padding: 42px;
          box-sizing: border-box;
        }

        .forge-modal-close {
          position: absolute;
          top: 25px;
          right: 26px;
          width: 36px;
          height: 36px;
          border-radius: 50%;
          border: 1px solid transparent;
          background: transparent;
          color: rgba(241,232,218,0.55);
          font-size: 25px;
          font-weight: 200;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          transition:
            color 300ms ease,
            background 300ms ease,
            border-color 300ms ease,
            transform 300ms ease;
        }

        .forge-modal-close:hover {
          color: rgba(241,232,218,0.92);
          border-color: rgba(241,232,218,0.15);
          background: rgba(255,255,255,0.045);
          transform: rotate(90deg);
        }

        .forge-modal-topline {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-bottom: 30px;
        }

        .forge-modal-mark {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: rgba(201,160,116,0.82);
          box-shadow: 0 0 14px rgba(201,160,116,0.28);
        }

        .forge-modal-eyebrow {
          margin: 0;
          color: rgba(207,180,150,0.65);
          font-size: 11px;
          letter-spacing: 0.28em;
        }

        .forge-modal-subtitle {
          margin: 0 0 12px;
          color: rgba(241,232,218,0.48);
          font-size: 14px;
          letter-spacing: 0.02em;
        }

        .forge-modal-title {
          margin: 0;
          font-family: Cormorant Garamond, Georgia, serif;
          font-size: clamp(2.5rem, 8vw, 3.2rem);
          font-weight: 300;
          line-height: 1.05;
          color: rgba(241,232,218,0.94);
          overflow-wrap: anywhere;
        }

        .forge-modal-message {
          margin: 18px 0 0;
          font-size: 15px;
          line-height: 1.75;
          color: rgba(241,232,218,0.57);
        }

        .forge-modal-action-area {
          margin-top: 38px;
        }

        .forge-begin-button {
          position: relative;
          width: 100%;
          border-radius: 999px;
          border: 1px solid rgba(212,184,151,0.44);
          background:
            linear-gradient(
              135deg,
              rgba(190,150,109,0.18),
              rgba(139,108,80,0.12),
              rgba(255,255,255,0.035)
            );
          color: rgba(241,232,218,0.94);
          padding: 0;
          cursor: pointer;
          overflow: hidden;
          transition:
            transform 350ms cubic-bezier(0.22,1,0.36,1),
            border-color 350ms ease,
            box-shadow 350ms ease,
            background 350ms ease;
        }

        .forge-begin-button::before {
          content: "";
          position: absolute;
          inset: 0;
          transform: translateX(-110%);
          background: linear-gradient(
            110deg,
            transparent 25%,
            rgba(255,255,255,0.075) 50%,
            transparent 75%
          );
          transition: transform 750ms ease;
        }

        .forge-begin-button:hover::before {
          transform: translateX(110%);
        }

        .forge-begin-button:hover {
          transform: translateY(-2px);
          border-color: rgba(225,194,159,0.64);
          background:
            linear-gradient(
              135deg,
              rgba(190,150,109,0.23),
              rgba(139,108,80,0.17),
              rgba(255,255,255,0.045)
            );
          box-shadow:
            0 10px 30px rgba(0,0,0,0.18),
            0 0 22px rgba(190,150,109,0.075);
        }

        .forge-begin-button:active {
          transform: scale(0.985);
        }

        .forge-begin-inner {
          position: relative;
          z-index: 1;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 15px;
          padding: 18px 24px;
        }

        .forge-begin-label {
          font-size: 15px;
          letter-spacing: 0.025em;
        }

        .forge-begin-arrow {
          font-size: 18px;
          color: rgba(218,188,154,0.82);
          transition: transform 350ms ease;
        }

        .forge-begin-button:hover .forge-begin-arrow {
          transform: translate(3px,-2px);
        }

        .forge-begin-caption {
          margin: 14px 0 0;
          text-align: center;
          color: rgba(241,232,218,0.36);
          font-size: 12px;
          letter-spacing: 0.035em;
        }

        .forge-modal-divider {
          height: 1px;
          background: linear-gradient(
            to right,
            transparent,
            rgba(241,232,218,0.14),
            transparent
          );
          margin: 32px 0 20px;
        }

        .forge-modal-secondary-actions {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
        }

        .forge-modal-secondary,
        .forge-modal-delete {
          border: none;
          background: transparent;
          cursor: pointer;
          font-size: 14px;
          transition:
            color 300ms ease,
            background 300ms ease;
        }

        .forge-modal-secondary {
          display: flex;
          align-items: center;
          gap: 10px;
          color: rgba(241,232,218,0.56);
          padding: 10px 12px;
          border-radius: 12px;
        }

        .forge-modal-secondary:hover {
          color: rgba(241,232,218,0.90);
          background: rgba(255,255,255,0.045);
        }

        .forge-complete-icon {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 18px;
          height: 18px;
          border-radius: 50%;
          border: 1px solid rgba(241,232,218,0.30);
          font-size: 10px;
        }

        .forge-modal-delete {
          color: rgba(193,135,121,0.58);
          padding: 10px 12px;
          border-radius: 12px;
        }

        .forge-modal-delete:hover {
          color: rgba(220,155,140,0.90);
          background: rgba(180,100,80,0.055);
        }

        @media (max-width: 700px) {
          .forge-overview {
            margin-top: 22px;
          }

          .forge-overview-right {
            flex-wrap: wrap;
          }

          .forge-reflection {
            font-size: 13px;
          }

          .forge-card:hover {
            transform: none;
          }

          .forge-modal {
            padding: 30px 24px;
            border-radius: 28px;
          }

          .forge-modal-topline {
            margin-bottom: 24px;
          }

          .forge-modal-action-area {
            margin-top: 30px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .forge-card,
          .forge-task,
          .forge-card-arrow,
          .forge-modal,
          .forge-begin-button,
          .forge-modal-close {
            transition: none !important;
            animation: none !important;
          }
        }
      `}</style>
    </main>
  );
}

function Quadrant({
  title,
  label,
  hint,
  tasks,
  columnKey,
  disabled,
  onAdd,
  onSelect,
}: {
  title: string;
  label: string;
  hint: string;
  tasks: Task[];
  columnKey: string;
  disabled: boolean;
  onAdd: (text: string) => void;
  onSelect: (task: Task) => void;
}) {
  const [value, setValue] = useState("");

  return (
    <div
      className={`forge-card ${columnKey === "now" ? "forge-card-now" : ""}`}
      style={quadrantCard}
    >
      <div style={{ display: "flex", justifyContent: "space-between", gap: "14px", marginBottom: "14px" }}>
        <div>
          <p style={columnTitle}>{title}</p>
          <h2 style={columnLabel}>{label}</h2>
        </div>

        <span className="forge-card-arrow" style={{ color: "rgba(241,232,218,0.38)", fontSize: "22px" }}>→</span>
      </div>

      <p style={hintStyle}>{hint}</p>

      <div style={{ display: "grid", gap: "12px" }}>
        {tasks.map((task) => (
          <button
            key={task.id}
            type="button"
            onClick={() => onSelect(task)}
            className={`forge-task ${task.done ? "done" : ""}`}
          >
            <span className="forge-task-circle">
              {task.done ? "✓" : ""}
            </span>
            <span className="forge-task-text">{task.text}</span>
          </button>
        ))}

        <form
          className="forge-add-form"
          onSubmit={(e) => {
            e.preventDefault();
            onAdd(value);
            setValue("");
          }}
        >
          <input
            className="forge-add-input"
            value={value}
            disabled={disabled}
            onChange={(e) => setValue(e.target.value)}
            placeholder="+ Add Thought"
            style={inputStyle(disabled)}
          />
        </form>
      </div>
    </div>
  );
}

const pageContentStyle = {
  position: "relative" as const,
  zIndex: 10,
  minHeight: "100vh",
  width: "100%",
  boxSizing: "border-box" as const,
  padding: "clamp(28px, 7vw, 44px) clamp(18px, 6vw, 56px)",
  color: "rgba(241,232,218,0.92)",
};

const headerStyle = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "flex-start",
  gap: "24px",
  marginBottom: "24px",
  flexWrap: "wrap" as const,
};

const headerActionsStyle = {
  display: "flex",
  flexDirection: "column" as const,
  alignItems: "flex-end",
  gap: "16px",
  maxWidth: "100%",
};

const actionRowStyle = {
  display: "flex",
  gap: "12px",
  flexWrap: "wrap" as const,
  justifyContent: "flex-end",
};

const smallLabel = {
  margin: 0,
  letterSpacing: "0.34em",
  textTransform: "uppercase" as const,
  color: "rgba(241,232,218,0.58)",
  fontSize: "13px",
};

const mainTitle = {
  margin: "10px 0 0",
  fontFamily: "Cormorant Garamond, Georgia, serif",
  fontSize: "clamp(3rem, 14vw, 4.6rem)",
  fontWeight: 300,
  lineHeight: 0.95,
};

const messageStyle = {
  marginBottom: "20px",
  border: "1px solid rgba(241,232,218,0.22)",
  borderRadius: "18px",
  background: "rgba(10,8,6,0.32)",
  padding: "13px 16px",
  color: "rgba(241,232,218,0.72)",
  fontSize: "14px",
};

const quadrantGrid = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
  gap: "22px",
  alignItems: "start" as const,
};

const quadrantCard = {
  minHeight: "330px",
  borderRadius: "28px",
  border: "1px solid rgba(241,232,218,0.24)",
  background: "rgba(10,8,6,0.32)",
  backdropFilter: "blur(14px)",
  padding: "26px",
  boxSizing: "border-box" as const,
};

const columnTitle = {
  margin: 0,
  letterSpacing: "0.26em",
  textTransform: "uppercase" as const,
  fontSize: "13px",
  color: "rgba(241,232,218,0.68)",
};

const columnLabel = {
  margin: "8px 0 0",
  fontFamily: "Cormorant Garamond, Georgia, serif",
  fontSize: "clamp(2rem, 9vw, 2.8rem)",
  fontWeight: 300,
};

const hintStyle = {
  margin: "0 0 22px",
  fontSize: "15px",
  lineHeight: 1.6,
  color: "rgba(241,232,218,0.58)",
};

function inputStyle(disabled: boolean) {
  return {
    width: "100%",
    boxSizing: "border-box" as const,
    marginTop: "4px",
    border: "1px solid rgba(241,232,218,0.18)",
    borderRadius: "999px",
    background: disabled ? "rgba(255,255,255,0.025)" : "rgba(255,255,255,0.04)",
    padding: "13px 18px",
    color: disabled ? "rgba(241,232,218,0.35)" : "rgba(241,232,218,0.9)",
    outline: "none",
    fontSize: "14px",
  };
}

const modalOverlay = {
  position: "fixed" as const,
  top: 0,
  left: 0,
  right: 0,
  bottom: 0,
  zIndex: 9999,
  width: "100vw",
  height: "100dvh",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  background: "rgba(0,0,0,0.68)",
  backdropFilter: "blur(12px)",
  padding: "18px",
  boxSizing: "border-box" as const,
  overflow: "hidden",
};

const featureButtonStyle = {
  border: "1px solid rgba(241,232,218,0.32)",
  borderRadius: "999px",
  background: "rgba(241,232,218,0.11)",
  color: "rgba(241,232,218,0.92)",
  padding: "12px 22px",
  textDecoration: "none",
  fontSize: "15px",
};

const secondaryFeatureButtonStyle = {
  ...featureButtonStyle,
  background: "rgba(255,255,255,0.06)",
  color: "rgba(241,232,218,0.82)",
};

const logoutButton = {
  ...secondaryFeatureButtonStyle,
  cursor: "pointer",
};

const primaryButtonStyle = {
  width: "100%",
  padding: "16px",
  borderRadius: "999px",
  border: "1px solid rgba(241,232,218,0.38)",
  background: "rgba(241,232,218,0.1)",
  color: "rgba(241,232,218,0.92)",
  fontSize: "16px",
  cursor: "pointer",
  marginBottom: "14px",
};

const secondaryButtonStyle = {
  width: "100%",
  padding: "14px",
  border: "none",
  background: "transparent",
  color: "rgba(241,232,218,0.72)",
  fontSize: "15px",
  cursor: "pointer",
};

const dangerButtonStyle = {
  ...secondaryButtonStyle,
  color: "rgba(241,160,150,0.72)",
};
