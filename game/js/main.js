// main.js — wires everything together: the fixed-step loop, the human
// player's passing and shooting, switching control to the ball, and the
// small debug hooks the screenshot and test scripts drive.

import { PITCH, PHYSICS } from './constants.js';
import { createSoundEngine } from './audio.js';
import { createInput } from './input.js';
import { createMatch, startMatch, restartMatch, updateMatch, recordShot, recordPass, switchControlToNearest } from './match.js';
import { kickBall, ballSpeed } from './ball.js';
import { movePlayerByInput, nearestTeammateInDirection, allPlayers } from './players.js';
import { updateAiPlayer, chooseReceiverAfterPass } from './ai.js';
import { renderGame } from './render.js';

const canvas = document.getElementById('pitch');
const ctx = canvas.getContext('2d');
const sound = createSoundEngine();
const input = createInput(canvas);
const match = createMatch();

let lastTime = 0;
let paused = false;
let accumulated = 0;
const STEP_SECONDS = 1 / 60;

function humanPass() {
  const player = match.controlled;
  if (!player.hasBall) return;
  const teammates = match.squads.home;
  const goalX = PITCH.width - PITCH.margin;
  const target = nearestTeammateInDirection(player, teammates, goalX - player.x, (PITCH.height / 2 - player.y) * 0.4);
  if (!target) return;
  kickBall(match.ball, target.x - player.x, target.y - player.y, PHYSICS.passPower, 0.7, player);
  player.hasBall = false;
  player.kickCooldown = 16;
  recordPass(match, 'home');
  sound.playKickSound(false);
  const receiver = chooseReceiverAfterPass(player, teammates, match.ball);
  if (receiver) match.controlled = receiver;
}

function humanThroughBall() {
  const player = match.controlled;
  if (!player.hasBall) return;
  const goalX = PITCH.width - PITCH.margin;
  const aheadX = player.x + 150;
  const aheadY = player.y + (player.facingY * 90);
  kickBall(match.ball, aheadX - player.x, aheadY - player.y, PHYSICS.passPower * 1.5, 1.2, player);
  player.hasBall = false;
  player.kickCooldown = 16;
  recordPass(match, 'home');
  sound.playKickSound(false);
  switchControlToNearest(match);
}

function humanShoot(targetX, targetY) {
  const player = match.controlled;
  if (!player.hasBall) return;
  const goalX = PITCH.width - PITCH.margin;
  const goalY = targetY !== undefined ? targetY : PITCH.height / 2;
  const aimX = targetX !== undefined ? targetX : goalX;
  const distance = Math.hypot(goalX - player.x, PITCH.height / 2 - player.y);
  const hard = distance < 300;
  kickBall(match.ball, aimX - player.x, goalY - player.y, hard ? PHYSICS.shootPower : PHYSICS.shootPower * 0.85, hard ? 6 : 3, player);
  player.hasBall = false;
  player.kickCooldown = 24;
  recordShot(match, 'home');
  sound.playKickSound(true);
}

function humanShootAtMouse(point) {
  const player = match.controlled;
  if (!player.hasBall) return;
  humanShoot(point.x, point.y);
}

