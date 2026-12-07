// render.js — everything the eye sees: the striped pitch with its markings,
// the two goals and nets, the stands full of fans, the players and the ball,
// the scoreboard, the clock, and the goal and full-time banners.

import { PITCH, TEAM_HOME, TEAM_AWAY, CROWD_COLORS } from './constants.js';
import { formatClock } from './match.js';

function drawCrowdStand(ctx, x, y, width, height, random, excitement, time) {
  ctx.fillStyle = '#233047';
  ctx.fillRect(x, y, width, height);
  const cols = Math.floor(width / 11);
  const rows = Math.floor(height / 11);
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const seed = row * 97 + col * 13;
      const color = CROWD_COLORS[seed % CROWD_COLORS.length];
      const jump = excitement > 0.5 ? Math.abs(Math.sin(time * 9 + seed)) * 5 * excitement : 0;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x + 6 + col * 11, y + 6 + row * 11 - jump, 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawPitchMarkings(ctx) {
  const left = PITCH.margin;
  const top = PITCH.margin;
  const right = PITCH.width - PITCH.margin;
  const bottom = PITCH.height - PITCH.margin;
  const midX = PITCH.width / 2;
  const midY = PITCH.height / 2;

  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = PITCH.lineWidth;
  ctx.strokeRect(left, top, right - left, bottom - top);

  ctx.beginPath();
  ctx.moveTo(midX, top);
  ctx.lineTo(midX, bottom);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(midX, midY, PITCH.centreRadius, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(midX, midY, 4, 0, Math.PI * 2);
  ctx.fill();

  for (const side of [0, 1]) {
    const boxX = side === 0 ? left : right - PITCH.boxWidth;
    const boxY = midY - PITCH.boxHeight / 2;
    ctx.strokeRect(boxX, boxY, PITCH.boxWidth, PITCH.boxHeight);
    const smallX = side === 0 ? left : right - 52;
    const smallY = midY - 88;
    ctx.strokeRect(smallX, smallY, 52, 176);
    const arcX = side === 0 ? left + PITCH.boxWidth : right - PITCH.boxWidth;
    ctx.beginPath();
    ctx.arc(arcX, midY, PITCH.arcRadius, side === 0 ? -Math.PI / 3 : Math.PI - Math.PI / 3, side === 0 ? Math.PI / 3 : Math.PI + Math.PI / 3);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(boxX + (side === 0 ? PITCH.boxWidth - 38 : 38), midY, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawGoal(ctx, side) {
  const midY = PITCH.height / 2;
  const goalTop = midY - PITCH.goalHeight / 2;
  const x = side === 'left' ? PITCH.margin - PITCH.goalWidth : PITCH.width - PITCH.margin;
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(x, goalTop, PITCH.goalWidth, PITCH.goalHeight);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4;
  ctx.strokeRect(x, goalTop, PITCH.goalWidth, PITCH.goalHeight);
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 5; i++) {
    ctx.beginPath();
    ctx.moveTo(x + (PITCH.goalWidth / 5) * i, goalTop);
    ctx.lineTo(x + (PITCH.goalWidth / 5) * i, goalTop + PITCH.goalHeight);
    ctx.stroke();
  }
  for (let i = 1; i < 8; i++) {
    ctx.beginPath();
    ctx.moveTo(x, goalTop + (PITCH.goalHeight / 8) * i);
    ctx.lineTo(x + PITCH.goalWidth, goalTop + (PITCH.goalHeight / 8) * i);
    ctx.stroke();
  }
}

function drawPlayer(ctx, player, team, isControlled, time) {
  const bob = player.sprinting ? Math.sin(time * 18 + player.index * 2) * 1.5 : 0;
  ctx.save();
  ctx.translate(player.x, player.y + bob * 0.3);

  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(0, player.radius - 2, player.radius, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  if (isControlled) {
    ctx.strokeStyle = '#ffd23f';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, player.radius + 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.moveTo(0, -player.radius - 16);
    ctx.lineTo(-6, -player.radius - 7);
    ctx.lineTo(6, -player.radius - 7);
    ctx.closePath();
    ctx.fill();
  }

  ctx.fillStyle = team.shirt;
  ctx.beginPath();
  ctx.arc(0, 0, player.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = team.trim;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#2b2118';
  ctx.beginPath();
  ctx.arc(0, -3, 5.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(player.number), 0, 2);

  // A thin stamina bar under the boots of a tired player.
  if (player.stamina < 55) {
    const width = 26;
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(-width / 2, player.radius + 4, width, 4);
    ctx.fillStyle = player.stamina < 25 ? '#ff5a3c' : '#ffd23f';
    ctx.fillRect(-width / 2, player.radius + 4, width * (player.stamina / 100), 4);
  }
  ctx.restore();
}

function drawBall(ctx, ball) {
  const shadowScale = 1 - Math.min(ball.z / 120, 0.6);
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + ball.radius, ball.radius * shadowScale, 4 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();

  const drawX = ball.x;
  const drawY = ball.y - ball.z;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(drawX, drawY, ball.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1c1c1c';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#1c1c1c';
  ctx.beginPath();
  ctx.arc(drawX, drawY, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.translate(drawX, drawY);
  ctx.rotate(ball.spin);
  for (let i = 0; i < 5; i++) {
    const angle = (i / 5) * Math.PI * 2;
    ctx.fillStyle = '#1c1c1c';
    ctx.beginPath();
    ctx.arc(Math.cos(angle) * 6.2, Math.sin(angle) * 6.2, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawScoreboard(ctx, match) {
  const boardX = PITCH.width / 2 - 190;
  const boardY = 4;
  ctx.fillStyle = 'rgba(10,16,32,0.92)';
  roundRect(ctx, boardX, boardY, 380, 34, 8);
  ctx.fill();
  ctx.strokeStyle = '#ffd23f';
  ctx.lineWidth = 2;
  roundRect(ctx, boardX, boardY, 380, 34, 8);
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 17px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const clockText = match.phase === 'fulltime' ? 'FULL TIME' : formatClock(match.clock);
  ctx.fillText(`${TEAM_HOME.short} ${match.scoreHome} — ${match.scoreAway} ${TEAM_AWAY.short}`, PITCH.width / 2 - 58, boardY + 18);
  ctx.fillStyle = '#ffd23f';
  ctx.fillText(clockText, PITCH.width / 2 + 128, boardY + 18);
}

function roundRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}

function drawGoalBanner(ctx, match, time) {
  const pulse = 1 + Math.sin(time * 6) * 0.04;
  ctx.save();
  ctx.translate(PITCH.width / 2, 190);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = 'rgba(10,16,32,0.88)';
  roundRect(ctx, -260, -42, 520, 84, 14);
  ctx.fill();
  ctx.strokeStyle = '#ffd23f';
  ctx.lineWidth = 3;
  roundRect(ctx, -260, -42, 520, 84, 14);
  ctx.stroke();
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 40px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(match.goalMessage, 0, -8);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 17px sans-serif';
  ctx.fillText(`${TEAM_HOME.short} ${match.scoreHome} — ${match.scoreAway} ${TEAM_AWAY.short}`, 0, 24);
  ctx.restore();
}

function drawTitleScreen(ctx, match) {
  ctx.fillStyle = 'rgba(6,10,22,0.72)';
  ctx.fillRect(0, 0, PITCH.width, PITCH.height);
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 54px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('EMBER CUP SOCCER', PITCH.width / 2, 190);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('Ember Foxes  vs  Azure Waves', PITCH.width / 2, 240);
  ctx.font = '18px sans-serif';
  ctx.fillStyle = '#cfe0ff';
  ctx.fillText('5 v 5  •  2-minute match  •  First whistle to full time', PITCH.width / 2, 278);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('Press ENTER to kick off', PITCH.width / 2, 340);
  ctx.font = '15px sans-serif';
  ctx.fillStyle = '#9fb4d8';
  ctx.fillText('Move: WASD / Arrows   •   Pass: J   •   Shoot: K   •   Through ball: L', PITCH.width / 2, 384);
  ctx.fillText('Sprint: Shift (drains stamina)   •   Shoot at mouse: Click   •   Switch player: Tab', PITCH.width / 2, 408);
  ctx.fillText('Pass to a teammate, sprint wide, shoot hard — a hard shot rises off the turf.', PITCH.width / 2, 440);
}

function drawFullTimeScreen(ctx, match) {
  ctx.fillStyle = 'rgba(6,10,22,0.78)';
  ctx.fillRect(0, 0, PITCH.width, PITCH.height);
  const winner = match.scoreHome > match.scoreAway ? TEAM_HOME : match.scoreAway > match.scoreHome ? TEAM_AWAY : null;
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 46px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('FULL TIME', PITCH.width / 2, 170);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText(`${TEAM_HOME.name} ${match.scoreHome} — ${match.scoreAway} ${TEAM_AWAY.name}`, PITCH.width / 2, 225);
  ctx.fillStyle = winner ? winner.shirt : '#cfe0ff';
  ctx.font = 'bold 24px sans-serif';
  const line = match.scoreHome > match.scoreAway ? 'EMBER FOXES WIN!' : match.scoreAway > match.scoreHome ? 'AZURE WAVES WIN!' : 'IT IS A DRAW!';
  ctx.fillText(line, PITCH.width / 2, 270);
  ctx.fillStyle = '#cfe0ff';
  ctx.font = '17px sans-serif';
  ctx.fillText(`Shots   ${match.shotsHome} — ${match.shotsAway}      Passes   ${match.passesHome} — ${match.passesAway}`, PITCH.width / 2, 312);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 19px sans-serif';
  ctx.fillText('Press ENTER for a rematch', PITCH.width / 2, 360);
}

export function renderGame(ctx, match, time) {
  const random = match.random;
  ctx.clearRect(0, 0, PITCH.width, PITCH.height);

  // The stadium bowl: stands on all four sides, crowd dots inside.
  ctx.fillStyle = '#1b2740';
  ctx.fillRect(0, 0, PITCH.width, PITCH.height);
  drawCrowdStand(ctx, 4, 4, PITCH.width - 8, 34, random, match.crowdExcitement, time);
  drawCrowdStand(ctx, 4, PITCH.height - 38, PITCH.width - 8, 34, random, match.crowdExcitement, time);
  drawCrowdStand(ctx, 4, 42, 34, PITCH.height - 84, random, match.crowdExcitement, time);
  drawCrowdStand(ctx, PITCH.width - 38, 42, 34, PITCH.height - 84, random, match.crowdExcitement, time);

  // Mown stripes across the grass.
  for (let stripe = 0; stripe < 8; stripe++) {
    ctx.fillStyle = stripe % 2 === 0 ? '#2f9e44' : '#2a8f3c';
    ctx.fillRect(PITCH.margin + stripe * ((PITCH.width - PITCH.margin * 2) / 8), PITCH.margin, (PITCH.width - PITCH.margin * 2) / 8, PITCH.height - PITCH.margin * 2);
  }

  drawPitchMarkings(ctx);
  drawGoal(ctx, 'left');
  drawGoal(ctx, 'right');

  // Players furthest up the pitch draw first so nearer ones overlap.
  const everyone = [...match.squads.home, ...match.squads.away].sort((a, b) => a.y - b.y);
  for (const player of everyone) {
    const team = player.team === 'home' ? TEAM_HOME : TEAM_AWAY;
    drawPlayer(ctx, player, team, player === match.controlled && match.phase === 'playing', time);
  }
  drawBall(ctx, match.ball);

  if (match.goalFlash > 0) {
    ctx.fillStyle = `rgba(255,210,63,${match.goalFlash * 0.18})`;
    ctx.fillRect(0, 0, PITCH.width, PITCH.height);
  }

  drawScoreboard(ctx, match);

  // A small hint of who you are and how tired they are.
  if (match.phase === 'playing') {
    const controlled = match.controlled;
    ctx.fillStyle = 'rgba(10,16,32,0.85)';
    roundRect(ctx, 8, PITCH.height - 34, 250, 26, 7);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`You: #${controlled.number} ${controlled.name}  •  Stamina ${Math.round(controlled.stamina)}`, 18, PITCH.height - 20);
  }

  if (match.phase === 'goal') drawGoalBanner(ctx, match, time);
  if (match.phase === 'title') drawTitleScreen(ctx, match);
  if (match.phase === 'fulltime') drawFullTimeScreen(ctx, match);
}
