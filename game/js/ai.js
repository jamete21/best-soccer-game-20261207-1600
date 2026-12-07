// ai.js — the brains of the other nine players: the goalkeeper guards his
// line, defenders press the ball carrier, midfielders support, and strikers
// look for a shot. Teammates of the human player use the same brain.

import { PITCH, PHYSICS } from './constants.js';
import { movePlayerToward, nearestPlayerToBall, nearestTeammateInDirection, distanceBetween } from './players.js';
import { kickBall, ballSpeed } from './ball.js';

function goalCentreX(team) {
  return team === 'home' ? PITCH.margin : PITCH.width - PITCH.margin;
}

function opponentGoalX(team) {
  return team === 'home' ? PITCH.width - PITCH.margin : PITCH.margin;
}

function decideShot(player, ball, random) {
  const goalX = opponentGoalX(player.team);
  const goalY = PITCH.height / 2;
  const distance = Math.hypot(goalX - player.x, goalY - player.y);
  const aimY = goalY + (random() - 0.5) * 70;
  const hard = distance < 260;
  kickBall(ball, goalX - player.x, aimY - player.y, hard ? PHYSICS.shootPower : PHYSICS.shootPower * 0.82, hard ? 5.5 : 2.5, player);
  player.kickCooldown = 24;
  player.hasBall = false;
  return 'shoot';
}

function decidePass(player, ball, teammates, random) {
  const goalX = opponentGoalX(player.team);
  const directionX = goalX - player.x;
  const directionY = (PITCH.height / 2 - player.y) * 0.3 + (random() - 0.5) * 120;
  const target = nearestTeammateInDirection(player, teammates, directionX, directionY);
  if (!target) return false;
  kickBall(ball, target.x - player.x, target.y - player.y, PHYSICS.passPower, 0.6, player);
  player.kickCooldown = 18;
  player.hasBall = false;
  return true;
}

export function updateAiPlayer(player, squads, ball, random, isControlled) {
  if (isControlled) return null;
  const teammates = player.team === 'home' ? squads.home : squads.away;
  const opponents = player.team === 'home' ? squads.away : squads.home;
  const myGoalX = goalCentreX(player.team);
  const ballDistance = distanceBetween(player, ball);
  const opponentWithBall = nearestPlayerToBall(opponents, ball);

  // The goalkeeper shuffles along his line, tracking the ball's height.
  if (player.role === 'goalkeeper') {
    const guardX = myGoalX + (player.team === 'home' ? 26 : -26);
    const guardY = PITCH.height / 2 + (ball.y - PITCH.height / 2) * 0.42;
    if (ballDistance < 110 && ballSpeed(ball) > 2) {
      movePlayerToward(player, ball.x, ball.y, false);
    } else {
      movePlayerToward(player, guardX, guardY, false);
    }
    return null;
  }

  // Whoever has the ball decides: shoot close in, pass under pressure.
  if (player.hasBall) {
    const goalX = opponentGoalX(player.team);
    const distanceToGoal = Math.hypot(goalX - player.x, PITCH.height / 2 - player.y);
    const nearestOpponent = opponentWithBall ? distanceBetween(player, opponentWithBall) : 999;
    if (distanceToGoal < 240) return decideShot(player, ball, random);
    if (nearestOpponent < 55 && random() < 0.75) {
      if (decidePass(player, ball, teammates, random)) return 'pass';
    }
    if (random() < 0.06) {
      if (decidePass(player, ball, teammates, random)) return 'pass';
    }
    movePlayerToward(player, goalX, PITCH.height / 2 + (player.y - PITCH.height / 2) * 0.4, player.stamina > 45);
    return null;
  }

  // Pressing: the closest outfield player hunts the ball carrier.
  const closestMate = nearestPlayerToBall(teammates.filter((p) => p.role !== 'goalkeeper'), ball);
  if (closestMate === player) {
    const sprint = player.stamina > 30;
    movePlayerToward(player, ball.x, ball.y, sprint);
    return null;
  }

  // Everyone else holds a shape: stay goal-side, spread out, offer a lane.
  const shift = (ball.x - PITCH.width / 2) * 0.28;
  const laneShift = player.index % 2 === 0 ? -46 : 46;
  const supportX = player.homeX + shift;
  const supportY = player.homeY + (ball.y - PITCH.height / 2) * 0.22 + (player.role === 'striker' ? laneShift * 0.4 : 0);
  movePlayerToward(player, supportX, supportY, false);
  return null;
}

// When the human passes, the receiver becomes the next controlled player.
export function chooseReceiverAfterPass(passer, teammates, ball) {
  let best = null;
  let bestDistance = Infinity;
  for (const mate of teammates) {
    if (mate === passer || mate.role === 'goalkeeper') continue;
    const distance = distanceBetween(mate, ball);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = mate;
    }
  }
  return best;
}