function stepGame(deltaSeconds) {
  if (match.phase === 'playing') {
    // The human player runs on the keys; the other nine run on their AI.
    const controlled = match.controlled;
    const direction = input.moveDirection();
    movePlayerByInput(controlled, direction, input.isSprinting());
    if (input.wantsPass()) humanPass();
    if (input.wantsThroughBall()) humanThroughBall();
    if (input.wantsShoot()) humanShoot();
    const click = input.consumeClick();
    if (click) humanShootAtMouse(click);
    if (input.wantsSwitch()) switchControlToNearest(match);

    for (const player of allPlayers(match.squads)) {
      if (player === controlled) continue;
      const action = updateAiPlayer(player, match.squads, match.ball, match.random, false);
      if (action === 'shoot') {
        recordShot(match, player.team);
        sound.playKickSound(true);
      }
      if (action === 'pass') {
        recordPass(match, player.team);
        sound.playKickSound(false);
      }
    }

    // If the ball runs loose, control jumps to the closest Fox.
    if (!match.controlled.hasBall && ballSpeed(match.ball) < 2) {
      const nearest = match.squads.home.reduce((best, p) => {
        if (p.role === 'goalkeeper') return best;
        const d = Math.hypot(p.x - match.ball.x, p.y - match.ball.y);
        const bd = Math.hypot(best.x - match.ball.x, best.y - match.ball.y);
        return d < bd ? p : best;
      }, match.squads.home[3]);
      if (nearest) match.controlled = nearest;
    }
  }

  if (input.wantsPause() && (match.phase === 'playing' || paused)) {
    paused = !paused;
  }
  if (input.wantsStart()) {
    sound.unlock();
    sound.startCrowdMurmur();
    if (match.phase === 'title') startMatch(match);
    else if (match.phase === 'fulltime') restartMatch(match);
  }

  updateMatch(match, deltaSeconds, sound);
}

function frame(timestamp) {
  requestAnimationFrame(frame);
  if (!lastTime) lastTime = timestamp;
  const elapsed = Math.min((timestamp - lastTime) / 1000, 0.1);
  lastTime = timestamp;
  if (!paused) {
    accumulated += elapsed;
    let steps = 0;
    while (accumulated >= STEP_SECONDS && steps < 5) {
      stepGame(STEP_SECONDS);
      accumulated -= STEP_SECONDS;
      steps += 1;
    }
  }
  renderGame(ctx, match, timestamp / 1000);
}

// Screenshot and test hooks: they only set up states the game itself
// renders — a goal celebration, a duel, or the full-time screen.
function demoScene(scene) {
  if (scene === 'kickoff') {
    startMatch(match);
    match.phase = 'playing';
  } else if (scene === 'goal') {
    startMatch(match);
    match.scoreHome = 1;
    match.scoreAway = 0;
    match.phase = 'goal';
    match.goalMessage = 'GOOOAL! EMBER FOXES!';
    match.lastGoalTeam = 'home';
    match.goalFlash = 0.8;
    match.celebration = 3.0;
    match.crowdExcitement = 1;
    match.ball.x = PITCH.width - PITCH.margin - 8;
    match.ball.y = PITCH.height / 2;
    match.squads.home[4].x = PITCH.width - 220;
    match.squads.home[4].y = PITCH.height / 2 - 20;
  } else if (scene === 'duel') {
    startMatch(match);
    match.phase = 'playing';
    match.ball.x = PITCH.width / 2 + 60;
    match.ball.y = PITCH.height / 2 - 30;
    match.squads.home[3].x = PITCH.width / 2 + 20;
    match.squads.home[3].y = PITCH.height / 2 - 10;
    match.squads.home[3].hasBall = true;
    match.controlled = match.squads.home[3];
    match.squads.away[3].x = PITCH.width / 2 + 95;
    match.squads.away[3].y = PITCH.height / 2 - 40;
    match.clock = 74;
  } else if (scene === 'final') {
    startMatch(match);
    match.scoreHome = 2;
    match.scoreAway = 1;
    match.shotsHome = 9;
    match.shotsAway = 6;
    match.passesHome = 31;
    match.passesAway = 24;
    match.clock = 0;
    match.phase = 'fulltime';
  }
  return {
    phase: match.phase,
    scoreHome: match.scoreHome,
    scoreAway: match.scoreAway,
    clock: match.clock,
  };
}

window.__emberCup = {
  match,
  demoScene,
  startMatch: () => startMatch(match),
  state: () => ({
    phase: match.phase,
    scoreHome: match.scoreHome,
    scoreAway: match.scoreAway,
    clock: match.clock,
    ballX: match.ball.x,
    ballY: match.ball.y,
    controlledNumber: match.controlled.number,
  }),
};

requestAnimationFrame(frame);
