import React, { useEffect, useRef } from "react";

/**
 * FinancialHeroCanvas Component
 * Renders a full-width dynamic background canvas featuring an ascending financial curve,
 * glowing candlestick bar charts, traveling climber energy node, and floating gold particles.
 */
export default function FinancialHeroCanvas() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    let animationFrameId;
    let width = 0;
    let height = 0;
    let time = 0;

    const resize = () => {
      if (!canvas.parentElement) return;
      width = canvas.parentElement.clientWidth;
      height = canvas.parentElement.clientHeight;
      canvas.width = width;
      canvas.height = height;
    };

    resize();
    window.addEventListener("resize", resize);

    // Floating particles (Gold coins & Cyber cyan specks)
    const particles = Array.from({ length: 50 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      size: Math.random() * 3.5 + 1,
      speedY: Math.random() * 0.6 + 0.2,
      speedX: Math.random() * 0.4 - 0.2,
      opacity: Math.random() * 0.6 + 0.25,
      pulse: Math.random() * Math.PI * 2,
      isCoin: Math.random() > 0.65
    }));

    const render = () => {
      time += 0.015;
      ctx.clearRect(0, 0, width, height);

      // 1. Draw Subtle Tech Grid Lines in Background
      ctx.strokeStyle = "rgba(56, 189, 248, 0.035)";
      ctx.lineWidth = 1;
      const gridSize = 65;
      for (let x = 0; x < width; x += gridSize) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let y = 0; y < height; y += gridSize) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      // 2. Draw Sun Peak Radiating Aura (Top Right Corner)
      const sunX = width * 0.9;
      const sunY = height * 0.2;

      const sunGlow = ctx.createRadialGradient(sunX, sunY, 5, sunX, sunY, 200);
      sunGlow.addColorStop(0, "rgba(251, 191, 36, 0.5)");
      sunGlow.addColorStop(0.3, "rgba(245, 158, 11, 0.25)");
      sunGlow.addColorStop(0.7, "rgba(56, 189, 248, 0.06)");
      sunGlow.addColorStop(1, "transparent");

      ctx.beginPath();
      ctx.arc(sunX, sunY, 200, 0, Math.PI * 2);
      ctx.fillStyle = sunGlow;
      ctx.fill();

      // Sun Rotating Rays
      ctx.save();
      ctx.translate(sunX, sunY);
      ctx.rotate(time * 0.15);
      ctx.strokeStyle = "rgba(251, 191, 36, 0.18)";
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 16; i++) {
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(130, 0);
        ctx.stroke();
        ctx.rotate((Math.PI * 2) / 16);
      }
      ctx.restore();

      // 3. Draw Ascending Candlestick Bar Charts on the Right Side
      const barWidth = Math.min(width * 0.035, 45);
      const barGap = barWidth * 0.6;
      const startBarX = width * 0.62;
      const barHeights = [height * 0.22, height * 0.38, height * 0.54, height * 0.72];

      barHeights.forEach((h, idx) => {
        const bx = startBarX + idx * (barWidth + barGap);
        const by = height * 0.95 - h;

        // Glowing Bar Gradient
        const barGrad = ctx.createLinearGradient(bx, by, bx, height * 0.95);
        barGrad.addColorStop(0, idx === 3 ? "rgba(251, 191, 36, 0.6)" : "rgba(56, 189, 248, 0.45)");
        barGrad.addColorStop(1, "rgba(15, 23, 42, 0.05)");

        ctx.fillStyle = barGrad;
        ctx.beginPath();
        ctx.roundRect ? ctx.roundRect(bx, by, barWidth, h, [6, 6, 0, 0]) : ctx.rect(bx, by, barWidth, h);
        ctx.fill();

        // Bar Cap Glow Line
        ctx.strokeStyle = idx === 3 ? "#fbbf24" : "#38bdf8";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + barWidth, by);
        ctx.stroke();
      });

      // 4. Define Ascending Financial Curve Trajectory (Low Sweep below center, high climb on right)
      const startX = width * 0.02;
      const startY = height * 0.92;
      const cp1x = width * 0.35;
      const cp1y = height * 0.88;
      const cp2x = width * 0.68;
      const cp2y = height * 0.45;
      const endX = sunX;
      const endY = sunY;

      const getCurvePoint = (t) => {
        const invT = 1 - t;
        const x =
          invT * invT * invT * startX +
          3 * invT * invT * t * cp1x +
          3 * invT * t * t * cp2x +
          t * t * t * endX;
        const y =
          invT * invT * invT * startY +
          3 * invT * invT * t * cp1y +
          3 * invT * t * t * cp2y +
          t * t * t * endY;
        return { x, y };
      };

      // Draw Main Glowing Curve Line
      ctx.save();
      ctx.shadowColor = "#fbbf24";
      ctx.shadowBlur = 18;

      const curveGrad = ctx.createLinearGradient(startX, startY, endX, endY);
      curveGrad.addColorStop(0, "rgba(56, 189, 248, 0.4)");
      curveGrad.addColorStop(0.5, "#fbbf24");
      curveGrad.addColorStop(1, "#ffffff");

      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, endX, endY);
      ctx.strokeStyle = curveGrad;
      ctx.lineWidth = 3.5;
      ctx.stroke();
      ctx.restore();

      // 5. Draw Traveling Energy / Climber Node on Curve
      const climbProgress = (time * 0.1) % 1;
      const climberPos = getCurvePoint(climbingEase(climbProgress));

      // Outer Aura Glow
      const climberGlow = ctx.createRadialGradient(climberPos.x, climberPos.y, 2, climberPos.x, climberPos.y, 22);
      climberGlow.addColorStop(0, "rgba(255, 255, 255, 0.95)");
      climberGlow.addColorStop(0.4, "rgba(251, 191, 36, 0.8)");
      climberGlow.addColorStop(1, "transparent");

      ctx.beginPath();
      ctx.arc(climberPos.x, climberPos.y, 22, 0, Math.PI * 2);
      ctx.fillStyle = climberGlow;
      ctx.fill();

      // Center Node
      ctx.beginPath();
      ctx.arc(climberPos.x, climberPos.y, 7, 0, Math.PI * 2);
      ctx.fillStyle = "#ffffff";
      ctx.shadowColor = "#fbbf24";
      ctx.shadowBlur = 12;
      ctx.fill();

      // 6. Draw Floating Gold Coins & Cyber Specks
      particles.forEach((p) => {
        p.y -= p.speedY;
        p.x += Math.sin(time + p.pulse) * p.speedX;

        if (p.y < -10) {
          p.y = height + 10;
          p.x = Math.random() * width;
        }

        ctx.beginPath();
        if (p.isCoin) {
          ctx.arc(p.x, p.y, p.size * 1.3, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(251, 191, 36, ${p.opacity * 0.8})`;
          ctx.shadowColor = "#fbbf24";
          ctx.shadowBlur = 6;
          ctx.fill();
        } else {
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(56, 189, 248, ${p.opacity * 0.55})`;
          ctx.fill();
        }
      });

      animationFrameId = requestAnimationFrame(render);
    };

    function climbingEase(t) {
      return t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;
    }

    render();

    return () => {
      window.removeEventListener("resize", resize);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        width: "100%",
        height: "100%",
        pointerEvents: "none",
        zIndex: 1,
      }}
    />
  );
}
