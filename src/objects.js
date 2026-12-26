"use strict";

(() => {
  const PLAYABLE_BOUNDS = {
    minX: 215,
    maxX: 1025,
    minY: 425,
    maxY: 668,
  };

  const STATIC_COLLIDERS = [
    // Central autoclave vessel
    { x: 545, y: 330, w: 190, h: 120 },
    // Left valve pedestal
    { x: 445, y: 390, w: 40, h: 55 },
    // Right valve pedestal
    { x: 795, y: 390, w: 40, h: 55 },
  ];

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function resolveCircleRect(cx, cy, r, rect) {
    const closestX = clamp(cx, rect.x, rect.x + rect.w);
    const closestY = clamp(cy, rect.y, rect.y + rect.h);
    const dx = cx - closestX;
    const dy = cy - closestY;
    const distSq = dx * dx + dy * dy;

    if (distSq >= r * r || distSq === 0) {
      return { x: cx, y: cy, hit: false };
    }

    const dist = Math.sqrt(distSq);
    const overlap = r - dist;
    return {
      x: cx + (dx / dist) * overlap,
      y: cy + (dy / dist) * overlap,
      hit: true,
    };
  }

  window.HalcyonObjects = {
    create() {
      return this.createForLevel(1);
    },

    createForLevel(level) {
      const base = [
        { id: "crate-1", kind: "crate", x: 365, y: 468, vx: 0, vy: 0, radius: 15, mass: 1.0 },
        { id: "crate-2", kind: "crate", x: 915, y: 478, vx: 0, vy: 0, radius: 15, mass: 1.0 },
        { id: "canister-1", kind: "canister", x: 410, y: 545, vx: 0, vy: 0, radius: 13, mass: 0.8 },
        { id: "canister-2", kind: "canister", x: 845, y: 550, vx: 0, vy: 0, radius: 13, mass: 0.8 },
      ];

      if (level >= 2) {
        base.push(
          {
            id: "patrol-1",
            kind: "obstacle",
            x: 420,
            y: 505,
            vx: 110,
            vy: 0,
            minX: 290,
            maxX: 560,
            radius: 16,
            mass: 99,
          },
          {
            id: "patrol-2",
            kind: "obstacle",
            x: 860,
            y: 595,
            vx: -130,
            vy: 0,
            minX: 520,
            maxX: 960,
            radius: 16,
            mass: 99,
          }
        );
      }

      return base;
    },

    update(objects, player, dt, frictionMode) {
      const isZero = frictionMode === "zero";
      const damping = isZero ? Math.exp(-0.85 * dt) : Math.exp(-10.5 * dt);
      const pushSpeed = isZero ? 250 : 125;

      // Player vs static machine colliders
      for (const rect of STATIC_COLLIDERS) {
        const res = resolveCircleRect(player.x, player.y, 14, rect);
        if (res.hit) {
          player.x = res.x;
          player.y = res.y;
        }
      }

      // Player vs movable objects
      for (const obj of objects) {
        const dx = obj.x - player.x;
        const dy = obj.y - player.y;
        const dist = Math.hypot(dx, dy);
        const minDist = obj.radius + 14;
        if (dist > 0 && dist < minDist) {
          const nx = dx / dist;
          const ny = dy / dist;
          const overlap = minDist - dist;
          obj.x += nx * overlap * 0.65;
          obj.y += ny * overlap * 0.65;
          player.x -= nx * overlap * 0.35;
          player.y -= ny * overlap * 0.35;
          obj.vx = nx * (pushSpeed / obj.mass);
          obj.vy = ny * (pushSpeed / obj.mass);
        }
      }

      // Movable object vs movable object
      for (let i = 0; i < objects.length; i += 1) {
        for (let j = i + 1; j < objects.length; j += 1) {
          const a = objects[i];
          const b = objects[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const dist = Math.hypot(dx, dy);
          const minDist = a.radius + b.radius;
          if (dist > 0 && dist < minDist) {
            const nx = dx / dist;
            const ny = dy / dist;
            const overlap = (minDist - dist) * 0.5;
            a.x -= nx * overlap;
            a.y -= ny * overlap;
            b.x += nx * overlap;
            b.y += ny * overlap;
          }
        }
      }

      // Integrate movable objects & clamp to bounds / static colliders
      for (const obj of objects) {
        if (obj.kind === "obstacle") {
          obj.x += obj.vx * dt;
          if (obj.x <= obj.minX) {
            obj.x = obj.minX;
            obj.vx = Math.abs(obj.vx);
          } else if (obj.x >= obj.maxX) {
            obj.x = obj.maxX;
            obj.vx = -Math.abs(obj.vx);
          }
          continue;
        }

        obj.vx *= damping;
        obj.vy *= damping;
        if (Math.hypot(obj.vx, obj.vy) < 4) {
          obj.vx = 0;
          obj.vy = 0;
        }

        obj.x = clamp(obj.x + obj.vx * dt, PLAYABLE_BOUNDS.minX, PLAYABLE_BOUNDS.maxX);
        obj.y = clamp(obj.y + obj.vy * dt, PLAYABLE_BOUNDS.minY, PLAYABLE_BOUNDS.maxY);

        for (const rect of STATIC_COLLIDERS) {
          const res = resolveCircleRect(obj.x, obj.y, obj.radius, rect);
          if (res.hit) {
            obj.x = res.x;
            obj.y = res.y;
            obj.vx *= -0.25;
            obj.vy *= -0.25;
          }
        }
      }
    },

    render(ctx, objects, frictionMode) {
      const isZero = frictionMode === "zero";
      for (const obj of objects) {
        // Shadow
        ctx.fillStyle = "rgba(6, 12, 18, 0.42)";
        ctx.beginPath();
        ctx.ellipse(obj.x, obj.y + 10, obj.radius, 5, 0, 0, Math.PI * 2);
        ctx.fill();

        if (obj.kind === "crate") {
          ctx.fillStyle = "#4d6170";
          ctx.beginPath();
          ctx.roundRect(obj.x - 13, obj.y - 13, 26, 24, 4);
          ctx.fill();
          ctx.strokeStyle = isZero ? "#6ce5f5" : "#8fa3b3";
          ctx.lineWidth = 2;
          ctx.stroke();

          // Cross brace
          ctx.strokeStyle = "#31404b";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(obj.x - 9, obj.y - 9);
          ctx.lineTo(obj.x + 9, obj.y + 7);
          ctx.stroke();
        } else {
          // Pressure canister
          ctx.fillStyle = "#8a5a3c";
          ctx.beginPath();
          ctx.roundRect(obj.x - 10, obj.y - 15, 20, 26, 8);
          ctx.fill();
          ctx.strokeStyle = isZero ? "#6ce5f5" : "#d99b66";
          ctx.lineWidth = 2;
          ctx.stroke();

          ctx.fillStyle = "#5ce0d8";
          ctx.fillRect(obj.x - 6, obj.y - 5, 12, 4);
        }

        if (obj.kind === "obstacle") {
          ctx.fillStyle = "#3b2328";
          ctx.beginPath();
          ctx.arc(obj.x, obj.y, obj.radius, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = "#ff6b57";
          ctx.lineWidth = 2.5;
          ctx.stroke();
        }
      }
    },
  };
})();
