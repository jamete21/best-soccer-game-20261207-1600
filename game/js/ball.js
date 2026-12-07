// ball.js — the ball: its position, its velocity, its height in the air,
// and how it bounces off the posts, the crossbar line and the pitch edges.

import { PITCH, PHYSICS } from './constants.js';

export function createBall() {
  return {
    x: PITCH.width / 2,
    y: PITCH.height / 2,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    radius: PHYSICS.ballRadius,
    spin: 0,
    lastTouch: null,
  };
}

export function resetBallToCentre(ball) {
  ball.x = PITCH.width / 2;
  ball.y = PITCH.height / 2;
  ball.z = 0;
  ball.vx = 0;
  ball.vy = 0;
  ball.vz = 0;
  ball.lastTouch = null;
}

export function kickBall(ball, directionX, directionY, power, lift, kicker) {
  const length = Math.hypot(directionX, directionY) || 1;
  ball.vx = (directionX / length) * power;
  ball.vy = (directionY / length) * power;
  ball.vz = lift;
  ball.lastTouch = kicker;
}

// Gravity pulls a lofted ball back down; the bounce keeps some of its lift.
export function updateBall(ball) {
  ball.x += ball.vx;
  ball.y += ball.vy;
  ball.z += ball.vz;
  if (ball.z > 0 || ball.vz !== 0) {
    ball.vz -= 0.35;
    if (ball.z <= 0) {
      ball.z = 0;
      ball.vz = -ball.vz * 0.45;
      if (Math.abs(ball.vz) < 0.8) ball.vz = 0;
    }
  }
  ball.vx *= PHYSICS.ballFriction;
  ball.vy *= PHYSICS.ballFriction;
  if (Math.abs(ball.vx) < 0.05) ball.vx = 0;
  if (Math.abs(ball.vy) < 0.05) ball.vy = 0;
  ball.spin += Math.hypot(ball.vx, ball.vy) * 0.06;

  const top = PITCH.margin;
  const bottom = PITCH.height - PITCH.margin;
  const left = PITCH.margin;
  const right = PITCH.width - PITCH.margin;
  const goalTop = PITCH.height / 2 - PITCH.goalHeight / 2;
  const goalBottom = PITCH.height / 2 + PITCH.goalHeight / 2;

  // Top and bottom touchlines always bounce the ball back in.
  if (ball.y - ball.radius < top) {
    ball.y = top + ball.radius;
    ball.vy = Math.abs(ball.vy) * PHYSICS.ballBounce;
  }
  if (ball.y + ball.radius > bottom) {
    ball.y = bottom - ball.radius;
    ball.vy = -Math.abs(ball.vy) * PHYSICS.ballBounce;
  }

  // Goal lines: the ball only crosses inside the mouth of a goal.
  const inGoalMouth = ball.y > goalTop && ball.y < goalBottom;
  if (ball.x - ball.radius < left && !inGoalMouth) {
    ball.x = left + ball.radius;
    ball.vx = Math.abs(ball.vx) * PHYSICS.ballBounce;
  }
  if (ball.x + ball.radius > right && !inGoalMouth) {
    ball.x = right - ball.radius;
    ball.vx = -Math.abs(ball.vx) * PHYSICS.ballBounce;
  }

  // The back of each net stops the ball once it has crossed the line.
  const netDepth = PITCH.goalWidth + 6;
  if (ball.x < left - netDepth) {
    ball.x = left - netDepth;
    ball.vx = Math.abs(ball.vx) * 0.3;
  }
  if (ball.x > right + netDepth) {
    ball.x = right + netDepth;
    ball.vx = -Math.abs(ball.vx) * 0.3;
  }
}

export function ballSpeed(ball) {
  return Math.hypot(ball.vx, ball.vy);
}

export function isBallInLeftGoal(ball) {
  return ball.x < PITCH.margin - 2;
}

export function isBallInRightGoal(ball) {
  return ball.x > PITCH.width - PITCH.margin + 2;
}
