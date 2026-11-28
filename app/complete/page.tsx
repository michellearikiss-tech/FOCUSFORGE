"use client";

import { useEffect, useState } from "react";

export default function CompletePage() {
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    const fadeTimer = setTimeout(() => {
      setLeaving(true);
    }, 2000);

    const redirectTimer = setTimeout(() => {
      window.location.href = "/forge";
    }, 2700);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(redirectTimer);
    };
  }, []);

  return (
    <main className={`complete-page ${leaving ? "leaving" : ""}`}>
      <div className="ambient-glow" />

      <div className="complete-content">
        <p className="complete-label">Session Complete</p>

        <h1 className="complete-title">
          You already are
          <br />
          <em>becoming them.</em>
        </h1>

        <p className="complete-subtitle">
          Another small step, still moving forward.
        </p>
      </div>

      <style jsx>{`
        .complete-page {
          min-height: 100vh;
          width: 100%;
          display: flex;
          align-items: center;
          justify-content: center;
          position: relative;
          overflow: hidden;
          background:
            radial-gradient(
              ellipse at 50% 43%,
              rgba(109, 84, 57, 0.16) 0%,
              transparent 55%
            ),
            linear-gradient(180deg, #100d0a, #080706 75%);
          color: rgba(241, 232, 218, 0.9);
          text-align: center;
          padding: 40px 24px;
          box-sizing: border-box;

          opacity: 0;
          animation: pageFadeIn 1.1s ease forwards;

          transition:
            opacity 0.7s ease,
            filter 0.7s ease;
        }

        .complete-page.leaving {
          opacity: 0;
          filter: blur(7px);
        }

        .ambient-glow {
          position: absolute;
          width: 700px;
          height: 700px;
          max-width: 90vw;
          max-height: 90vw;
          border-radius: 50%;
          background: radial-gradient(
            circle,
            rgba(153, 118, 78, 0.07) 0%,
            rgba(153, 118, 78, 0.025) 35%,
            transparent 70%
          );
          pointer-events: none;
          animation: glowIn 2s ease both;
        }

        .complete-content {
          position: relative;
          z-index: 1;
          display: flex;
          flex-direction: column;
          align-items: center;
        }

        .complete-label {
          font-family: Arial, sans-serif;
          font-size: 12px;
          letter-spacing: 0.34em;
          text-transform: uppercase;
          color: rgba(241, 232, 218, 0.48);
          margin: 0 0 34px;

          animation: fadeUp 1s ease 0.35s both;
        }

        .complete-title {
          font-family: "Cormorant Garamond", Georgia, serif;
          font-weight: 300;
          font-size: clamp(3rem, 6vw, 5.6rem);
          line-height: 1.08;
          letter-spacing: -0.025em;
          margin: 0;
          color: rgba(241, 232, 218, 0.88);

          animation: fadeUp 1.35s ease 0.65s both;
        }

        .complete-title em {
          font-weight: 300;
        }

        .complete-subtitle {
          font-family: Arial, sans-serif;
          font-size: 13px;
          letter-spacing: 0.07em;
          color: rgba(241, 232, 218, 0.42);
          margin-top: 28px;

          animation: fadeUp 1s ease 1.15s both;
        }

        @keyframes pageFadeIn {
          from {
            opacity: 0;
            filter: blur(8px);
          }

          to {
            opacity: 1;
            filter: blur(0);
          }
        }

        @keyframes fadeUp {
          from {
            opacity: 0;
            transform: translateY(22px);
          }

          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes glowIn {
          from {
            opacity: 0;
            transform: scale(0.85);
          }

          to {
            opacity: 1;
            transform: scale(1);
          }
        }

        @media (max-width: 600px) {
          .complete-title {
            font-size: clamp(2.7rem, 11vw, 4rem);
          }

          .complete-subtitle {
            max-width: 280px;
            line-height: 1.8;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .complete-page,
          .complete-label,
          .complete-title,
          .complete-subtitle,
          .ambient-glow {
            animation: none !important;
          }
        }
      `}</style>
    </main>
  );
}