"use client";

import { useEffect, useRef, useState } from "react";

interface Particle {
  color: string;
  radius: number;
  x: number;
  y: number;
  ring: number;
  move: number;
  random: number;
}

interface SpaceBackgroundProps {
  particleCount?: number;
  particleColor?: string;
  backgroundColor?: string;
  className?: string;
}

export function SpaceBackground({
  particleCount = 450,
  particleColor = "rgba(99,102,241,0.6)",
  backgroundColor = "transparent",
  className = "",
}: SpaceBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animationRef = useRef<number | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => { setReady(true); }, []);

  useEffect(() => {
    if (!ready) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const state = { particles: [] as Particle[], r: 120, counter: 0 };

    const setupCanvas = () => {
      canvas.width = canvas.offsetWidth;
      canvas.height = canvas.offsetHeight;
      ctx.setTransform(1, 0, 0, -1, canvas.width / 2, canvas.height / 2);
    };
    setupCanvas();

    const createParticle = () => {
      state.particles.push({
        color: particleColor,
        radius: Math.random() * 3,
        x: Math.cos(Math.random() * 7 + Math.PI) * state.r,
        y: Math.sin(Math.random() * 7 + Math.PI) * state.r,
        ring: Math.random() * state.r * 3,
        move: (Math.random() * 4 + 1) / 500,
        random: Math.random() * 7,
      });
    };
    for (let i = 0; i < particleCount; i++) createParticle();

    const loop = () => {
      ctx.clearRect(-canvas.width, -canvas.height, canvas.width * 2, canvas.height * 2);
      if (state.counter < state.particles.length) state.counter++;
      for (let i = 0; i < state.counter; i++) {
        const p = state.particles[i];
        p.ring = Math.max(p.ring - 1, state.r);
        p.random += p.move;
        p.x = Math.cos(p.random + Math.PI) * p.ring;
        p.y = Math.sin(p.random + Math.PI) * p.ring;
        if (p.radius < 0.8) { p.ring = Math.random() * state.r * 3; p.radius = Math.random() * 3; }
        p.radius *= 0.994;
        ctx.beginPath();
        ctx.fillStyle = p.color;
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
      }
      animationRef.current = requestAnimationFrame(loop);
    };
    animationRef.current = requestAnimationFrame(loop);

    const onResize = () => setupCanvas();
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, [ready, particleCount, particleColor]);

  return (
    <canvas
      ref={canvasRef}
      className={className}
      style={{
        position: "absolute", inset: 0, width: "100%", height: "100%",
        background: backgroundColor, pointerEvents: "none", zIndex: 0,
      }}
    />
  );
}
