import React, { useEffect, useRef } from "react";

/**
 * CursorBubbles Component
 * Renders an interactive canvas overlay where translucent, glowing bubbles
 * float up and drift away from the cursor as the mouse or touch moves.
 */
export default function CursorBubbles() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    let animationFrameId;
    let particles = [];

    // Resize canvas to cover full screen
    const resizeCanvas = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };

    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);

    // Bubble color palette (gold, sky blue, pearl white, emerald glow)
    const colors = [
      { r: 245, g: 158, b: 11, alpha: 0.6 },  // Gold
      { r: 56,  g: 189, b: 248, alpha: 0.6 }, // Sky Blue
      { r: 16,  g: 185, b: 129, alpha: 0.6 }, // Emerald
      { r: 255, g: 255, b: 255, alpha: 0.7 }, // Pearl White
      { r: 236, g: 72,  b: 153, alpha: 0.5 }  // Rose Glow
    ];

    // Create a new bubble particle
    const createBubble = (x, y, isBurst = false) => {
      const color = colors[Math.floor(Math.random() * colors.length)];
      const radius = isBurst ? Math.random() * 8 + 3 : Math.random() * 10 + 4;
      const angle = Math.random() * Math.PI * 2;
      const speed = isBurst ? Math.random() * 3 + 1 : Math.random() * 0.8 + 0.2;

      particles.push({
        x: x + (Math.random() * 12 - 6),
        y: y + (Math.random() * 12 - 6),
        radius,
        color,
        vx: Math.cos(angle) * speed * (isBurst ? 1.5 : 0.5),
        vy: -Math.abs(Math.sin(angle) * speed) - (isBurst ? 0.5 : 0.8), // Float upwards
        opacity: isBurst ? 0.8 : 0.65,
        fadeRate: Math.random() * 0.015 + 0.01,
        wobble: Math.random() * Math.PI * 2,
        wobbleSpeed: Math.random() * 0.08 + 0.03,
        growth: Math.random() * 0.08 + 0.02
      });
    };

    // Throttle cursor movements to create smooth stream
    let lastX = 0;
    let lastY = 0;
    let lastTime = 0;

    const handlePointerMove = (e) => {
      const clientX = e.clientX || (e.touches && e.touches[0]?.clientX);
      const clientY = e.clientY || (e.touches && e.touches[0]?.clientY);

      if (clientX == null || clientY == null) return;

      const now = Date.now();
      const dist = Math.hypot(clientX - lastX, clientY - lastY);

      if (dist > 6 || now - lastTime > 40) {
        lastX = clientX;
        lastY = clientY;
        lastTime = now;

        // Spawn 2-3 bubbles per move step
        const count = Math.min(Math.floor(dist / 8) + 1, 3);
        for (let i = 0; i < count; i++) {
          createBubble(clientX, clientY);
        }
      }
    };

    const handlePointerClick = (e) => {
      const clientX = e.clientX;
      const clientY = e.clientY;
      if (clientX == null || clientY == null) return;

      // Burst 10 bubbles on click
      for (let i = 0; i < 10; i++) {
        createBubble(clientX, clientY, true);
      }
    };

    window.addEventListener("mousemove", handlePointerMove);
    window.addEventListener("touchmove", handlePointerMove, { passive: true });
    window.addEventListener("click", handlePointerClick);

    // Animation Loop
    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];

        // Physics updates
        p.wobble += p.wobbleSpeed;
        p.x += p.vx + Math.sin(p.wobble) * 0.4;
        p.y += p.vy;
        p.radius += p.growth * 0.5;
        p.opacity -= p.fadeRate;

        if (p.opacity <= 0 || p.radius <= 0) {
          particles.splice(i, 1);
          continue;
        }

        // Draw bubble glow and shiny rim
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.opacity);

        // Outer Radial Glow
        const gradient = ctx.createRadialGradient(
          p.x - p.radius * 0.3,
          p.y - p.radius * 0.3,
          p.radius * 0.1,
          p.x,
          p.y,
          p.radius
        );
        gradient.addColorStop(0, `rgba(255, 255, 255, ${p.opacity})`);
        gradient.addColorStop(0.4, `rgba(${p.color.r}, ${p.color.g}, ${p.color.b}, ${p.opacity * 0.7})`);
        gradient.addColorStop(1, `rgba(${p.color.r}, ${p.color.g}, ${p.color.b}, 0.05)`);

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = gradient;
        ctx.fill();

        // Bubble Border / Rim
        ctx.lineWidth = 1.2;
        ctx.strokeStyle = `rgba(255, 255, 255, ${p.opacity * 0.8})`;
        ctx.stroke();

        // Shiny Highlight Reflection
        ctx.beginPath();
        ctx.arc(p.x - p.radius * 0.35, p.y - p.radius * 0.35, p.radius * 0.25, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 255, ${p.opacity * 0.9})`;
        ctx.fill();

        ctx.restore();
      }

      // Limit particle array size for maximum performance
      if (particles.length > 120) {
        particles.shift();
      }

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      window.removeEventListener("resize", resizeCanvas);
      window.removeEventListener("mousemove", handlePointerMove);
      window.removeEventListener("touchmove", handlePointerMove);
      window.removeEventListener("click", handlePointerClick);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        width: "100vw",
        height: "100vh",
        pointerEvents: "none",
        zIndex: 99999,
      }}
    />
  );
}
