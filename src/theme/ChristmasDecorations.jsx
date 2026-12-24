import { cloneElement, createContext, useContext, useEffect, useRef, useState } from "react";
import ChristmasSnowfall from "./ChristmasSnowfall";
import styles from "./ChristmasDecorations.module.css";

const ActiveContext = createContext(false);
const ActivationContext = createContext(null);

export function ChristmasDecorations({ children, venue = false }) {
  const [active, setActive] = useState(false);

  return (
    <ActivationContext.Provider value={setActive}>
      <ActiveContext.Provider value={active}>
        {children}
        {active && <CandyCaneProgressBar venue={venue} />}
      </ActiveContext.Provider>
    </ActivationContext.Provider>
  );
}

// Mounting through SeasonalEffect is the activation signal for the inline decorations.
export function ChristmasEffect() {
  const setActive = useContext(ActivationContext);

  useEffect(() => {
    if (!setActive) return;
    setActive(true);
    return () => setActive(false);
  }, [setActive]);

  return <ChristmasSnowfall />;
}

function decorate(child, className, decoration) {
  return cloneElement(child, {
    className: [child.props.className, styles.anchor, className].filter(Boolean).join(" "),
  }, child.props.children, decoration);
}

export function SantaHatWrapper({ children }) {
  if (!useContext(ActiveContext)) return children;

  const hat = (
    <svg data-christmas="hat" className={styles.hat} aria-hidden="true" focusable="false" viewBox="0 0 44 34">
      <path fill="#b81e36" d="M11 23C10 15 15 4 24 4c7 0 10 5 13 12l-7-2-2 10z" />
      <path fill="#dd3549" d="M14 21c0-7 5-15 11-15-3 3-4 8-3 15z" />
      <path fill="#dce8f0" d="M9 23q10-4 23-1l1 6q-14 4-24 1z" />
      <path fill="#fffaf4" d="M9 22q11-4 23-1l.5 4Q20 29 9 27z" />
      <circle cx="37" cy="17" r="4.6" fill="#fffaf4" />
    </svg>
  );

  // Headings keep their original element. Image and avatar components can sit inside an anchor.
  if (typeof children.type === "string" && /^h[1-6]$/.test(children.type)) {
    return decorate(children, null, hat);
  }
  return <span className={styles.hatAnchor}>{children}{hat}</span>;
}

export function SnowCapCard({ children, bookingGrid = false, payment = false }) {
  if (!useContext(ActiveContext)) return children;

  if (bookingGrid || payment) {
    const placement = bookingGrid ? styles.bookingGrid : styles.payment;
    return cloneElement(children, { className: `${children.props.className} ${placement}` });
  }

  return decorate(children, null, (
    <svg data-christmas="cap" className={styles.snowCap} aria-hidden="true" focusable="false" viewBox="0 0 320 12" preserveAspectRatio="none">
      <path fill="#e4eef8" d="M0 3Q8 0 18 1l40 1 31-1 26 2 19-1 28 1 28-2 23 1 30-1 25 2 27-2q16 0 25 4l-13 3-14-2-21 4-26-3-18 2-30-2-30 4-14-4-27 1-21-2-21 4-20-3-30 2-17-3L9 8Z" />
      <path fill="#fff" d="M0 3Q8 0 18 1l40 1 31-1 26 2 19-1 28 1 28-2 23 1 30-1 25 2 27-2q16 0 25 4l-29-1-18 3-26-2-18 1-26-2-33 3-17-3-28 1-20-2-20 3-22-2-29 1-17-2L9 6Z" />
    </svg>
  ));
}

export function SnowCapEdge() {
  if (!useContext(ActiveContext)) return null;
  return <span aria-hidden="true" className={styles.edge} />;
}

export function GiftBoxButton({ children }) {
  if (!useContext(ActiveContext) || children.props.disabled) return children;

  return decorate(children, styles.gift, (
    <span data-christmas="ribbon" className={styles.ribbon} aria-hidden="true">
      <svg focusable="false" viewBox="0 0 30 30" fill="none">
        <path d="M15 13v17M4 16h22" stroke="#ffe2a0" strokeWidth="1.5" opacity=".9" />
        <path className={styles.bowLeft} d="M15 13c-4 0-10-2-9-6s7-1 9 6Zm0 0-5 7" stroke="#fff1c8" strokeWidth="1.7" strokeLinecap="round" />
        <path className={styles.bowRight} d="M15 13c4 0 10-2 9-6s-7-1-9 6Zm0 0 5 7" stroke="#fff1c8" strokeWidth="1.7" strokeLinecap="round" />
        <circle cx="15" cy="13" r="1.8" fill="#fff1c8" />
      </svg>
    </span>
  ));
}

export function CandyCaneProgressBar({ venue = false }) {
  const fillRef = useRef(null);

  useEffect(() => {
    const fill = fillRef.current;
    let frame;

    function update() {
      frame = undefined;
      const root = document.documentElement;
      const range = root.scrollHeight - root.clientHeight;
      const progress = range > 0 ? Math.max(0, Math.min(1, window.scrollY / range)) : 0;
      fill.style.clipPath = `inset(0 ${(1 - progress) * 100}% 0 0)`;
    }

    function schedule() {
      if (frame === undefined && !document.hidden) frame = requestAnimationFrame(update);
    }

    function syncVisibility() {
      fill.style.animationPlayState = document.hidden ? "paused" : "";
      if (document.hidden && frame !== undefined) {
        cancelAnimationFrame(frame);
        frame = undefined;
      }
      schedule();
    }

    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(schedule);
    observer?.observe(document.body);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    document.addEventListener("visibilitychange", syncVisibility);
    syncVisibility();
    return () => {
      if (frame !== undefined) cancelAnimationFrame(frame);
      observer?.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      document.removeEventListener("visibilitychange", syncVisibility);
    };
  }, []);

  return (
    <div data-christmas="progress" aria-hidden="true" className={`${styles.progress} ${venue ? styles.venueProgress : ""}`}>
      <div ref={fillRef} className={styles.progressFill} />
    </div>
  );
}
