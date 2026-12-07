// constants.js — every fixed number for Ember Cup Soccer lives here.
// One place to tune the pitch, the teams, the clock and the feel of the ball.

export const PITCH = {
  width: 960,
  height: 600,
  margin: 46,
  lineWidth: 3,
  goalWidth: 26,
  goalHeight: 150,
  centreRadius: 74,
  boxWidth: 118,
  boxHeight: 250,
  arcRadius: 62,
};

export const MATCH_LENGTH_SECONDS = 120;

export const TEAM_HOME = {
  key: 'home',
  name: 'Ember Foxes',
  short: 'EMB',
  shirt: '#e8491d',
  shorts: '#ffffff',
  trim: '#ffd23f',
  attackDirection: 1,
};

export const TEAM_AWAY = {
  key: 'away',
  name: 'Azure Waves',
  short: 'AZU',
  shirt: '#1d6fe8',
  shorts: '#0b2a5b',
  trim: '#7fd4ff',
  attackDirection: -1,
};

export const PHYSICS = {
  ballFriction: 0.985,
  ballBounce: 0.62,
  playerFriction: 0.86,
  walkSpeed: 2.35,
  sprintSpeed: 3.85,
  sprintDrain: 0.55,
  staminaRegen: 0.28,
  staminaMax: 100,
  kickPower: 7.2,
  passPower: 5.4,
  shootPower: 11.5,
  ballRadius: 9,
  playerRadius: 13,
};

export const FORMATION_HOME = [
  { role: 'goalkeeper', x: 0.07, y: 0.5 },
  { role: 'defender', x: 0.26, y: 0.24 },
  { role: 'defender', x: 0.26, y: 0.76 },
  { role: 'midfielder', x: 0.45, y: 0.5 },
  { role: 'striker', x: 0.62, y: 0.5 },
];

export const FORMATION_AWAY = [
  { role: 'goalkeeper', x: 0.93, y: 0.5 },
  { role: 'defender', x: 0.74, y: 0.24 },
  { role: 'defender', x: 0.74, y: 0.76 },
  { role: 'midfielder', x: 0.55, y: 0.5 },
  { role: 'striker', x: 0.38, y: 0.5 },
];

export const CROWD_COLORS = ['#ffd23f', '#ff8fa3', '#7fd4ff', '#ffffff', '#ffb347', '#c9f27a'];

// How long each break in play lasts, in seconds of game time.
export const PAUSE_AFTER_GOAL = 3.0;
export const PAUSE_AFTER_KICKOFF = 0.8;
