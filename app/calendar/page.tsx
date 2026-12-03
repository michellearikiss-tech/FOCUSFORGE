"use client";

import { useEffect, useState } from "react";

type CalendarEvent = {
  id: string;
  user_id: string;
  title: string;
  event_date: string;
  event_time: string | null;
  event_type: string | null;
  notes: string | null;
};

type StudySession = {
  id: string;
  user_id: string;
  task_name: string | null;
  duration_minutes: number;
  completed_at: string;
  scene?: string | null;
  space?: string | null;
};

type DailyReflection = {
  id: string;
  user_id: string;
  entry_date: string;
  mood: string | null;
  note: string | null;
};

const moods = [
  { label: "Calm", emoji: "🌙" },
  { label: "Tired", emoji: "☁️" },
  { label: "Anxious", emoji: "🌧️" },
  { label: "Motivated", emoji: "✨" },
  { label: "Proud", emoji: "🌿" },
  { label: "Overwhelmed", emoji: "🌊" },
];

const cream = "rgba(241,232,218,.96)";
const muted = "rgba(241,232,218,.74)";
const border = "rgba(241,232,218,.20)";

function localDate(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function getToday() {
  return localDate(new Date());
}

function monthDays(month: Date) {
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const last = new Date(month.getFullYear(), month.getMonth() + 1, 0);
  const days: (Date | null)[] = [];

  for (let i = 0; i < first.getDay(); i++) days.push(null);
  for (let day = 1; day <= last.getDate(); day++) {
    days.push(new Date(month.getFullYear(), month.getMonth(), day));
  }

  return days;
}

function pretty(date: string) {
  return new Date(`${date}T00:00:00`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function daysLeft(date: string) {
  const today = new Date(`${getToday()}T00:00:00`);
  const target = new Date(`${date}T00:00:00`);
  const count = Math.round((target.getTime() - today.getTime()) / 86400000);

  if (count === 0) return "Today";
  if (count === 1) return "1 day left";
  return `${count} days left`;
}

function getMood(label: string | null) {
  return moods.find((mood) => mood.label === label);
}

function getHeat(minutes: number) {
  if (minutes <= 0) return "rgba(255,255,255,.035)";
  if (minutes < 20) return "rgba(122,82,54,.30)";
  if (minutes < 45) return "rgba(145,95,58,.43)";
  if (minutes < 90) return "rgba(177,115,67,.56)";
  return "rgba(208,143,83,.70)";
}

const cardStyle: React.CSSProperties = {
  minWidth: 0,
  minHeight: 0,
  boxSizing: "border-box",
  border: `1px solid ${border}`,
  borderRadius: 23,
  padding: 19,
  color: cream,
  background: "rgba(12,10,9,.60)",
  backdropFilter: "blur(20px)",
  WebkitBackdropFilter: "blur(20px)",
  boxShadow: "0 12px 35px rgba(0,0,0,.12)",
};

const smallCaps: React.CSSProperties = {
  margin: "0 0 10px",
  color: muted,
  fontSize: 11,
  fontWeight: 600,
  letterSpacing: ".22em",
  textTransform: "uppercase",
};

const buttonStyle: React.CSSProperties = {
  border: `1px solid rgba(241,232,218,.30)`,
  borderRadius: 999,
  background: "rgba(241,232,218,.075)",
  color: cream,
  padding: "9px 14px",
  cursor: "pointer",
  fontFamily: "inherit",
  fontSize: 15,
  fontWeight: 500,
};

const inputStyle: React.CSSProperties = {
  width: "100%",
  boxSizing: "border-box",
  border: `1px solid ${border}`,
  borderRadius: 12,
  padding: "9px 11px",
  background: "rgba(255,255,255,.055)",
  color: cream,
  fontFamily: "inherit",
  fontSize: 14,
  outline: "none",
};

export default function CalendarPage() {
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [sessions, setSessions] = useState<StudySession[]>([]);
  const [reflections, setReflections] = useState<DailyReflection[]>([]);
  const [userId, setUserId] = useState("");

  const [selectedDate, setSelectedDate] = useState(getToday());
  const [currentMonth, setCurrentMonth] = useState(() => {
    const today = new Date();
    return new Date(today.getFullYear(), today.getMonth(), 1);
  });

  const [isMobile, setIsMobile] = useState(false);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState("");
  const [savingJournal, setSavingJournal] = useState(false);

  const [selectedMood, setSelectedMood] = useState("");
  const [journalNote, setJournalNote] = useState("");

  const [showAdd, setShowAdd] = useState(false);
  const [title, setTitle] = useState("");
  const [eventDate, setEventDate] = useState(getToday());
  const [eventTime, setEventTime] = useState("");
  const [eventType, setEventType] = useState("test");
  const [notes, setNotes] = useState("");

  const [background, setBackground] = useState("/library-study.png");

  useEffect(() => {
    const hour = new Date().getHours();
    setBackground(hour >= 18 || hour < 6 ? "/reading-night.png" : "/library-study.png");

    const resize = () => setIsMobile(window.innerWidth <= 760);
    resize();
    window.addEventListener("resize", resize);
    void loadData();

    return () => window.removeEventListener("resize", resize);
  }, []);

  useEffect(() => {
    const reflection = reflections.find((item) => item.entry_date === selectedDate);
    setSelectedMood(reflection?.mood || "");
    setJournalNote(reflection?.note || "");
  }, [selectedDate, reflections]);

  async function loadData() {
    setLoading(true);
    setPageError("");

    try {
      // Keep the same Supabase client path and table names used by the original page.
      const { supabase } = await import("@/utils/supabase/client");
      const { data: authData, error: authError } = await supabase.auth.getUser();

      if (authError) throw authError;
      if (!authData.user) {
        window.location.href = "/login";
        return;
      }

      const currentUserId = authData.user.id;
      setUserId(currentUserId);

      const [eventResult, sessionResult, reflectionResult] = await Promise.all([
        supabase
          .from("events")
          .select("*")
          .eq("user_id", currentUserId)
          .order("event_date"),
        supabase
          .from("study_sessions")
          .select("*")
          .eq("user_id", currentUserId)
          .order("completed_at", { ascending: false }),
        supabase
          .from("daily_reflections")
          .select("*")
          .eq("user_id", currentUserId),
      ]);

      if (eventResult.error) throw eventResult.error;
      if (sessionResult.error) throw sessionResult.error;
      if (reflectionResult.error) throw reflectionResult.error;

      setEvents((eventResult.data || []) as CalendarEvent[]);
      setSessions((sessionResult.data || []) as StudySession[]);
      setReflections((reflectionResult.data || []) as DailyReflection[]);
    } catch (error) {
      console.error("Failed to load calendar data:", error);
      setPageError(error instanceof Error ? error.message : "Unable to load calendar data.");
    } finally {
      setLoading(false);
    }
  }

  async function addEvent() {
    const { supabase } = await import("@/utils/supabase/client");
    if (!title.trim() || !userId) return;

    const { data, error } = await supabase
      .from("events")
      .insert({
        user_id: userId,
        title: title.trim(),
        event_date: eventDate,
        event_time: eventTime || null,
        event_type: eventType,
        notes: notes || null,
      })
      .select()
      .single();

    if (error) {
      console.error(error);
      alert("Failed to add event.");
      return;
    }

    setEvents((previous) => [...previous, data as CalendarEvent]);
    setTitle("");
    setEventTime("");
    setEventType("test");
    setNotes("");
    setShowAdd(false);
  }

  async function deleteEvent(id: string) {
    const { supabase } = await import("@/utils/supabase/client");
    const { error } = await supabase.from("events").delete().eq("id", id);

    if (error) {
      console.error(error);
      alert("Failed to delete event.");
      return;
    }

    setEvents((previous) => previous.filter((event) => event.id !== id));
  }

  async function saveJournal() {
    const { supabase } = await import("@/utils/supabase/client");
    if (!userId) return;

    setSavingJournal(true);

    const { data, error } = await supabase
      .from("daily_reflections")
      .upsert(
        {
          user_id: userId,
          entry_date: selectedDate,
          mood: selectedMood || null,
          note: journalNote || null,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id,entry_date" }
      )
      .select()
      .single();

    setSavingJournal(false);

    if (error) {
      console.error(error);
      alert("Failed to save journal.");
      return;
    }

    setReflections((previous) =>
      previous.some((item) => item.entry_date === selectedDate)
        ? previous.map((item) => item.entry_date === selectedDate ? data as DailyReflection : item)
        : [...previous, data as DailyReflection]
    );
  }

  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();
  const days = monthDays(currentMonth);

  const daySessions = sessions.filter(
    (session) => localDate(new Date(session.completed_at)) === selectedDate
  );

  const dayEvents = events.filter((event) => event.event_date === selectedDate);

  const totalMinutes = daySessions.reduce(
    (total, session) => total + (session.duration_minutes || 0),
    0
  );

  const focusByDay = (date: string) =>
    sessions
      .filter((session) => localDate(new Date(session.completed_at)) === date)
      .reduce((total, session) => total + (session.duration_minutes || 0), 0);

  const upcomingEvents = events
    .filter((event) => {
      const eventTimestamp = new Date(`${event.event_date}T00:00:00`).getTime();
      const todayTimestamp = new Date(`${getToday()}T00:00:00`).getTime();
      return eventTimestamp >= todayTimestamp &&
        (event.event_type === "test" || event.event_type === "deadline");
    })
    .sort((a, b) => a.event_date.localeCompare(b.event_date));

  const calendar = (
    <section className="panel calendar-panel">
      <div className="calendar-month-header">
        <button
          type="button"
          className="round-nav"
          aria-label="Previous month"
          onClick={() => setCurrentMonth((previous) => new Date(previous.getFullYear(), previous.getMonth() - 1, 1))}
        >
          ←
        </button>

        <h2>
          {currentMonth.toLocaleString("en-US", { month: "long", year: "numeric" })}
        </h2>

        <button
          type="button"
          className="round-nav"
          aria-label="Next month"
          onClick={() => setCurrentMonth((previous) => new Date(previous.getFullYear(), previous.getMonth() + 1, 1))}
        >
          →
        </button>
      </div>

      <div className="weekdays">
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
          <div key={day}>{day}</div>
        ))}
      </div>

      <div
        className={`calendar-days ${days.length > 35 ? "six-weeks" : "five-weeks"}`}
        style={{
          gridTemplateRows: `repeat(${Math.ceil(days.length / 7)}, minmax(0, 1fr))`,
        }}
      >
        {days.map((day, index) => {
          if (!day) return <div key={`blank-${index}`} className="empty-day" />;

          const dateString = localDate(day);
          const minutes = focusByDay(dateString);
          const reflection = reflections.find((item) => item.entry_date === dateString);
          const mood = getMood(reflection?.mood || null);
          const dayEvents = events.filter((event) => event.event_date === dateString);
          const selected = dateString === selectedDate;
          const today = dateString === getToday();

          return (
            <button
              type="button"
              key={dateString}
              className={`calendar-day ${selected ? "selected" : ""} ${today ? "today" : ""}`}
              onClick={() => setSelectedDate(dateString)}
              title={`${pretty(dateString)} · ${minutes} min focused${mood ? ` · ${mood.label}` : ""}`}
              style={{
                background: selected ? "rgba(210,190,165,.17)" : getHeat(minutes),
              }}
            >
              <span
                className="day-number"
                style={{ position: "absolute", top: 6, left: 7, lineHeight: 1.1 }}
              >
                {day.getDate()}
              </span>
              <span
                className="day-markers"
                style={{
                  position: "absolute",
                  left: 6,
                  right: 6,
                  bottom: 4,
                  height: 14,
                  minHeight: 14,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  overflow: "hidden",
                  pointerEvents: "none",
                }}
              >
                <span className="day-mood" style={{ lineHeight: 1, fontSize: 13 }}>
                  {mood?.emoji || ""}
                </span>
                {dayEvents.length > 0 && <span className="event-dot" />}
              </span>
            </button>
          );
        })}
      </div>

      <div className="calendar-legend">
        <span><i className="legend-focus" /> Focus intensity</span>
        <span>🌿 Mood</span>
        <span><i className="legend-event" /> Event</span>
      </div>
    </section>
  );

  const journal = (
    <section className="panel journal-panel">
      <div className="journal-heading">
        <p className="eyebrow">Daily Journal</p>
        <h3>{pretty(selectedDate)}</h3>
      </div>

      <div className="journal-mood-row">
        <p>How did this day feel?</p>
        <div className="mood-icons">
          {moods.map((mood) => (
            <button
              type="button"
              key={mood.label}
              className={`mood-icon ${selectedMood === mood.label ? "active" : ""}`}
              title={mood.label}
              aria-label={mood.label}
              onClick={() => setSelectedMood(mood.label)}
            >
              <span>{mood.emoji}</span>
              <span className="mood-tooltip">{mood.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="journal-editor">
        <textarea
          value={journalNote}
          onChange={(event) => setJournalNote(event.target.value)}
          placeholder="Write a few lines about today..."
          aria-label="Daily journal entry"
        />
        <button
          type="button"
          className="journal-save"
          onClick={saveJournal}
          disabled={savingJournal}
        >
          {savingJournal ? "Saving..." : "Save"}
        </button>
      </div>
    </section>
  );

  const focusedTasks = (
    <section className="panel tasks-panel">
      <p className="eyebrow">Focused Tasks</p>

      <div className="tasks-heading">
        <h2>{pretty(selectedDate)}</h2>
        <span className="session-summary">
          {totalMinutes} min · {daySessions.length} sessions
        </span>
      </div>

      <div className="tasks-scroll">
        {loading ? (
          <p className="empty-message">Loading sessions...</p>
        ) : daySessions.length === 0 ? (
          <p className="empty-message">No focus sessions recorded on this day.</p>
        ) : (
          <div className="session-list">
            {daySessions.map((session) => (
              <article className="session-item" key={session.id}>
                <span className="session-check">✓</span>
                <div className="session-details">
                  <p className="session-name">{session.task_name || "Focus session"}</p>
                  <p className="session-meta">
                    {new Date(session.completed_at).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                    {session.space || session.scene ? ` · ${session.space || session.scene}` : ""}
                  </p>
                </div>
                <strong className="session-duration">{session.duration_minutes} min</strong>
              </article>
            ))}
          </div>
        )}

        {dayEvents.length > 0 && (
          <div className="selected-events">
            <p className="eyebrow">Events on this day</p>
            {dayEvents.map((event) => (
              <article className="selected-event" key={event.id}>
                <div className="selected-event-copy">
                  <strong>{event.title}</strong>
                  <span>{event.event_time || "All day"} · {event.event_type}</span>
                  {event.notes && <p>{event.notes}</p>}
                </div>
                <button type="button" className="delete-event" onClick={() => deleteEvent(event.id)}>
                  Delete
                </button>
              </article>
            ))}
          </div>
        )}

      </div>

      <div className="daily-total">
        <p className="eyebrow">Daily Total</p>
        <div>{totalMinutes}<span> minutes</span></div>
      </div>
    </section>
  );

  const countdown = (
    <section className="panel countdown-panel">
      <p className="eyebrow">Coming Up</p>
      <h2>Countdown</h2>

      {upcomingEvents.length === 0 ? (
        <p className="empty-message">No upcoming tests or deadlines.</p>
      ) : (
        <div className="countdown-list">
          {upcomingEvents.map((event) => (
            <article className="countdown-item" key={event.id}>
              <div className="countdown-copy">
                <strong>{event.title}</strong>
                <span>{pretty(event.event_date)} · {event.event_type}</span>
              </div>
              <span className="days-left">{daysLeft(event.event_date)}</span>
            </article>
          ))}
        </div>
      )}
    </section>
  );

  const addEventPanel = (
    <section className={`panel add-event-panel ${showAdd ? "form-open" : ""}`}>
      <p className="eyebrow">Add a Moment</p>
      <h2>New Event</h2>

      {!showAdd ? (
        <button
          type="button"
          className="add-event-trigger"
          onClick={() => {
            setEventDate(selectedDate);
            setShowAdd(true);
          }}
        >
          + Add Countdown / Event
        </button>
      ) : (
        <div className="event-form">
          <label>
            <span>Date</span>
            <input type="date" value={eventDate} onChange={(e) => setEventDate(e.target.value)} />
          </label>
          <label>
            <span>Title</span>
            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Math test" />
          </label>
          <div className="event-form-row">
            <label>
              <span>Time</span>
              <input type="time" value={eventTime} onChange={(e) => setEventTime(e.target.value)} />
            </label>
            <label>
              <span>Type</span>
              <select value={eventType} onChange={(e) => setEventType(e.target.value)}>
                <option value="test">Test</option>
                <option value="deadline">Deadline</option>
                <option value="study">Study</option>
                <option value="event">Event</option>
              </select>
            </label>
          </div>
          <label>
            <span>Notes</span>
            <textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Notes..." />
          </label>
          <div className="event-form-actions">
            <button type="button" className="add-event-trigger" onClick={addEvent}>Save Event</button>
            <button type="button" className="cancel-event" onClick={() => setShowAdd(false)}>Cancel</button>
          </div>
        </div>
      )}
    </section>
  );

  return (
    <main className="calendar-page">
      <div className="calendar-background" style={{ backgroundImage: `url('${background}')` }} />
      <div className="calendar-overlay" />

      <div className="calendar-content">
        <header className="page-header">
          <div>
            <p className="brand-label">FocusForge · Your Journey</p>
            <h1>Your Calendar</h1>
            <p className="page-subtitle">Plan, focus, and keep moving forward.</p>
          </div>

          <nav className="page-nav">
            <a href="/">Home</a>
            <a href="/forge">Forge</a>
          </nav>
        </header>

        {pageError && <div className="page-error">{pageError}</div>}

        <div className="dashboard-grid">
          {calendar}
          {journal}
          {focusedTasks}
          {countdown}
          {addEventPanel}
        </div>
      </div>

      <style jsx global>{`
        .calendar-page {
          position: relative;
          height: 100vh;
          height: 100svh;
          min-height: 0;
          overflow: hidden;
          color: ${cream};
          font-family: "Cormorant Garamond", Georgia, serif;
        }
        .calendar-background {
          position: fixed;
          inset: 0;
          z-index: 0;
          background-size: cover;
          background-position: center;
          filter: blur(1.5px);
          transform: scale(1.02);
        }
        .calendar-overlay {
          position: fixed;
          inset: 0;
          z-index: 1;
          background: linear-gradient(to bottom, rgba(0,0,0,.38), rgba(0,0,0,.54), rgba(0,0,0,.64));
        }
        .calendar-content {
          position: relative;
          z-index: 2;
          width: min(1800px, 100%);
          height: 100vh;
          height: 100svh;
          min-height: 0;
          margin: 0 auto;
          padding: 16px 34px 10px;
          box-sizing: border-box;
          display: flex;
          flex-direction: column;
          overflow: hidden;
        }
        .page-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 18px;
          margin-bottom: 12px;
          flex: 0 0 auto;
        }
        .brand-label {
          margin: 0 0 9px;
          color: ${muted};
          font-size: 11px;
          font-weight: 600;
          letter-spacing: .28em;
          text-transform: uppercase;
        }
        .page-header h1 {
          margin: 0;
          color: ${cream};
          font-size: clamp(2.5rem, 4.5vw, 4rem);
          line-height: .98;
          font-weight: 500;
        }
        .page-subtitle {
          margin: 8px 0 0;
          color: ${muted};
          font-size: 19px;
          font-style: italic;
        }
        .page-nav {
          display: flex;
          gap: 25px;
          padding-top: 8px;
          white-space: nowrap;
          font-size: 18px;
        }
        .page-nav a {
          color: ${cream};
          text-decoration: none;
          opacity: .88;
        }
        .page-nav a:hover { opacity: 1; }
        .page-error {
          padding: 12px 16px;
          margin-bottom: 14px;
          border: 1px solid rgba(220,100,90,.35);
          border-radius: 14px;
          color: #f1c4bc;
          background: rgba(90,30,25,.38);
          font-size: 15px;
        }

        /* DESKTOP: all three columns share the same top and bottom lines.
           Left = Calendar above Journal; middle = one tall Tasks panel;
           right = Countdown above New Event. */
        .dashboard-grid {
          flex: 1 1 0;
          min-height: 0;
          display: grid;
          grid-template-columns: minmax(0, 1.05fr) minmax(0, 1.1fr) minmax(0, .72fr);
          grid-template-rows: minmax(0, 2.3fr) minmax(0, .95fr);
          gap: 12px;
          align-items: stretch;
          overflow: hidden;
        }
        .panel {
          min-width: 0;
          min-height: 0;
          box-sizing: border-box;
          border: 1px solid ${border};
          border-radius: 23px;
          padding: 18px;
          color: ${cream};
          background: rgba(12,10,9,.60);
          backdrop-filter: blur(20px);
          -webkit-backdrop-filter: blur(20px);
          box-shadow: 0 12px 35px rgba(0,0,0,.12);
        }
        .calendar-panel {
          grid-column: 1;
          grid-row: 1;
          display: grid;
          grid-template-rows: auto auto minmax(0, 1fr) auto;
          min-height: 0;
          overflow: hidden;
        }
        .journal-panel { grid-column: 1; grid-row: 2; padding: 13px 16px; overflow: hidden; }
        .tasks-panel {
          grid-column: 2;
          grid-row: 1 / span 2;
          height: 100%;
          display: flex;
          flex-direction: column;
          overflow: hidden;
        }
        /* Right column: shorter Countdown, larger New Event card. */
        .countdown-panel {
          grid-column: 3;
          grid-row: 1 / span 2;
          align-self: start;
          height: 47%;
          display: flex;
          flex-direction: column;
          overflow: hidden;
        }
        .add-event-panel {
          grid-column: 3;
          grid-row: 1 / span 2;
          align-self: end;
          height: 51%;
          display: flex;
          flex-direction: column;
          overflow: hidden;
        }
        .tasks-scroll {
          flex: 1 1 auto;
          min-height: 0;
          overflow-y: auto;
          overscroll-behavior: contain;
          scrollbar-width: thin;
          scrollbar-color: rgba(210,190,165,.32) transparent;
          padding-right: 5px;
        }
        .countdown-list {
          flex: 1 1 auto;
          min-height: 0;
          overflow-y: auto;
          overscroll-behavior: contain;
          scrollbar-width: thin;
          scrollbar-color: rgba(210,190,165,.32) transparent;
          padding-right: 5px;
        }
        .tasks-scroll::-webkit-scrollbar,
        .countdown-list::-webkit-scrollbar,
        .event-form::-webkit-scrollbar { width: 6px; }
        .tasks-scroll::-webkit-scrollbar-thumb,
        .countdown-list::-webkit-scrollbar-thumb,
        .event-form::-webkit-scrollbar-thumb {
          background: rgba(210,190,165,.28);
          border-radius: 999px;
        }
        .event-form {
          min-height: 0;
          overflow-y: auto;
          overscroll-behavior: contain;
          padding-right: 4px;
        }

        /* CALENDAR */
        .calendar-month-header {
          display: grid;
          grid-template-columns: 42px 1fr 42px;
          align-items: center;
          gap: 8px;
          margin-bottom: 10px;
          flex: 0 0 auto;
        }
        .calendar-month-header h2 {
          margin: 0;
          text-align: center;
          color: ${cream};
          font-size: 26px;
          font-weight: 500;
        }
        .round-nav {
          width: 40px;
          height: 40px;
          padding: 0;
          border: 1px solid rgba(241,232,218,.30);
          border-radius: 50%;
          color: ${cream};
          background: rgba(241,232,218,.07);
          font-family: inherit;
          font-size: 19px;
          cursor: pointer;
        }
        .weekdays, .calendar-days {
          display: grid;
          grid-template-columns: repeat(7, minmax(0, 1fr));
          gap: 5px;
        }
        /* Date cells: keep their width and position; increase vertical height. */
        .calendar-days {
          display: grid;
          width: 100%;
          grid-template-columns: repeat(7, minmax(0, 1fr));
          grid-auto-rows: 78px;
          align-content: start;
          overflow: visible;
        }
        .calendar-days.five-weeks {
          grid-template-rows: repeat(5, 78px);
        }
        .calendar-days.six-weeks {
          grid-template-rows: repeat(6, 78px);
        }
        .weekdays {
          flex: 0 0 auto;
          margin-bottom: 6px;
        }
        .calendar-legend {
          flex: 0 0 auto;
        }
        .weekdays div {
          padding: 4px 0;
          color: ${muted};
          text-align: center;
          font-size: 13px;
          font-weight: 600;
        }
        .calendar-day, .empty-day {
          box-sizing: border-box;
          width: 100%;
          height: 100%;
          min-width: 0;
          min-height: 0;
          overflow: hidden;
        }
        .calendar-day {
          box-sizing: border-box;
          position: relative;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          padding: 6px;
          border: 1px solid rgba(241,232,218,.17);
          border-radius: 10px;
          color: ${cream};
          text-align: left;
          font-family: inherit;
          font-size: 14px;
          font-weight: 500;
          cursor: pointer;
          transition: border-color .18s ease, transform .18s ease;
        }
        .calendar-day:hover { border-color: rgba(241,232,218,.62); transform: translateY(-1px); }
        .calendar-day.selected { border: 1.5px solid rgba(241,232,218,.94); box-shadow: 0 0 0 1px rgba(213,169,102,.22); }
        .calendar-day.today .day-number { font-weight: 700; }
        .day-markers { display: flex; align-items: center; justify-content: space-between; min-height: 14px; }
        .day-mood { font-size: 13px; line-height: 1; }
        .event-dot { width: 6px; height: 6px; border-radius: 50%; background: #c5a5d4; }
        .calendar-legend {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 12px;
          margin-top: 12px;
          color: ${muted};
          font-size: 12px;
          font-weight: 500;
        }
        .calendar-legend span { display: inline-flex; align-items: center; gap: 5px; }
        .legend-focus, .legend-event { display: inline-block; width: 7px; height: 7px; border-radius: 50%; background: #c8b59e; }
        .legend-event { background: #c5a5d4; }

        /* JOURNAL: compact, like the reference sketch */
        .journal-heading {
          display: flex;
          justify-content: space-between;
          align-items: baseline;
          gap: 10px;
          margin-bottom: 8px;
        }
        .journal-heading .eyebrow { margin: 0; }
        .journal-heading h3 {
          margin: 0;
          color: ${cream};
          font-size: 18px;
          font-weight: 500;
          white-space: nowrap;
        }
        .journal-mood-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          margin-bottom: 9px;
        }
        .journal-mood-row > p {
          flex: 0 0 auto;
          margin: 0;
          color: ${cream};
          font-size: 15px;
          white-space: nowrap;
        }
        .mood-icons { display: flex; align-items: center; gap: 6px; }
        .mood-icon {
          position: relative;
          display: grid;
          place-items: center;
          width: 31px;
          height: 31px;
          flex: 0 0 31px;
          padding: 0;
          border: 1px solid rgba(241,232,218,.25);
          border-radius: 50%;
          color: ${cream};
          background: rgba(255,255,255,.035);
          font-size: 16px;
          cursor: pointer;
          transition: background .18s ease, border-color .18s ease, transform .18s ease;
        }
        .mood-icon:hover, .mood-icon:focus-visible { border-color: rgba(213,169,102,.85); background: rgba(213,169,102,.20); transform: translateY(-1px); outline: none; }
        .mood-icon.active { border-color: rgba(213,169,102,.9); background: rgba(213,169,102,.22); }
        .mood-tooltip {
          position: absolute;
          left: 50%;
          bottom: calc(100% + 7px);
          z-index: 10;
          display: none;
          padding: 5px 9px;
          border: 1px solid rgba(241,232,218,.22);
          border-radius: 7px;
          color: ${cream};
          background: rgba(16,13,11,.96);
          font-family: Georgia, serif;
          font-size: 12px;
          white-space: nowrap;
          transform: translateX(-50%);
          box-shadow: 0 5px 16px rgba(0,0,0,.28);
          pointer-events: none;
        }
        .mood-icon:hover .mood-tooltip, .mood-icon:focus-visible .mood-tooltip { display: block; }
        .journal-editor { position: relative; height: 82px; }
        .journal-editor textarea {
          display: block;
          width: 100%;
          height: 100%;
          box-sizing: border-box;
          resize: none;
          padding: 11px 78px 35px 12px;
          border: 1px solid rgba(241,232,218,.24);
          border-radius: 13px;
          outline: none;
          color: ${cream};
          background: rgba(255,255,255,.045);
          font-family: inherit;
          font-size: 15px;
          line-height: 1.45;
        }
        .journal-editor textarea::placeholder { color: rgba(241,232,218,.48); }
        .journal-save {
          position: absolute;
          right: 8px;
          bottom: 7px;
          padding: 6px 15px;
          border: 1px solid rgba(241,232,218,.28);
          border-radius: 999px;
          color: ${cream};
          background: rgba(213,169,102,.16);
          font-family: inherit;
          font-size: 13px;
          cursor: pointer;
        }
        .journal-save:disabled { opacity: .55; cursor: wait; }

        /* FOCUSED TASKS */
        .eyebrow {
          margin: 0 0 12px;
          color: ${muted};
          font-size: 11px;
          font-weight: 600;
          letter-spacing: .22em;
          text-transform: uppercase;
        }
        .tasks-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 10px;
          margin: 20px 0 22px;
        }
        .tasks-heading h2 {
          margin: 0;
          color: ${cream};
          font-size: 27px;
          font-weight: 500;
        }
        .session-summary {
          padding: 8px 12px;
          border: 1px solid ${border};
          border-radius: 999px;
          color: ${muted};
          font-size: 13px;
          white-space: nowrap;
        }
        .empty-message { margin: 20px 0; color: ${muted}; font-size: 17px; line-height: 1.5; }
        .session-list { display: grid; gap: 10px; }
        .session-item {
          display: grid;
          grid-template-columns: 32px minmax(0, 1fr) auto;
          align-items: center;
          gap: 11px;
          padding: 13px;
          border: 1px solid ${border};
          border-radius: 15px;
          background: rgba(255,255,255,.045);
        }
        .session-check {
          display: grid;
          place-items: center;
          width: 31px;
          height: 31px;
          border-radius: 9px;
          color: ${cream};
          background: rgba(213,169,102,.20);
          font-size: 16px;
        }
        .session-details { min-width: 0; }
        .session-name { margin: 0; color: ${cream}; font-size: 19px; font-weight: 500; overflow-wrap: anywhere; }
        .session-meta { margin: 4px 0 0; color: ${muted}; font-size: 14px; }
        .session-duration { color: ${cream}; font-size: 15px; white-space: nowrap; }
        .selected-events { display: grid; gap: 9px; margin-top: 24px; }
        .selected-event {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 10px;
          padding: 12px;
          border: 1px solid ${border};
          border-radius: 13px;
          background: rgba(213,169,102,.10);
        }
        .selected-event-copy { display: grid; gap: 4px; min-width: 0; }
        .selected-event-copy strong { font-size: 17px; font-weight: 500; }
        .selected-event-copy span, .selected-event-copy p { margin: 0; color: ${muted}; font-size: 13px; }
        .delete-event { border: 0; padding: 2px 0; color: #d49a91; background: transparent; font: inherit; font-size: 13px; cursor: pointer; }
        .daily-total { margin-top: 26px; padding-top: 18px; border-top: 1px solid rgba(241,232,218,.15); }
        .daily-total > div { color: ${cream}; font-size: 43px; line-height: 1.1; }
        .daily-total > div span { color: ${muted}; font-size: 20px; }

        /* COUNTDOWN AND ADD EVENT */
        .countdown-panel h2, .add-event-panel h2 {
          margin: 0 0 17px;
          color: ${cream};
          font-size: 30px;
          font-weight: 500;
        }
        .countdown-list { display: grid; align-content: start; gap: 12px; }
        .countdown-item {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          padding: 11px 0;
          border-top: 1px solid rgba(241,232,218,.14);
        }
        .countdown-copy { display: grid; gap: 4px; min-width: 0; }
        .countdown-copy strong { color: ${cream}; font-size: 17px; font-weight: 500; overflow-wrap: anywhere; }
        .countdown-copy span { color: ${muted}; font-size: 13px; }
        .days-left { color: ${cream}; font-size: 14px; white-space: nowrap; }
        .add-event-trigger {
          width: 100%;
          padding: 12px 14px;
          border: 1px solid rgba(241,232,218,.30);
          border-radius: 999px;
          color: ${cream};
          background: rgba(241,232,218,.075);
          font-family: inherit;
          font-size: 15px;
          cursor: pointer;
        }
        .event-form { display: grid; grid-auto-rows: max-content; flex: 1 1 auto; min-height: 0; overflow-y: auto; gap: 9px; }
        .event-form label { display: grid; gap: 5px; color: ${muted}; font-size: 13px; }
        .event-form input, .event-form select, .event-form textarea {
          width: 100%;
          box-sizing: border-box;
          padding: 8px 10px;
          border: 1px solid ${border};
          border-radius: 10px;
          outline: none;
          color: ${cream};
          background: rgba(255,255,255,.055);
          font: inherit;
          font-size: 14px;
        }
        .event-form textarea { min-height: 54px; resize: vertical; }
        .event-form-row { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
        .event-form-actions { display: flex; gap: 8px; }
        .event-form-actions .add-event-trigger { flex: 1; }
        .cancel-event {
          padding: 8px 13px;
          border: 1px solid ${border};
          border-radius: 999px;
          color: ${cream};
          background: transparent;
          font: inherit;
          cursor: pointer;
        }
        button:hover { border-color: rgba(241,232,218,.55); }
        input, textarea, select { color-scheme: dark; }

        /* LANDSCAPE LAPTOPS / SHORT VIEWPORTS: keep the full dashboard in view. */
        @media (min-width: 1181px) and (max-height: 900px) {
          .calendar-content { padding-top: 10px; padding-bottom: 8px; }
          .page-header { margin-bottom: 8px; }
          .page-header h1 { font-size: clamp(2.1rem, 3.8vw, 3.25rem); }
          .page-subtitle { margin-top: 4px; font-size: 16px; }
          .journal-panel { padding: 9px 13px; }
          .journal-editor { height: 68px; }
          .tasks-heading { margin-top: 12px; margin-bottom: 12px; }
          .daily-total { margin-top: 12px; padding-top: 10px; }
          .session-item { padding: 10px 12px; }
          .countdown-item { padding: 8px 0; }
        }

        /* TABLET: retain the same two-row grouping where space permits. */
        @media (max-width: 1180px) and (min-width: 761px) {
          .calendar-page { height: auto; min-height: 100vh; overflow-x: hidden; overflow-y: auto; }
          .calendar-content { height: auto; min-height: 100vh; overflow: visible; padding: 16px 22px 18px; }
          .dashboard-grid {
            flex: none;
            min-height: auto;
            grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
            grid-template-rows: 410px 190px auto;
          }
          .calendar-panel { grid-column: 1; grid-row: 1; }
          .journal-panel { grid-column: 1; grid-row: 2; }
          .tasks-panel { grid-column: 2; grid-row: 1 / span 2; height: 614px; overflow: hidden; }
          .tasks-scroll { min-height: 0; overflow-y: auto; }
          .countdown-panel { display: flex; flex-direction: column; overflow: hidden; }
          .countdown-list { min-height: 0; overflow-y: auto; }
          .add-event-panel { overflow: hidden; }
          .event-form { min-height: 0; overflow-y: auto; }
          .countdown-panel { grid-column: 1; grid-row: 3; min-height: 190px; }
          .add-event-panel { grid-column: 2; grid-row: 3; min-height: 190px; }
          .journal-mood-row { flex-wrap: wrap; }
        }

        /* MOBILE */
        @media (max-width: 760px) {
          .calendar-page { height: auto; min-height: 100vh; overflow-x: hidden; overflow-y: auto; }
          .calendar-content { height: auto; min-height: 100vh; overflow: visible; display: block; padding: 22px 13px 40px; }
          .page-header { display: block; margin-bottom: 17px; }
          .page-header h1 { font-size: 43px; }
          .page-nav { gap: 20px; margin-top: 17px; padding-top: 0; font-size: 16px; }
          .dashboard-grid { display: flex; flex-direction: column; gap: 12px; min-height: 0; }
          .panel { width: 100%; }
          .calendar-panel { min-height: 430px; }
          .journal-panel { min-height: 0; }
          .tasks-panel { height: auto; min-height: 300px; overflow: visible; }
          .tasks-scroll { overflow: visible; }
          .countdown-panel { height: auto; overflow: visible; }
          .countdown-list { overflow: visible; }
          .add-event-panel { height: auto; overflow: visible; }
          .event-form { overflow: visible; }
          .countdown-panel { min-height: 180px; }
          .add-event-panel { min-height: 170px; }
          .calendar-days {
            height: auto;
            min-height: 0;
            grid-auto-rows: 58px;
          }
          .calendar-days.five-weeks {
            grid-template-rows: repeat(5, 58px);
          }
          .calendar-days.six-weeks {
            grid-template-rows: repeat(6, 58px);
          }
          .journal-mood-row { flex-wrap: wrap; }
          .journal-mood-row > p { font-size: 15px; }
          .mood-icons { gap: 5px; }
          .mood-icon { width: 30px; height: 30px; flex-basis: 30px; }
          .journal-editor { height: 112px; }
        }
      `}</style>
    </main>
  );
}
