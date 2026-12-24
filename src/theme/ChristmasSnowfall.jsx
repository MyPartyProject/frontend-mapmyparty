import { useEffect, useRef } from "react";
import styles from "./ChristmasSnowfall.module.css";

const FRAME_INTERVAL = 1000 / 30;
const EDGE = 5;

function createFlake(width, height) {
  const depth = Math.random();
  return {
    x: Math.random() * width,
    y: Math.random() * height,
    radius: 0.8 + depth * 1.25,
    opacity: 0.28 + depth * 0.25,
    fall: 13 + depth * 17,
    drift: 0.7 + Math.random() * 0.6,
    phase: Math.random() * Math.PI * 2,
  };
}

export default function ChristmasSnowfall() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let context;
    let frame;
    let last;
    let elapsed = 0;
    let width = 0;
    let height = 0;
    let flakes = [];

    function resize() {
      const { clientWidth, clientHeight } = canvas;
      if (!clientWidth || !clientHeight) return;

      for (const flake of flakes) {
        flake.x *= clientWidth / width;
        flake.y *= clientHeight / height;
      }
      width = clientWidth;
      height = clientHeight;
      const scale = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      context.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);

      const count = Math.min(60, Math.max(8, Math.round(width * height / 24000)));
      flakes = flakes.slice(0, count);
      while (flakes.length < count) flakes.push(createFlake(width, height));
    }

    function draw(now) {
      frame = requestAnimationFrame(draw);
      const delta = last === undefined ? 0 : now - last;
      if (last !== undefined && delta < FRAME_INTERVAL - 1) return;
      last = now;
      const seconds = Math.min(delta, 67) / 1000;
      elapsed += seconds;
      const breeze = 8 * Math.sin(elapsed * 0.16) + 4 * Math.sin(elapsed * 0.37 + 0.7);

      context.clearRect(0, 0, width, height);
      for (const flake of flakes) {
        flake.x += (breeze * flake.drift + 3 * Math.sin(elapsed * 0.67 + flake.phase)) * seconds;
        flake.y += flake.fall * seconds;
        if (flake.x > width + EDGE) flake.x -= width + 2 * EDGE;
        if (flake.x < -EDGE) flake.x += width + 2 * EDGE;
        if (flake.y > height + EDGE) {
          flake.y -= height + 2 * EDGE;
          flake.x = Math.random() * width;
        }

        const { x, y, radius, opacity } = flake;
        const fill = context.createRadialGradient(x, y, 0, x, y, radius + 0.85);
        fill.addColorStop(0, `rgba(255, 255, 255, ${opacity})`);
        fill.addColorStop(0.56, `rgba(231, 239, 250, ${opacity * 0.9})`);
        fill.addColorStop(0.76, `rgba(122, 143, 169, ${opacity * 0.46})`);
        fill.addColorStop(1, "rgba(122, 143, 169, 0)");
        context.fillStyle = fill;
        context.fillRect(x - EDGE, y - EDGE, 2 * EDGE, 2 * EDGE);
      }
    }

    function pause() {
      if (frame !== undefined) cancelAnimationFrame(frame);
      frame = undefined;
      last = undefined;
    }

    function syncPlayback() {
      if (motion.matches || document.hidden) {
        pause();
        if (motion.matches && context) context.clearRect(0, 0, width, height);
        return;
      }
      if (frame !== undefined) return;

      context ??= canvas.getContext("2d");
      if (!context) return;
      resize();
      frame = requestAnimationFrame(draw);
    }

    function onResize() {
      if (frame !== undefined) resize();
    }

    motion.addEventListener("change", syncPlayback);
    document.addEventListener("visibilitychange", syncPlayback);
    window.addEventListener("resize", onResize);
    syncPlayback();

    return () => {
      pause();
      motion.removeEventListener("change", syncPlayback);
      document.removeEventListener("visibilitychange", syncPlayback);
      window.removeEventListener("resize", onResize);
      canvas.width = 0;
      canvas.height = 0;
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`${styles.canvas} pointer-events-none absolute inset-0 block size-full select-none`}
    />
  );
}
