"use client";

import { useEffect, useRef } from "react";

/**
 * The pure-pursuit controller from the Advanced Lane Follower, tracing its own
 * lookahead across the hero. Same algorithm as the featured project, which is
 * the point — this is the one flourish that is specific to this site's owner.
 */
export function HeroCanvas() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = 0, height = 0, raf = 0, running = true;
    const LOOKAHEAD = 120, SPEED = 1.5;
    let px = 0, py = 0, heading = 0;

    const path = (x: number) => height * 0.52 + Math.sin(x / 210) * 46 + Math.sin(x / 97) * 13;

    const size = () => {
      const dpr = Math.min(2, devicePixelRatio || 1);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      px = -60;
      py = path(0);
    };

    const frame = () => {
      if (!running) return;
      ctx.clearRect(0, 0, width, height);
      const style = getComputedStyle(document.documentElement);
      const accent = style.getPropertyValue("--accent").trim();
      const subtle = style.getPropertyValue("--fg-subtle").trim();

      ctx.lineWidth = 1;
      ctx.strokeStyle = subtle;
      ctx.globalAlpha = 0.3;
      ctx.setLineDash([4, 7]);
      ctx.beginPath();
      for (let x = 0; x <= width; x += 6) {
        const y = path(x);
        if (x) ctx.lineTo(x, y);
        else ctx.moveTo(x, y);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      const tx = px + LOOKAHEAD;
      const ty = path(tx);
      const angle = Math.atan2(ty - py, tx - px);
      heading += (angle - heading) * 0.09;
      px += Math.cos(heading) * SPEED;
      py += Math.sin(heading) * SPEED;
      if (px > width + 80) {
        px = -60;
        py = path(0);
        heading = 0;
      }

      ctx.globalAlpha = 0.5;
      ctx.strokeStyle = accent;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(tx, ty);
      ctx.stroke();

      ctx.globalAlpha = 0.28;
      ctx.beginPath();
      ctx.arc(px, py, LOOKAHEAD, 0, Math.PI * 2);
      ctx.stroke();

      ctx.globalAlpha = 1;
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(px, py, 3.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.arc(tx, ty, 2, 0, Math.PI * 2);
      ctx.fill();

      raf = requestAnimationFrame(frame);
    };

    size();
    frame();
    addEventListener("resize", size, { passive: true });
    const io = new IntersectionObserver((entries) => {
      running = entries[0]?.isIntersecting ?? false;
      if (running) frame();
      else cancelAnimationFrame(raf);
    });
    io.observe(canvas);

    return () => {
      running = false;
      cancelAnimationFrame(raf);
      removeEventListener("resize", size);
      io.disconnect();
    };
  }, []);

  return <canvas id="pp" ref={ref} aria-hidden="true" />;
}
