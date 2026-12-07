// match.js — the match itself: kickoff, the running clock, goals, the
// celebration, and the full-time whistle with a result screen.

import { PITCH, MATCH_LENGTH_SECONDS, PAUSE_AFTER_GOAL } from './constants.js';
import { createBall, resetBallToCentre, updateBall, isBallInLeftGoal, isBallInRightGoal, ballSpeed } from './ball.js';
import { createSquads, resetSquadPositions, nearestPlayerToBall, allPlayers, tickKickCooldowns } from './players.js';
import { makeSeededRandom } from './rng.js';

export function createMatch() {
  const squads = createSquads();
  const ball = createBall();
  return {
    squads,
    ball,
    random: makeSeededRandom(20261207),
    phase: 'title',
    clock: MATCH_LENGTH_SECONDS,
    scoreHome: 0,
    scoreAway: 0,
    shotsHome: 0,
    shotsAway: 0,
    passesHome: 0,
    passesAway: 0,
    goalFlash: 0,
    lastGoalTeam: null,
    goalMessage: '',
    pauseTimer: 0,
    controlled: squads.home[3],
    celebration: 0,
    crowdExcitement: 0,
    matchNumber: 1,
  };
}

export function startMatch(match) {
  match.phase = 'playing';
  match.clock = MATCH_LENGTH_SECONDS;
  match.scoreHome = 0;
  match.scoreAway = 0;
  match.shotsHome = 0;
  match.shotsAway = 0;
  match.passesHome = 0;
  match.passesAway = 0;
  match.goalFlash = 0;
  match.lastGoalTeam = null;
  match.goalMessage = '';
  match.celebration = 0;
  match.crowdExcitement = 0;
  resetSquadPositions(match.squads);
  resetBallToCentre(match.ball);
  match.controlled = match.squads.home[3];
  match.random = makeSeededRandom(20261207 + match.matchNumber);
}

export function restartMatch(match) {
  match.matchNumber += 1;
  startMatch(match);
}

export function formatClock(seconds) {
  const remaining = Math.max(0, Math.ceil(seconds));
  const minutes = Math.floor(remaining / 60);
  const secs = remaining % 60;
  return `${minutes}:${String(secs).padStart(2, '0')}`;
}

export function formatElapsed(seconds) {
  const played = Math.max(0, MATCH_LENGTH_SECONDS - seconds);
  const minutes = Math.floor(played / 60);
  const secs = Math.floor(played % 60);
  return `${minutes}:${String(secs).padStart(2, '0')}`;
}

function awardGoal(match, team, sound) {
  if (team === 'home') match.scoreHome += 1;
  else match.scoreAway += 1;
  match.lastGoalTeam = team;
  match.goalFlash = 1;
  match.celebration = PAUSE_AFTER_GOAL;
  match.phase = 'goal';
  match.crowdExcitement = 1;
  match.goalMessage = team === 'home' ? 'GOOOAL! EMBER FOXES!' : 'GOAL — AZURE WAVES';
  if (sound) {
    sound.playCrowdCheer();
    sound.setCrowdExcitement(1);
  }
}

function resetAfterGoal(match) {
  resetSquadPositions(match.squads);
  resetBallToCentre(match.ball);
  const conceding = match.lastGoalTeam === 'home' ? match.squads.away : match.squads.home;
  match.controlled = conceding[3];
  match.phase = 'playing';
  match.goalFlash = 0;
  match.crowdExcitement = 0.25;
}

// The ball sticks to a player's boot when they run into it slowly.
export function trapBallIfClose(match) {
  const ball = match.ball;
  if (ballSpeed(ball) > 6.5 || ball.z > 14) return;
  for (const player of allPlayers(match.squads)) {
    if (player.kickCooldown > 0) continue;
    const distance = Math.hypot(player.x - ball.x, player.y - ball.y);
    if (distance < player.radius + ball.radius + 3) {
      ball.x = player.x + player.facingX * (player.radius + ball.radius - 2);
      ball.y = player.y + player.facingY * (player.radius + ball.radius - 2);
      ball.vx *= 0.4;
      ball.vy *= 0.4;
      player.hasBall = true;
      for (const other of allPlayers(match.squads)) {
        if (other !== player) other.hasBall = false;
      }
      return;
    }
  }
}

