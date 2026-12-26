"use strict";

(() => {
  const LOGICAL_WIDTH = 1280;
  const LOGICAL_HEIGHT = 720;
  const MAX_DT = 0.05;

  const canvas = document.getElementById("game-canvas");
  if (!(canvas instanceof HTMLCanvasElement)) {
    throw new Error("Missing #game-canvas element.");
  }

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Failed to acquire 2D rendering context.");
  }

  const state = {
    elapsed: 0,
    frameCount: 0,
    lastTimestamp: 0,
    fps: 0,
    dpr: 1,
    frictionTransition: 0,
    frictionConsole: { x: 255, y: 428, highlighted: false },
    fxParticles: [],
    prevPressureStatus: "safe",
    prevGameStatus: "playing",
    objects: window.HalcyonObjects.create(),
    eddies: window.HalcyonEddies.create(1),
    env: window.HalcyonEnvironment.create(),
    autoclave: window.HalcyonAutoclave.create(),
    player: window.HalcyonPlayer.create(),
    game: window.HalcyonGameState.create(),
  };

  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    state.dpr = dpr;

    canvas.width = Math.round(LOGICAL_WIDTH * dpr);
    canvas.height = Math.round(LOGICAL_HEIGHT * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function getNearestValve(player, machine, maxDist) {
    let best = null;
    let bestDist = maxDist;
    for (const valve of machine.valves) {
      const dx = player.x - valve.x;
      const dy = player.y - valve.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= bestDist) {
        best = valve;
        bestDist = dist;
      }
    }
    return best;
  }

  function spawnFxBurst(x, y, color, count) {
    for (let i = 0; i < count; i += 1) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const speed = 35 + Math.random() * 75;
      state.fxParticles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 20,
        radius: 3 + Math.random() * 5,
        life: 1.0,
        color,
      });
    }
  }

  function toggleValve(valve) {
    if (!valve) {
      return;
    }
    const prevStep = state.game.cycleStep;
    window.HalcyonGameState.setValveState(
      state.game,
      state.autoclave,
      valve.id,
      !valve.open
    );
    window.HalcyonGameState.onValveActivated(state.game, state.autoclave, valve.id);
    // Valve activation & pressure-release FX
    window.HalcyonAudio.playValve();
    spawnFxBurst(valve.x, valve.y - 6, "#6ce5f5", 10);
    if (prevStep > 0 && state.game.cycleStep === 0 && state.game.machineCondition < 100) {
      // Pressure-release vent burst from central exhaust
      window.HalcyonAudio.playSteamRelease();
      spawnFxBurst(state.autoclave.cx, state.autoclave.cy - 115, "#ff8b73", 14);
    }
    state.player.state = "interacting";
    state.player.actionTimer = 0.28;
  }

  function toggleTray(tray) {
    if (!tray || tray.loaded) {
      return;
    }
    tray.loaded = true;
    state.player.state = "interacting";
    state.player.actionTimer = 0.28;
    state.game.cycleFeedback = {
      text: `${tray.label} LOADED INTO AUTOCLAVE`,
      color: "#6ce5f5",
      timer: 2.0,
    };
  }

  function getNearestTray(player, machine, maxDist) {
    let best = null;
    let bestDist = maxDist;
    for (const tray of machine.trays) {
      const tx = tray.x + tray.w / 2;
      const ty = tray.y + tray.h / 2;
      const dist = Math.hypot(player.x - tx, player.y - ty);
      if (dist <= bestDist) {
        best = tray;
        bestDist = dist;
      }
    }
    return best;
  }

  function switchFrictionMode() {
    window.HalcyonGameState.toggleFrictionMode(state.game);
    state.frictionTransition = 1.0;
    state.player.state = "interacting";
    state.player.actionTimer = 0.28;
    const isZero = state.game.roomFrictionMode === "zero";
    state.game.cycleFeedback = {
      text: isZero ? "ZERO-FRICTION MODE ENGAGED" : "HIGH-FRICTION MODE ENGAGED",
      color: isZero ? "#6ce5f5" : "#f0a848",
      timer: 1.8,
    };
  }

  function restartToLevel1() {
    window.HalcyonGameState.reset(state.game, state.player, state.autoclave, 1);
    window.HalcyonAutoclave.configureForLevel(state.autoclave, 1);
    state.objects = window.HalcyonObjects.createForLevel(1);
    state.eddies = window.HalcyonEddies.create(1);
    state.prevPressureStatus = "safe";
    state.prevGameStatus = "playing";
  }

  window.addEventListener("keydown", (e) => {
    if (e.repeat) {
      return;
    }
    if (e.code === "KeyR" && state.game.gameStatus !== "playing") {
      restartToLevel1();
      return;
    }
    if (e.code === "KeyN" && state.game.gameStatus === "won" && state.game.level === 1) {
      window.HalcyonGameState.reset(state.game, state.player, state.autoclave, 2);
      window.HalcyonAutoclave.configureForLevel(state.autoclave, 2);
      state.objects = window.HalcyonObjects.createForLevel(2);
      state.eddies = window.HalcyonEddies.create(2);
      return;
    }
    if (e.code === "KeyQ") {
      switchFrictionMode();
      return;
    }
    if (e.code === "KeyE" || e.code === "Space") {
      if (state.frictionConsole.highlighted) {
        switchFrictionMode();
        return;
      }
      const nearestTray = getNearestTray(state.player, state.autoclave, 85);
      if (nearestTray && !nearestTray.loaded) {
        toggleTray(nearestTray);
        return;
      }
      const nearest = getNearestValve(state.player, state.autoclave, 85);
      if (nearest) {
        toggleValve(nearest);
      }
    }
  });

  canvas.addEventListener("click", (e) => {
    const rect = canvas.getBoundingClientRect();
    const lx = ((e.clientX - rect.left) / rect.width) * LOGICAL_WIDTH;
    const ly = ((e.clientY - rect.top) / rect.height) * LOGICAL_HEIGHT;

    if (state.game.gameStatus !== "playing") {
      // Clickable Restart button on Victory / Game-Over overlay
      if (
        lx >= LOGICAL_WIDTH / 2 - 90 &&
        lx <= LOGICAL_WIDTH / 2 + 90 &&
        ly >= LOGICAL_HEIGHT / 2 + 46 &&
        ly <= LOGICAL_HEIGHT / 2 + 86
      ) {
        restartToLevel1();
      }
      return;
    }

    if (Math.hypot(lx - state.frictionConsole.x, ly - state.frictionConsole.y) <= 28) {
      switchFrictionMode();
      return;
    }

    for (const tray of state.autoclave.trays) {
      if (lx >= tray.x && lx <= tray.x + tray.w && ly >= tray.y && ly <= tray.y + tray.h) {
        toggleTray(tray);
        return;
      }
    }

    for (const valve of state.autoclave.valves) {
      if (Math.hypot(lx - valve.x, ly - valve.y) <= 32) {
        toggleValve(valve);
        break;
      }
    }
  });

  function update(dt) {
    state.elapsed += dt;
    state.frameCount += 1;
    if (dt > 0) {
      state.fps = Math.round(1 / dt);
    }
    window.HalcyonEnvironment.update(state.env, dt);
    window.HalcyonAutoclave.update(state.autoclave, dt);
    window.HalcyonPlayer.update(state.player, dt, state.game.roomFrictionMode);

    if (state.frictionTransition > 0) {
      state.frictionTransition = Math.max(0, state.frictionTransition - dt * 2.2);
    }

    state.frictionConsole.highlighted =
      Math.hypot(state.player.x - state.frictionConsole.x, state.player.y - state.frictionConsole.y) <= 75;

    window.HalcyonObjects.update(
      state.objects,
      state.player,
      dt,
      state.game.roomFrictionMode
    );
    window.HalcyonEddies.update(
      state.eddies,
      state.player,
      state.objects,
      dt,
      state.game.roomFrictionMode
    );

    const nearest = getNearestValve(state.player, state.autoclave, 85);
    for (const valve of state.autoclave.valves) {
      valve.highlighted = valve === nearest;
    }

    window.HalcyonGameState.update(state.game, state.player, state.autoclave, dt);

    if (state.game.pressureStatus === "high" && state.prevPressureStatus !== "high") {
      window.HalcyonAudio.playPressureWarning();
    }
    state.prevPressureStatus = state.game.pressureStatus;

    if (state.game.gameStatus === "won" && state.prevGameStatus === "playing") {
      window.HalcyonAudio.playLevelComplete();
    }
    state.prevGameStatus = state.game.gameStatus;

    for (let i = state.fxParticles.length - 1; i >= 0; i -= 1) {
      const p = state.fxParticles[i];
      p.life -= dt * 1.8;
      if (p.life <= 0) {
        state.fxParticles.splice(i, 1);
      } else {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
    }
  }

  function getTutorialHint(game, autoclave) {
    const trayA = autoclave.trays[0];
    if (!trayA.loaded) {
      if (state.elapsed < 5) {
        return {
          text: "TUTORIAL: Move with WASD / Arrows. Press [Q] to toggle Friction.",
          target: null,
        };
      }
      return {
        text: "TUTORIAL: Approach TRAY-A and press [E] (or Click) to load it.",
        target: { x: trayA.x + trayA.w / 2, y: trayA.y - 10 },
      };
    }

    if (game.completedCycles === 0) {
      const nextValveId = game.cycleSequence[game.cycleStep];
      const nextValve = autoclave.valves.find((v) => v.id === nextValveId);
      return {
        text: `TUTORIAL: Activate ${nextValveId.toUpperCase()} valve ([E] / Click) to circulate steam.`,
        target: nextValve ? { x: nextValve.x, y: nextValve.y - 58 } : null,
      };
    }

    return {
      text: "TUTORIAL: Keep Steam Pressure in the 45%–85% safe band to sterilize!",
      target: null,
    };
  }

  function render() {
    window.HalcyonEnvironment.render(
      ctx,
      state.env,
      LOGICAL_WIDTH,
      LOGICAL_HEIGHT,
      state.elapsed
    );
    window.HalcyonEddies.render(ctx, state.eddies, state.elapsed, state.autoclave.valves);
    window.HalcyonAutoclave.render(ctx, state.autoclave, state.elapsed, state.game.traySterilization);

    // Friction Control Console
    const fc = state.frictionConsole;
    const isZeroMode = state.game.roomFrictionMode === "zero";
    if (fc.highlighted) {
      ctx.strokeStyle = "rgba(108, 229, 245, 0.75)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(fc.x, fc.y, 24, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = "#2b3640";
    ctx.beginPath();
    ctx.roundRect(fc.x - 14, fc.y - 18, 28, 36, 5);
    ctx.fill();
    ctx.strokeStyle = isZeroMode ? "#6ce5f5" : "#f0a848";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = isZeroMode ? "#6ce5f5" : "#f0a848";
    ctx.beginPath();
    ctx.arc(fc.x, fc.y - 4, 6, 0, Math.PI * 2);
    ctx.fill();

    window.HalcyonObjects.render(ctx, state.objects, state.game.roomFrictionMode);

    window.HalcyonPlayer.render(ctx, state.player);

    // Valve activation & pressure-release FX particles
    for (const p of state.fxParticles) {
      ctx.globalAlpha = Math.max(0, p.life * 0.75);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius * (1.2 - p.life * 0.3), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Friction transition pulse overlay
    if (state.frictionTransition > 0) {
      ctx.fillStyle = isZeroMode
        ? `rgba(108, 229, 245, ${state.frictionTransition * 0.16})`
        : `rgba(240, 168, 72, ${state.frictionTransition * 0.16})`;
      ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
    }

    // Subtle HUD title & status in top-left
    ctx.fillStyle = "rgba(15, 24, 32, 0.55)";
    ctx.beginPath();
    ctx.roundRect(18, 16, 470, 44, 6);
    ctx.fill();

    ctx.fillStyle = "#e6eef6";
    ctx.font = "600 15px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("G1734: HALCYON AUTOCLAVE", 30, 32);

    ctx.fillStyle = "#94b4c4";
    ctx.font = "12px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
    const pressurePct = Math.round(state.game.pressureLevel * 100);
    const timeStr = Math.ceil(state.game.timer);
    const vL = state.game.valveStates.left ? "ON" : "OFF";
    const vR = state.game.valveStates.right ? "ON" : "OFF";
    ctx.fillText(
      `LVL ${state.game.level} | Time: ${timeStr}s | Score: ${state.game.score} | Valves L:${vL} R:${vR}`,
      30,
      48
    );

    if (state.game.cycleFeedback.timer > 0) {
      ctx.fillStyle = "rgba(15, 24, 32, 0.72)";
      ctx.beginPath();
      ctx.roundRect(LOGICAL_WIDTH / 2 - 220, 18, 440, 32, 6);
      ctx.fill();

      ctx.fillStyle = state.game.cycleFeedback.color;
      ctx.font = "600 13px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(state.game.cycleFeedback.text, LOGICAL_WIDTH / 2, 34);
    }

    // Visual Pressure Gauge in top-right HUD
    const gx = LOGICAL_WIDTH - 238;
    const gy = 16;
    const gw = 220;
    const gh = 44;
    ctx.fillStyle = "rgba(15, 24, 32, 0.55)";
    ctx.beginPath();
    ctx.roundRect(gx, gy, gw, gh, 6);
    ctx.fill();

    ctx.fillStyle = "#d8e6f0";
    ctx.font = "600 11px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
    ctx.textAlign = "left";
    ctx.fillText("STEAM PRESSURE", gx + 12, gy + 14);

    ctx.textAlign = "right";
    ctx.fillText(`${pressurePct}%`, gx + gw - 12, gy + 14);

    const barX = gx + 12;
    const barY = gy + 24;
    const barW = gw - 24;
    const barH = 10;

    ctx.fillStyle = "#1b2630";
    ctx.beginPath();
    ctx.roundRect(barX, barY, barW, barH, 4);
    ctx.fill();

    const p = state.game.pressureLevel;
    ctx.fillStyle = p > 0.85 ? "#ff6b57" : p >= 0.45 ? "#4fd18b" : "#5cb8e6";
    ctx.beginPath();
    ctx.roundRect(barX, barY, Math.max(4, barW * p), barH, 4);
    ctx.fill();

    // Optimal zone markers (45% - 85%)
    ctx.strokeStyle = "rgba(255, 255, 255, 0.5)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(barX + barW * 0.45, barY - 2);
    ctx.lineTo(barX + barW * 0.45, barY + barH + 2);
    ctx.moveTo(barX + barW * 0.85, barY - 2);
    ctx.lineTo(barX + barW * 0.85, barY + barH + 2);
    ctx.stroke();

    // Safe Pressure Band Warning / Status Pill
    const pStatus = state.game.pressureStatus;
    const warnText =
      pStatus === "high"
        ? "OVERPRESSURE! NO STERILIZATION"
        : pStatus === "low"
          ? "LOW PRESSURE! NO STERILIZATION"
          : "SAFE BAND: STERILIZING";
    const warnColor =
      pStatus === "high" ? "#ff6b57" : pStatus === "low" ? "#f0a848" : "#6ee7a8";

    ctx.fillStyle = "rgba(15, 24, 32, 0.65)";
    ctx.beginPath();
    ctx.roundRect(gx, gy + gh + 6, gw, 22, 5);
    ctx.fill();

    ctx.fillStyle = warnColor;
    ctx.font = "600 10px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
    ctx.textAlign = "center";
    ctx.fillText(warnText, gx + gw / 2, gy + gh + 17);

    // Room Friction Mode Pill (top-left below main HUD)
    const isZero = state.game.roomFrictionMode === "zero";
    ctx.fillStyle = "rgba(15, 24, 32, 0.65)";
    ctx.beginPath();
    ctx.roundRect(18, 66, 230, 24, 5);
    ctx.fill();

    ctx.fillStyle = isZero ? "#6ce5f5" : "#f0a848";
    ctx.font = "600 11px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
    ctx.textAlign = "left";
    ctx.fillText(
      isZero ? "FRICTION: ZERO [Q]" : "FRICTION: HIGH [Q]",
      30,
      78
    );

    // Level 1 Objective & Moon-Tide Status
    ctx.fillStyle = "rgba(15, 24, 32, 0.55)";
    ctx.beginPath();
    ctx.roundRect(18, LOGICAL_HEIGHT - 40, 560, 26, 5);
    ctx.fill();

    ctx.fillStyle = "#cfe0ec";
    ctx.font = "500 11px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
    ctx.textAlign = "left";
    const objText =
      state.game.level >= 2
        ? `LVL 2: Load TRAY-A & B [E] -> ${state.game.completedCycles}/2 Cycles -> Sterilize (Eddies: ACTIVE)`
        : "LVL 1: Load TRAY-A [E] -> Cycle Left->Right Valves -> Sterilize (Eddies: OFF)";
    ctx.fillText(objText, 28, LOGICAL_HEIGHT - 27);

    // Contextual Tutorial Guidance
    if (state.game.gameStatus === "playing") {
      const hint = getTutorialHint(state.game, state.autoclave);
      ctx.fillStyle = "rgba(15, 24, 32, 0.72)";
      ctx.beginPath();
      ctx.roundRect(LOGICAL_WIDTH - 498, LOGICAL_HEIGHT - 40, 480, 26, 5);
      ctx.fill();

      ctx.fillStyle = "#9ee8f5";
      ctx.font = "600 11px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
      ctx.textAlign = "right";
      ctx.fillText(hint.text, LOGICAL_WIDTH - 28, LOGICAL_HEIGHT - 27);

      if (hint.target) {
        const bobY = Math.sin(state.elapsed * 5) * 4;
        ctx.fillStyle = "#6ce5f5";
        ctx.beginPath();
        ctx.moveTo(hint.target.x, hint.target.y + bobY);
        ctx.lineTo(hint.target.x - 6, hint.target.y - 10 + bobY);
        ctx.lineTo(hint.target.x + 6, hint.target.y - 10 + bobY);
        ctx.closePath();
        ctx.fill();
      }
    } else {
      // Level 1 Completion / Result Overlay
      const isWin = state.game.gameStatus === "won";
      ctx.fillStyle = "rgba(10, 16, 22, 0.78)";
      ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

      ctx.fillStyle = "#17222c";
      ctx.beginPath();
      ctx.roundRect(LOGICAL_WIDTH / 2 - 240, LOGICAL_HEIGHT / 2 - 110, 480, 220, 12);
      ctx.fill();
      ctx.strokeStyle = isWin ? "#6ee7a8" : "#ff6b57";
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.fillStyle = isWin ? "#6ee7a8" : "#ff6b57";
      ctx.font = "700 24px system-ui, -apple-system, sans-serif";
      ctx.textAlign = "center";
      const titleText = isWin
        ? state.game.level >= 2
          ? "VICTORY — ALL LEVELS COMPLETE"
          : "LEVEL 1 COMPLETE"
        : "GAME OVER — AUTOCLAVE FAILURE";
      ctx.fillText(titleText, LOGICAL_WIDTH / 2, LOGICAL_HEIGHT / 2 - 60);

      ctx.fillStyle = "#d8e6f0";
      ctx.font = "15px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
      ctx.fillText(
        `Final Score: ${state.game.score}  |  Cycles: ${state.game.completedCycles}`,
        LOGICAL_WIDTH / 2,
        LOGICAL_HEIGHT / 2 - 12
      );
      ctx.fillText(
        `Time Left: ${Math.ceil(state.game.timer)}s  |  Condition: ${Math.round(state.game.machineCondition)}%`,
        LOGICAL_WIDTH / 2,
        LOGICAL_HEIGHT / 2 + 18
      );

      // Instant Restart Button
      ctx.fillStyle = "#243645";
      ctx.beginPath();
      ctx.roundRect(LOGICAL_WIDTH / 2 - 90, LOGICAL_HEIGHT / 2 + 46, 180, 40, 8);
      ctx.fill();
      ctx.strokeStyle = "#6ce5f5";
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = "#e6eef6";
      ctx.font = "600 13px system-ui, -apple-system, sans-serif";
      const btnText =
        isWin && state.game.level === 1 ? "[N] Level 2  |  Restart" : "Restart Game [R]";
      ctx.fillText(btnText, LOGICAL_WIDTH / 2, LOGICAL_HEIGHT / 2 + 66);
    }
  }

  function gameLoop(timestamp) {
    if (state.lastTimestamp === 0) {
      state.lastTimestamp = timestamp;
    }

    const rawDt = (timestamp - state.lastTimestamp) / 1000;
    const dt = Math.min(Math.max(rawDt, 0), MAX_DT);
    state.lastTimestamp = timestamp;

    update(dt);
    render();

    window.requestAnimationFrame(gameLoop);
  }

  window.addEventListener("resize", resizeCanvas);
  resizeCanvas();
  window.requestAnimationFrame(gameLoop);
})();
