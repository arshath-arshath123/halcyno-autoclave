"use strict";

(() => {
  const SAFE_PRESSURE_MIN = 0.45;
  const SAFE_PRESSURE_MAX = 0.85;

  const FRICTION_MULTIPLIERS = {
    high: 0.8,
    zero: 1.25,
  };

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function createGameState() {
    return {
      playerPosition: { x: 340, y: 470 },
      machineCondition: 100,
      valveStates: {
        left: true,
        right: false,
      },
      pressureLevel: 0.58,
      pressureStatus: "safe", // "low" | "safe" | "high"
      traySterilization: {
        trayA: 0,
        trayB: 0,
      },
      roomFrictionMode: "high", // "high" | "zero"
      moonTideEddiesActive: false,
      level: 1,
      timer: 120,
      score: 0,
      pressureScoreAccum: 0,
      gameStatus: "playing", // "playing" | "paused" | "won" | "lost"
      cycleSequence: ["left", "right"],
      cycleStep: 0,
      completedCycles: 0,
      cycleFeedback: {
        text: "CYCLE READY: ACTIVATE LEFT VALVE",
        color: "#94b4c4",
        timer: 3.0,
      },
    };
  }

  function syncPlayerPosition(gameState, player) {
    gameState.playerPosition.x = player.x;
    gameState.playerPosition.y = player.y;
  }

  function setValveState(gameState, machine, valveId, isOpen) {
    if (valveId !== "left" && valveId !== "right") {
      return;
    }
    gameState.valveStates[valveId] = Boolean(isOpen);
    const target = machine.valves.find((v) => v.id === valveId);
    if (target) {
      target.open = Boolean(isOpen);
    }
  }

  function setFrictionMode(gameState, mode) {
    if (Object.prototype.hasOwnProperty.call(FRICTION_MULTIPLIERS, mode)) {
      gameState.roomFrictionMode = mode;
    }
  }

  function toggleFrictionMode(gameState) {
    gameState.roomFrictionMode = gameState.roomFrictionMode === "high" ? "zero" : "high";
  }

  function getFrictionMultiplier(gameState) {
    return FRICTION_MULTIPLIERS[gameState.roomFrictionMode] || 1.0;
  }

  function updatePressureAndTrays(gameState, machine, dt) {
    const openCount =
      (gameState.valveStates.left ? 1 : 0) + (gameState.valveStates.right ? 1 : 0);

    // Pressure rises with active valves and bleeds when closed
    const pressureDelta = openCount > 0 ? openCount * 0.09 * dt : -0.06 * dt;
    gameState.pressureLevel = clamp(gameState.pressureLevel + pressureDelta, 0, 1);
    machine.pressure = gameState.pressureLevel;

    // Evaluate safe pressure band
    if (gameState.pressureLevel < SAFE_PRESSURE_MIN) {
      gameState.pressureStatus = "low";
    } else if (gameState.pressureLevel > SAFE_PRESSURE_MAX) {
      gameState.pressureStatus = "high";
    } else {
      gameState.pressureStatus = "safe";
    }

    // Sterilization progresses only when pressure is within the safe band
    // AND the valve cycle is functioning (at least 1 completed cycle or active step)
    const cycleActive = gameState.completedCycles > 0 || gameState.cycleStep > 0;
    if (gameState.pressureStatus === "safe" && cycleActive) {
      const rate = 0.06 * dt;
      let anyLoaded = false;
      for (const tray of machine.trays) {
        if (tray.loaded) {
          anyLoaded = true;
          gameState.traySterilization[tray.id] = clamp(
            gameState.traySterilization[tray.id] + rate,
            0,
            1
          );
        }
      }
      if (anyLoaded) {
        gameState.pressureScoreAccum += 5 * dt;
        if (gameState.pressureScoreAccum >= 1) {
          const pts = Math.floor(gameState.pressureScoreAccum);
          gameState.score += pts;
          gameState.pressureScoreAccum -= pts;
        }
      }
    }

    // Overpressure slowly degrades machine condition
    if (gameState.pressureStatus === "high") {
      gameState.machineCondition = clamp(gameState.machineCondition - 4 * dt, 0, 100);
    }
  }

  function updateTimerAndStatus(gameState, dt) {
    if (gameState.gameStatus !== "playing") {
      return;
    }

    gameState.timer = Math.max(0, gameState.timer - dt);

    const requiredCycles = gameState.level >= 2 ? 2 : 1;
    const allSterilized =
      gameState.completedCycles >= requiredCycles &&
      (gameState.level >= 2
        ? gameState.traySterilization.trayA >= 1 && gameState.traySterilization.trayB >= 1
        : gameState.traySterilization.trayA >= 1);

    if (allSterilized) {
      gameState.gameStatus = "won";
      gameState.score += Math.round(gameState.timer * 10);
    } else if (gameState.timer <= 0 || gameState.machineCondition <= 0) {
      gameState.gameStatus = "lost";
    }
  }

  function updateGameState(gameState, player, machine, dt) {
    syncPlayerPosition(gameState, player);
    if (gameState.cycleFeedback.timer > 0) {
      gameState.cycleFeedback.timer = Math.max(0, gameState.cycleFeedback.timer - dt);
    }
    if (gameState.gameStatus !== "playing") {
      return;
    }
    updatePressureAndTrays(gameState, machine, dt);
    updateTimerAndStatus(gameState, dt);
  }

  function onValveActivated(gameState, machine, valveId) {
    if (gameState.gameStatus !== "playing") {
      return;
    }

    const expected = gameState.cycleSequence[gameState.cycleStep];
    if (valveId === expected) {
      gameState.cycleStep += 1;
      if (gameState.cycleStep >= gameState.cycleSequence.length) {
        gameState.cycleStep = 0;
        gameState.completedCycles += 1;
        gameState.score += 100;
        gameState.traySterilization.trayA = clamp(gameState.traySterilization.trayA + 0.25, 0, 1);
        gameState.traySterilization.trayB = clamp(gameState.traySterilization.trayB + 0.25, 0, 1);
        gameState.cycleFeedback = {
          text: `CYCLE #${gameState.completedCycles} COMPLETE! STEAM CIRCULATING`,
          color: "#6ee7a8",
          timer: 2.6,
        };
      } else {
        gameState.cycleFeedback = {
          text: "STEP 1/2: LEFT VALVE OK -> ACTIVATE RIGHT",
          color: "#6ce5f5",
          timer: 2.6,
        };
      }
    } else {
      gameState.cycleStep = 0;
      gameState.pressureLevel = clamp(gameState.pressureLevel - 0.18, 0, 1);
      machine.pressure = gameState.pressureLevel;
      gameState.machineCondition = clamp(gameState.machineCondition - 5, 0, 100);
      gameState.cycleFeedback = {
        text: "SEQUENCE INTERRUPTED! START WITH LEFT VALVE",
        color: "#ff7666",
        timer: 2.6,
      };
    }
  }

  function resetGameState(gameState, player, machine, level) {
    const targetLevel = level || gameState.level || 1;
    const fresh = createGameState();
    fresh.level = targetLevel;
    fresh.moonTideEddiesActive = targetLevel >= 2;
    Object.assign(gameState, fresh);
    player.x = fresh.playerPosition.x;
    player.y = fresh.playerPosition.y;
    setValveState(gameState, machine, "left", fresh.valveStates.left);
    setValveState(gameState, machine, "right", fresh.valveStates.right);
    for (const tray of machine.trays) {
      tray.loaded = false;
    }
  }

  window.HalcyonGameState = {
    create: createGameState,
    update: updateGameState,
    setValveState,
    onValveActivated,
    setFrictionMode,
    toggleFrictionMode,
    getFrictionMultiplier,
    reset: resetGameState,
  };
})();
