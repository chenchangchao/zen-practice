"use client";

import { useEffect, useRef } from "react";

type SmokeThread = {
  originX: number;
  originY: number;
  length: number;
  width: number;
  drift: number;
  phase: number;
  speed: number;
  alpha: number;
};

export default function SmokeCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const mouse = { x: -1000, y: -1000 };
    let width = 0;
    let height = 0;
    let animationFrameId = 0;
    let time = 0;
    let threads: SmokeThread[] = [];

    const createThreads = () => {
      threads = Array.from({ length: reducedMotion ? 8 : 18 }, (_, index) => {
        const source = index % 3;
        const baseX =
          source === 0 ? width * 0.18 : source === 1 ? width * 0.58 : width * 0.84;
        const baseY =
          source === 0 ? height * 0.88 : source === 1 ? height * 0.72 : height * 0.52;

        return {
          originX: baseX + (Math.random() - 0.5) * width * 0.08,
          originY: baseY + (Math.random() - 0.5) * height * 0.08,
          length: height * (0.34 + Math.random() * 0.32),
          width: 26 + Math.random() * 64,
          drift: 48 + Math.random() * 130,
          phase: Math.random() * Math.PI * 2,
          speed: 0.002 + Math.random() * 0.004,
          alpha: 0.045 + Math.random() * 0.08,
        };
      });
    };

    const resize = () => {
      const ratio = window.devicePixelRatio || 1;
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * ratio);
      canvas.height = Math.floor(height * ratio);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      createThreads();
    };

    const handleMouseMove = (event: MouseEvent) => {
      mouse.x = event.clientX;
      mouse.y = event.clientY;
    };

    const drawThread = (thread: SmokeThread) => {
      const points = 9;
      const distanceFromMouse = Math.hypot(mouse.x - thread.originX, mouse.y - thread.originY);
      const mousePull = Math.max(0, 1 - distanceFromMouse / 360);
      const horizontalPull = (mouse.x - thread.originX) * mousePull * 0.08;

      ctx.save();
      ctx.globalCompositeOperation = "screen";
      ctx.filter = "blur(10px)";
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      for (let ribbon = 0; ribbon < 3; ribbon++) {
        ctx.beginPath();

        for (let i = 0; i <= points; i++) {
          const progress = i / points;
          const wave =
            Math.sin(thread.phase + time * thread.speed + progress * Math.PI * 3.1) *
            thread.drift *
            (0.25 + progress * 0.75);
          const x =
            thread.originX +
            wave +
            horizontalPull * progress +
            Math.sin(time * 0.0012 + ribbon + progress * 5) * 22;
          const y = thread.originY - thread.length * progress;

          if (i === 0) {
            ctx.moveTo(x, y);
          } else {
            ctx.lineTo(x, y);
          }
        }

        const gradient = ctx.createLinearGradient(
          thread.originX,
          thread.originY,
          thread.originX,
          thread.originY - thread.length,
        );
        gradient.addColorStop(0, `rgba(236, 230, 214, ${thread.alpha * 0.15})`);
        gradient.addColorStop(0.38, `rgba(214, 226, 255, ${thread.alpha})`);
        gradient.addColorStop(1, "rgba(255, 255, 255, 0)");

        ctx.strokeStyle = gradient;
        ctx.lineWidth = thread.width * (0.28 + ribbon * 0.18);
        ctx.stroke();
      }

      ctx.restore();
    };

    const drawMist = () => {
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      ctx.filter = "blur(26px)";
      const mist = ctx.createRadialGradient(
        width * 0.34,
        height * 0.54,
        0,
        width * 0.34,
        height * 0.54,
        width * 0.46,
      );
      mist.addColorStop(0, "rgba(184, 204, 245, 0.12)");
      mist.addColorStop(0.6, "rgba(196, 207, 235, 0.045)");
      mist.addColorStop(1, "rgba(196, 207, 235, 0)");
      ctx.fillStyle = mist;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
    };

    const animate = () => {
      time += reducedMotion ? 2 : 16;
      ctx.clearRect(0, 0, width, height);
      drawMist();
      threads.forEach(drawThread);
      animationFrameId = window.requestAnimationFrame(animate);
    };

    resize();
    animate();
    window.addEventListener("resize", resize);
    window.addEventListener("mousemove", handleMouseMove);

    return () => {
      window.removeEventListener("resize", resize);
      window.removeEventListener("mousemove", handleMouseMove);
      window.cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-10 block"
    />
  );
}
