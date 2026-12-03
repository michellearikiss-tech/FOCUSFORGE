"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "../utils/supabase/client";

type StudySession = {
  completed_at: string;
};

function getHomeBackground() {
  const hour = new Date().getHours();

  if (hour >= 18 || hour < 6) {
    return "/reading-night.png";
  }

  return "/library-study.png";
}

function calculateStreak(sessions: StudySession[]) {
  const dates = new Set(
    sessions.map((session) =>
      new Date(session.completed_at).toLocaleDateString("en-CA")
    )
  );

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const todayString = today.toLocaleDateString("en-CA");

  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  const yesterdayString = yesterday.toLocaleDateString("en-CA");

  if (!dates.has(todayString) && !dates.has(yesterdayString)) {
    return 0;
  }

  const currentDate = new Date(
    dates.has(todayString) ? today : yesterday
  );

  let streak = 0;

  while (true) {
    const dateString = currentDate.toLocaleDateString("en-CA");

    if (!dates.has(dateString)) {
      break;
    }

    streak++;
    currentDate.setDate(currentDate.getDate() - 1);
  }

  return streak;
}

function getStreakMessage(streak: number) {
  if (streak === 0) {
    return "Every streak starts with one day.";
  }

  if (streak === 1) {
    return "You showed up today.";
  }

  if (streak < 7) {
    return "Small steps are becoming a habit.";
  }

  if (streak < 30) {
    return "You're building something meaningful.";
  }

  return "Consistency is becoming part of you.";
}

export default function Home() {
  const router = useRouter();

  const [background, setBackground] = useState(getHomeBackground());
  const [streak, setStreak] = useState(0);

  useEffect(() => {
    setBackground(getHomeBackground());
    loadStreak();
  }, []);

  async function loadStreak() {
    const supabase = createClient();

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setStreak(0);
      return;
    }

    const { data, error } = await supabase
      .from("study_sessions")
      .select("completed_at")
      .eq("user_id", user.id)
      .order("completed_at", { ascending: false });

    if (error || !data) {
      console.error("Failed to load streak:", error);
      return;
    }

    setStreak(calculateStreak(data as StudySession[]));
  }

  function beginSession() {
    if ("startViewTransition" in document) {
      (document as any).startViewTransition(() => {
        router.push("/check-in");
      });
    } else {
      router.push("/check-in");
    }
  }

  return (
    <main
  className="home-page"
  style={{
    backgroundImage: `url('${background}')`,
  }}
>
      <div className="home-overlay" />

      <div className="home-layout">
        {/* BRAND */}
        <header className="home-header page-enter">
          <a href="/" className="home-brand">
            <span className="home-brand-mark">F</span>

            <span className="home-brand-name">
              FOCUSFORGE
            </span>
          </a>
        </header>

        {/* MAIN CONTENT */}
        <section className="home-content page-enter page-enter-delay">
          <h1 className="home-title">
            Become someone
            <br />
            <em>you would admire.</em>
          </h1>

          {/* STREAK */}
          <div className="home-streak">
            <div className="home-streak-number">
              {streak}
            </div>

            <div className="home-streak-caption">
              <span className="home-streak-label">
                DAY STREAK
              </span>

              <span className="home-streak-message">
                {getStreakMessage(streak)}
              </span>
            </div>
          </div>

          {/* BEGIN */}
          <button
  type="button"
  className="home-begin"
  onClick={beginSession}
>
  Begin your session

  <span className="home-button-arrow">
    ↗
  </span>
</button>

          {/* SUBTITLE */}
          <p className="home-subtitle">
            The life you want is earned in moments like this.
          </p>
        </section>

        {/* NAVIGATION */}
        <footer className="home-footer page-enter page-enter-delay-2">
          <nav className="home-nav">
            <a href="/calendar" className="home-nav-link">
              Calendar
              <span className="home-nav-arrow">↗</span>
            </a>

            <a href="/forge" className="home-nav-link">
              Forge
              <span className="home-nav-arrow">↗</span>
            </a>

            <a href="/history" className="home-nav-link">
              History
              <span className="home-nav-arrow">↗</span>
            </a>
          </nav>
        </footer>
      </div>
    </main>
  );
}