// A loose ball keeps rolling with whoever touches it first.
export function nudgeLooseBall(match) {
  const ball = match.ball;
  if (ball.z > 10) return;
  for (const player of allPlayers(match.squads)) {
    if (player.kickCooldown > 0) continue;
    const distance = Math.hypot(player.x - ball.x, player.y - ball.y);
    if (distance < player.radius + ball.radius) {
      const push = 1.6;
      const dx = (ball.x - player.x) / (distance || 1);
      const dy = (ball.y - player.y) / (distance || 1);
      ball.vx += dx * push;
      ball.vy += dy * push;
      if (ballSpeed(ball) < 1.2) player.hasBall = true;
    }
  }
}

// A defender who gets right up against the ball carrier can poke the ball
// loose. Without this, a player could stand on the ball forever.
export function attemptTackles(match) {
  const ball = match.ball;
  const carrier = allPlayers(match.squads).find((player) => player.hasBall);
  if (!carrier || carrier.kickCooldown > 0) return;
  for (const challenger of allPlayers(match.squads)) {
    if (challenger === carrier || challenger.team === carrier.team) continue;
    if (challenger.tackleCooldown > 0) continue;
    const distance = Math.hypot(challenger.x - carrier.x, challenger.y - carrier.y);
    if (distance < carrier.radius + 12) {
      const awayX = challenger.x - carrier.x;
      const awayY = challenger.y - carrier.y;
      const length = Math.hypot(awayX, awayY) || 1;
      const sideways = (match.random() - 0.5) * 2;
      ball.vx = (awayX / length) * 4.5 - (awayY / length) * sideways * 2;
      ball.vy = (awayY / length) * 4.5 + (awayX / length) * sideways * 2;
      ball.vz = 0.8;
      ball.lastTouch = challenger;
      carrier.hasBall = false;
      carrier.kickCooldown = 30;
      challenger.tackleCooldown = 75;
      challenger.kickCooldown = 12;
      return;
    }
  }
}

export function tickMatchClock(match, deltaSeconds, sound) {
  if (match.phase !== 'playing') return;
  match.clock -= deltaSeconds;
  if (match.clock <= 0) {
    match.clock = 0;
    match.phase = 'fulltime';
    match.crowdExcitement = 0.4;
    if (sound) {
      sound.playWhistleSound(3);
      sound.playFullTimeJingle();
    }
  }
}

export function updateMatch(match, deltaSeconds, sound) {
  if (match.phase === 'goal') {
    match.celebration -= deltaSeconds;
    match.goalFlash = Math.max(0, match.goalFlash - deltaSeconds * 0.4);
    match.crowdExcitement = Math.max(0.25, match.crowdExcitement - deltaSeconds * 0.25);
    if (match.celebration <= 0) resetAfterGoal(match);
    return;
  }
  if (match.phase !== 'playing') return;
  tickKickCooldowns(match.squads);
  updateBall(match.ball);
  attemptTackles(match);
  trapBallIfClose(match);
  nudgeLooseBall(match);

  if (isBallInLeftGoal(match.ball)) {
    awardGoal(match, 'away', sound);
    return;
  }
  if (isBallInRightGoal(match.ball)) {
    awardGoal(match, 'home', sound);
    return;
  }
  tickMatchClock(match, deltaSeconds, sound);
}

export function recordShot(match, team) {
  if (team === 'home') match.shotsHome += 1;
  else match.shotsAway += 1;
}

export function recordPass(match, team) {
  if (team === 'home') match.passesHome += 1;
  else match.passesAway += 1;
}

export function resultLine(match) {
  if (match.scoreHome > match.scoreAway) return 'EMBER FOXES WIN!';
  if (match.scoreAway > match.scoreHome) return 'AZURE WAVES WIN!';
  return 'IT IS A DRAW!';
}

export function switchControlToNearest(match) {
  const nearest = nearestPlayerToBall(match.squads.home, match.ball);
  if (nearest && nearest.role !== 'goalkeeper') match.controlled = nearest;
}
