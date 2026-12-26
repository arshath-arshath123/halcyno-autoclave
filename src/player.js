"use strict";

(() => {
  const PLAYABLE_BOUNDS = {
    minX: 205,
    maxX: 1035,
    minY: 420,
    maxY: 675,
  };

  function createInputState() {
    const keys = new Set();

    window.addEventListener("keydown", (e) => {
      const code = e.code;
      if (
        code === "ArrowUp" ||
        code === "ArrowDown" ||
        code === "ArrowLeft" ||
        code === "ArrowRight" ||
        code === "Space"
      ) {
        e.preventDefault();
      }
      keys.add(code);
    });

    window.addEventListener("keyup", (e) => {
      keys.delete(e.code);
    });

    window.addEventListener("blur", () => {
      keys.clear();
    });

    return keys;
  }

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  window.HalcyonPlayer = {
    create() {
      return {
        x: 340,
        y: 470,
        vx: 0,
        vy: 0,
        speed: 220,
        facing: 1, // 1 = right, -1 = left
        state: "idle", // "idle" | "walking" | "interacting" | "operating"
        animTime: 0,
        actionTimer: 0,
        keys: createInputState(),
      };
    },

    update(player, dt, frictionMode) {
      player.animTime += dt;
      const isZeroFriction = frictionMode === "zero";

      const keys = player.keys;
      const moveLeft = keys.has("KeyA") || keys.has("ArrowLeft");
      const moveRight = keys.has("KeyD") || keys.has("ArrowRight");
      const moveUp = keys.has("KeyW") || keys.has("ArrowUp");
      const moveDown = keys.has("KeyS") || keys.has("ArrowDown");

      const interactPressed = keys.has("KeyE") || keys.has("Space");
      const operatePressed = keys.has("KeyF") || keys.has("ShiftLeft") || keys.has("ShiftRight");

      let dx = (moveRight ? 1 : 0) - (moveLeft ? 1 : 0);
      let dy = (moveDown ? 1 : 0) - (moveUp ? 1 : 0);

      if (dx !== 0 && dy !== 0) {
        const inv = 1 / Math.SQRT2;
        dx *= inv;
        dy *= inv;
      }

      if (operatePressed) {
        player.state = "operating";
        player.vx = 0;
        player.vy = 0;
      } else if (interactPressed) {
        player.state = "interacting";
        player.actionTimer = 0.28;
        player.vx = 0;
        player.vy = 0;
      } else if (player.actionTimer > 0) {
        player.actionTimer = Math.max(0, player.actionTimer - dt);
        player.state = "interacting";
        player.vx = 0;
        player.vy = 0;
      } else if (dx !== 0 || dy !== 0) {
        player.state = "walking";
        if (isZeroFriction) {
          const accel = 460;
          const maxSpeed = 290;
          player.vx = clamp(player.vx + dx * accel * dt, -maxSpeed, maxSpeed);
          player.vy = clamp(player.vy + dy * accel * dt, -maxSpeed, maxSpeed);
        } else {
          const controlledSpeed = 175;
          player.vx = dx * controlledSpeed;
          player.vy = dy * controlledSpeed;
        }
        if (dx !== 0) {
          player.facing = dx > 0 ? 1 : -1;
        }
      } else {
        if (isZeroFriction) {
          // Slide freely with very low damping
          const damping = Math.exp(-0.85 * dt);
          player.vx *= damping;
          player.vy *= damping;
          if (Math.hypot(player.vx, player.vy) < 8) {
            player.vx = 0;
            player.vy = 0;
            player.state = "idle";
          } else {
            player.state = "walking";
          }
        } else {
          player.state = "idle";
          player.vx = 0;
          player.vy = 0;
        }
      }

      player.x = clamp(player.x + player.vx * dt, PLAYABLE_BOUNDS.minX, PLAYABLE_BOUNDS.maxX);
      player.y = clamp(player.y + player.vy * dt, PLAYABLE_BOUNDS.minY, PLAYABLE_BOUNDS.maxY);
    },

    render(ctx, player) {
      const t = player.animTime;
      const isWalking = player.state === "walking";
      const isInteracting = player.state === "interacting";
      const isOperating = player.state === "operating";

      const bob = isWalking
        ? Math.abs(Math.sin(t * 11)) * -4
        : isOperating
          ? Math.sin(t * 14) * 1.5
          : Math.sin(t * 2.6) * 1.5;

      const stride = isWalking ? Math.sin(t * 11) * 7 : 0;
      const armReach = isInteracting ? 12 : isOperating ? 9 + Math.sin(t * 16) * 3 : 0;

      ctx.save();
      ctx.translate(player.x, player.y);

      // Ground shadow
      ctx.fillStyle = "rgba(6, 12, 18, 0.45)";
      ctx.beginPath();
      ctx.ellipse(0, 2, 16, 6, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.scale(player.facing, 1);
      ctx.translate(0, bob);

      // Back leg
      ctx.strokeStyle = "#22303c";
      ctx.lineWidth = 6;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-4, -16);
      ctx.lineTo(-4 - stride, -2);
      ctx.stroke();

      // Front leg
      ctx.strokeStyle = "#314454";
      ctx.beginPath();
      ctx.moveTo(4, -16);
      ctx.lineTo(4 + stride, -2);
      ctx.stroke();

      // Torso (sealed coastal technician suit)
      ctx.fillStyle = "#d97b38";
      ctx.beginPath();
      ctx.roundRect(-11, -40, 22, 25, 6);
      ctx.fill();

      // Suit chest harness
      ctx.fillStyle = "#2c3945";
      ctx.fillRect(-10, -33, 20, 6);

      // Helmet / Head
      ctx.fillStyle = "#dce6ee";
      ctx.beginPath();
      ctx.arc(0, -49, 10, 0, Math.PI * 2);
      ctx.fill();

      // Glowing visor
      ctx.fillStyle = isOperating ? "#ffb347" : "#6ce5f5";
      ctx.beginPath();
      ctx.roundRect(2, -53, 8, 6, 3);
      ctx.fill();

      // Front arm
      ctx.strokeStyle = "#e8924f";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(4, -34);
      if (isInteracting || isOperating) {
        ctx.lineTo(10 + armReach, -30 + (isOperating ? Math.cos(t * 16) * 3 : -2));
      } else {
        ctx.lineTo(4 - stride * 0.7, -20);
      }
      ctx.stroke();

      ctx.restore();
    },
  };
})();
