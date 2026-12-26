"use strict";

(() => {
  window.HalcyonEddies = {
    create(level) {
      if (level < 2) {
        return [];
      }
      return [
        {
          id: "eddy-west",
          baseX: 430,
          baseY: 575,
          x: 430,
          y: 575,
          radius: 44,
          phase: 0,
          speed: 0.75,
          driftX: 75,
          driftY: 28,
        },
        {
          id: "eddy-east",
          baseX: 830,
          baseY: 565,
          x: 830,
          y: 565,
          radius: 44,
          phase: Math.PI,
          speed: 0.65,
          driftX: 80,
          driftY: 26,
        },
      ];
    },

    update(eddies, player, objects, dt, frictionMode) {
      const eddyGrip = frictionMode === "zero" ? 1.4 : 0.45;
      for (const eddy of eddies) {
        eddy.phase += dt * eddy.speed;
        eddy.x = eddy.baseX + Math.sin(eddy.phase) * eddy.driftX;
        eddy.y = eddy.baseY + Math.cos(eddy.phase * 1.3) * eddy.driftY;

        // Player collision with eddy current (scaled by friction mode)
        const pdx = player.x - eddy.x;
        const pdy = player.y - eddy.y;
        const pDist = Math.hypot(pdx, pdy);
        if (pDist > 0 && pDist < eddy.radius + 12) {
          const nx = pdx / pDist;
          const ny = pdy / pDist;
          player.x += (nx * 95 - ny * 55) * eddyGrip * dt;
          player.y += (ny * 95 + nx * 55) * eddyGrip * dt;
        }

        // Movable objects collision with eddy current
        for (const obj of objects) {
          if (obj.kind === "obstacle") {
            continue;
          }
          const odx = obj.x - eddy.x;
          const ody = obj.y - eddy.y;
          const oDist = Math.hypot(odx, ody);
          if (oDist > 0 && oDist < eddy.radius + obj.radius) {
            const nx = odx / oDist;
            const ny = ody / oDist;
            obj.vx += (nx * 140 - ny * 90) * dt;
            obj.vy += (ny * 140 + nx * 90) * dt;
          }
        }
      }
    },

    render(ctx, eddies, time, valves) {
      for (const eddy of eddies) {
        // Predictive warning indicator (1.2s ahead)
        const futurePhase = eddy.phase + eddy.speed * 1.2;
        const fx = eddy.baseX + Math.sin(futurePhase) * eddy.driftX;
        const fy = eddy.baseY + Math.cos(futurePhase * 1.3) * eddy.driftY;

        if (valves) {
          for (const v of valves) {
            if (Math.hypot(fx - v.x, fy - v.y) < 115) {
              ctx.strokeStyle = `rgba(255, 168, 76, ${0.35 + Math.sin(time * 8) * 0.2})`;
              ctx.lineWidth = 2;
              ctx.setLineDash([5, 5]);
              ctx.beginPath();
              ctx.arc(fx, fy, eddy.radius * 0.85, 0, Math.PI * 2);
              ctx.stroke();
              ctx.setLineDash([]);

              ctx.fillStyle = "#ffb347";
              ctx.font = "600 9px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
              ctx.textAlign = "center";
              ctx.fillText("SURGE INCOMING", fx, fy - eddy.radius - 6);
              break;
            }
          }
        }

        ctx.save();
        ctx.translate(eddy.x, eddy.y);

        // Outer current ring
        ctx.fillStyle = "rgba(38, 130, 152, 0.24)";
        ctx.beginPath();
        ctx.arc(0, 0, eddy.radius, 0, Math.PI * 2);
        ctx.fill();

        // Rotating spiral arcs
        ctx.rotate(time * 2.2);
        ctx.strokeStyle = "rgba(128, 228, 240, 0.55)";
        ctx.lineWidth = 2.2;
        for (let i = 0; i < 3; i += 1) {
          const start = (i * Math.PI * 2) / 3;
          ctx.beginPath();
          ctx.arc(0, 0, eddy.radius * 0.68, start, start + 1.2);
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(0, 0, eddy.radius * 0.36, start + 0.5, start + 1.6);
          ctx.stroke();
        }

        ctx.restore();
      }
    },
  };
})();
