// players.js — the two squads: who they are, where they stand, how they run,
// and the stamina that makes sprinting a choice instead of a habit.

import { PITCH, PHYSICS, FORMATION_HOME, FORMATION_AWAY } from './constants.js';

const HOME_NUMBERS = [1, 4, 5, 8, 9];
const AWAY_NUMBERS = [1, 3, 6, 7, 10];
const HOME_NAMES = ['Riko', 'Danu', 'Bima', 'Seno', 'Arka'];
const AWAY_NAMES = ['Luka', 'Milo', 'Tomas', 'Ivan', 'Niko'];

function makePlayer(team, formationSpot, index, number, name) {
  const fieldWidth = PITCH.width - PITCH.margin * 2;
  const fieldHeight = PITCH.height - PITCH.margin * 2;
  return {
    team,
    role: formationSpot.role,
    number,
    name,
    homeX: PITCH.margin + formationSpot.x * fieldWidth,
    homeY: PITCH.margin + formationSpot.y * fieldHeight,
    x: PITCH.margin + formationSpot.x * fieldWidth,
    y: PITCH.margin + formationSpot.y * fieldHeight,
    vx: 0,
    vy: 0,
    radius: PHYSICS.playerRadius,
    stamina: PHYSICS.staminaMax,
    sprinting: false,
    facingX: team === 'home' ? 1 : -1,
    facingY: 0,
    hasBall: false,
    kickCooldown: 0,
    tackleCooldown: 0,
    index,
  };
}

export function createSquads() {
  const home = FORMATION_HOME.map((spot, i) => makePlayer('home', spot, i, HOME_NUMBERS[i], HOME_NAMES[i]));
  const away = FORMATION_AWAY.map((spot, i) => makePlayer('away', spot, i, AWAY_NUMBERS[i], AWAY_NAMES[i]));
  return { home, away };
}

export function allPlayers(squads) {
  return [...squads.home, ...squads.away];
}

export function resetSquadPositions(squads) {
  for (const player of allPlayers(squads)) {
    player.x = player.homeX;
    player.y = player.homeY;
    player.vx = 0;
    player.vy = 0;
    player.stamina = PHYSICS.staminaMax;
    player.hasBall = false;
    player.kickCooldown = 0;
    player.tackleCooldown = 0;
  }
}

export function nearestPlayerToBall(players, ball) {
  let best = null;
  let bestDistance = Infinity;
  for (const player of players) {
    const distance = Math.hypot(player.x - ball.x, player.y - ball.y);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = player;
    }
  }
  return best;
}

export function nearestTeammateInDirection(player, teammates, directionX, directionY) {
  let best = null;
  let bestScore = -Infinity;
  for (const mate of teammates) {
    if (mate === player) continue;
    const dx = mate.x - player.x;
    const dy = mate.y - player.y;
    const distance = Math.hypot(dx, dy);
    if (distance < 30) continue;
    const alignment = (dx * directionX + dy * directionY) / (distance || 1);
    const score = alignment * 100 - distance * 0.15;
    if (score > bestScore) {
      bestScore = score;
      best = mate;
    }
  }
  return best;
}

// Move a player toward a target point. Sprinting is faster but drains
// stamina; an empty tank forces a walk until it recovers a little.
export function movePlayerToward(player, targetX, targetY, sprint) {
  const dx = targetX - player.x;
  const dy = targetY - player.y;
  const distance = Math.hypot(dx, dy);
  if (distance < 2) {
    player.vx *= PHYSICS.playerFriction;
    player.vy *= PHYSICS.playerFriction;
    player.x += player.vx;
    player.y += player.vy;
    return;
  }
  const wantsSprint = sprint && player.stamina > 1;
  const speed = wantsSprint ? PHYSICS.sprintSpeed : PHYSICS.walkSpeed;
  const tired = player.stamina < 25 ? 0.82 : 1;
  player.sprinting = wantsSprint;
  if (wantsSprint) {
    player.stamina = Math.max(0, player.stamina - PHYSICS.sprintDrain);
  } else {
    player.stamina = Math.min(PHYSICS.staminaMax, player.stamina + PHYSICS.staminaRegen);
  }
  player.vx = (dx / distance) * speed * tired;
  player.vy = (dy / distance) * speed * tired;
  player.facingX = dx / distance;
  player.facingY = dy / distance;
  player.x += player.vx;
  player.y += player.vy;
  clampPlayerToPitch(player);
}

export function movePlayerByInput(player, direction, sprint) {
  if (direction.x === 0 && direction.y === 0) {
    player.vx *= PHYSICS.playerFriction;
    player.vy *= PHYSICS.playerFriction;
    player.x += player.vx;
    player.y += player.vy;
    player.sprinting = false;
    player.stamina = Math.min(PHYSICS.staminaMax, player.stamina + PHYSICS.staminaRegen);
    clampPlayerToPitch(player);
    return;
  }
  const wantsSprint = sprint && player.stamina > 1;
  const speed = wantsSprint ? PHYSICS.sprintSpeed : PHYSICS.walkSpeed;
  const tired = player.stamina < 25 ? 0.82 : 1;
  player.sprinting = wantsSprint;
  if (wantsSprint) {
    player.stamina = Math.max(0, player.stamina - PHYSICS.sprintDrain);
  } else {
    player.stamina = Math.min(PHYSICS.staminaMax, player.stamina + PHYSICS.staminaRegen);
  }
  player.vx = direction.x * speed * tired;
  player.vy = direction.y * speed * tired;
  player.facingX = direction.x;
  player.facingY = direction.y;
  player.x += player.vx;
  player.y += player.vy;
  clampPlayerToPitch(player);
}

export function clampPlayerToPitch(player) {
  const left = PITCH.margin + player.radius;
  const right = PITCH.width - PITCH.margin - player.radius;
  const top = PITCH.margin + player.radius;
  const bottom = PITCH.height - PITCH.margin - player.radius;
  if (player.x < left) player.x = left;
  if (player.x > right) player.x = right;
  if (player.y < top) player.y = top;
  if (player.y > bottom) player.y = bottom;
}

export function distanceBetween(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

// A player who has just kicked cannot trap the ball again right away,
// which stops the ball sticking to one boot forever.
export function tickKickCooldowns(squads) {
  for (const player of allPlayers(squads)) {
    if (player.kickCooldown > 0) player.kickCooldown -= 1;
    if (player.tackleCooldown > 0) player.tackleCooldown -= 1;
  }
}
