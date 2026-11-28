"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";

type Environment = {
  name: string;
  image: string;
};

const environments: Environment[] = [
  { name: "Library", image: "/library-night.png" },
  { name: "Rain", image: "/rainforest-study.png" },
  { name: "Forest", image: "/meadow-study.png" },
  { name: "Stars", image: "/starry-study.png" },
];

const states = ["Energized", "Steady", "Tired", "Overwhelmed"];

export default function CheckIn() {
  return (
    <Suspense fallback={<main className="checkin-page" />}>
      <CheckInContent />
    </Suspense>
  );
}

function CheckInContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const space = searchParams.get("space") || "Library";
  const state = searchParams.get("state") || "Steady";

  const environment =
    environments.find((item) => item.name === space) || environments[0];

  const [currentImage, setCurrentImage] = useState(environment.image);
  const [nextImage, setNextImage] = useState<string | null>(null);
  const [fadeIn, setFadeIn] = useState(false);

  // Preload all background images
  useEffect(() => {
    environments.forEach((item) => {
      const img = new Image();
      img.src = item.image;
    });
  }, []);

  // Smooth background transition
  useEffect(() => {
    if (environment.image === currentImage) return;

    const img = new Image();
    img.src = environment.image;

    img.onload = () => {
      setNextImage(environment.image);

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setFadeIn(true);
        });
      });
    };
  }, [environment.image, currentImage]);

  useEffect(() => {
    if (!fadeIn || !nextImage) return;

    const timer = window.setTimeout(() => {
      setCurrentImage(nextImage);
      setNextImage(null);
      setFadeIn(false);
    }, 850);

    return () => window.clearTimeout(timer);
  }, [fadeIn, nextImage]);

  function selectOption(nextSpace: string, nextState: string) {
    router.push(
      `/check-in?space=${encodeURIComponent(
        nextSpace
      )}&state=${encodeURIComponent(nextState)}`,
      { scroll: false }
    );
  }

  function prepareHref() {
    return `/prepare?space=${encodeURIComponent(
      space
    )}&state=${encodeURIComponent(state)}`;
  }

  function enterFocus() {
    localStorage.setItem("focusSetting", space);
    localStorage.setItem("focusState", state);

    const href = prepareHref();

    if ("startViewTransition" in document) {
      (document as any).startViewTransition(() => {
        router.push(href);
      });
    } else {
      router.push(href);
    }
  }

  return (
    <main className="checkin-page">
      {/* BACKGROUND */}
      <div
        className="checkin-background"
        style={{ backgroundImage: `url('${currentImage}')` }}
      />

      {nextImage && (
        <div
          className={`checkin-background checkin-background-next ${
            fadeIn ? "visible" : ""
          }`}
          style={{ backgroundImage: `url('${nextImage}')` }}
        />
      )}

      <div className="checkin-overlay" />

      {/* CONTENT */}
      <div className="checkin-content page-enter">
        <p className="checkin-top-label">Before You Begin</p>

        <h1 className="checkin-title">
          The life you want
          <br />
          <em>is earned in moments like this.</em>
        </h1>

        {/* SELECTIONS */}
        <div className="checkin-groups">
          {/* SPACE */}
          <section className="checkin-group">
            <p className="checkin-group-label">
              Choose Your Space
            </p>

            <div className="checkin-options">
              {environments.map((item) => {
                const selected = space === item.name;

                return (
                  <button
                    key={item.name}
                    type="button"
                    className={`checkin-option ${
                      selected ? "selected" : ""
                    }`}
                    onClick={() => selectOption(item.name, state)}
                  >
                    <span>{item.name}</span>

                    <span className="checkin-selection-mark">
                      {selected ? "●" : ""}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* STATE */}
          <section className="checkin-group">
            <p className="checkin-group-label">
              How Are You Arriving Today?
            </p>

            <div className="checkin-options">
              {states.map((item) => {
                const selected = state === item;

                return (
                  <button
                    key={item}
                    type="button"
                    className={`checkin-option ${
                      selected ? "selected" : ""
                    }`}
                    onClick={() => selectOption(space, item)}
                  >
                    <span>{item}</span>

                    <span className="checkin-selection-mark">
                      {selected ? "●" : ""}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        {/* ENTER */}
        <button
          type="button"
          className="checkin-enter"
          onClick={enterFocus}
        >
          <span>Enter Focus</span>
          <span className="checkin-enter-arrow">→</span>
        </button>

        <div className="checkin-brand">
          FocusForge
        </div>
      </div>
    </main>
  );
}