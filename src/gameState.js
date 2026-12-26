"use strict";

(() => {
  const FRICTION_MULTIPLIERS = {
    dry: 1.0,
    wet: 0.82,
    eddy: 1.15,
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
      traySterilization: {
        trayA: 0,
        trayB: 0,
      },
      roomFrictionMode: "wet",
      timer: 120,
      score: 0,
      gameStatus: "playing", // "playing" | "paused" | "won" | "lost"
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

  function getFrictionMultiplier(gameState) {
    return FRICTION_MULTIPLIERS[gameState.roomFrictionMode] || 1.0;
  }

  function updatePressureAndTrays(gameState, machine, dt) {
    const openCount =
      (gameState.valveStates.left ? 1 : 0) + (gameState.valveStates.right ? 1 : 0);

    const targetPressure = openCount === 2 ? 0.88 : openCount === 1 ? 0.58 : 0.2;
    gameState.pressureLevel = clamp(
      gameState.pressureLevel + (targetPressure - gameState.pressureLevel) * Math.min(1, dt * 1.4),
      0,
      1
    );
    machine.pressure = gameState.pressureLevel;

    // Sterilization progresses when pressure is in optimal range (0.45..0.85)
    if (gameState.pressureLevel >= 0.45 && gameState.pressureLevel <= 0.85) {
      const rate = 0.04 * dt;
      gameState.traySterilization.trayA = clamp(gameState.traySterilization.trayA + rate, 0, 1);
      gameState.traySterilization.trayB = clamp(gameState.traySterilization.trayB + rate, 0, 1);
    }

    // Overpressure slowly degrades machine condition
    if (gameState.pressureLevel > 0.85) {
      gameState.machineCondition = clamp(gameState.machineCondition - 4 * dt, 0, 100);
    }
  }

  function updateTimerAndStatus(gameState, dt) {
    if (gameState.gameStatus !== "playing") {
      return;
    }

    gameState.timer = Math.max(0, gameState.timer - dt);

    const allSterilized =
      gameState.traySterilization.trayA >= 1 && gameState.traySterilization.trayB >= 1;

    if (allSterilized) {
      gameState.gameStatus = "won";
      gameState.score += Math.round(gameState.timer * 10);
    } else if (gameState.timer <= 0 || gameState.machineCondition <= 0) {
      gameState.gameStatus = "lost";
    }
  }

  function updateGameState(gameState, player, machine, dt) {
    syncPlayerPosition(gameState, player);
    if (gameState.gameStatus !== "playing") {
      return;
    }
    updatePressureAndTrays(gameState, machine, dt);
    updateTimerAndStatus(gameState, dt);
  }

  function resetGameState(gameState, player, machine) {
    const fresh = createGameState();
    Object.assign(gameState, fresh);
    player.x = fresh.playerPosition.x;
    player.y = fresh.playerPosition.y;
    setValveState(gameState, machine, "left", fresh.valveStates.left);
    setValveState(gameState, machine, "right", fresh.valveStates.right);
  }

  window.HalcyonGameState = {
    create: createGameState,
    update: updateGameState,
    setValveState,
    setFrictionMode,
    getFrictionMultiplier,
    reset: resetGameState,
  };
})();
