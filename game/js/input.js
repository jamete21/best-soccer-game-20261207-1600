// input.js — keyboard and mouse state, kept separate from the game logic
// so the match can be driven by real keys or by scripted test input.

export function createInput(canvas) {
  const keys = new Set();
  let mouse = { x: 0, y: 0, clicked: false, clickX: 0, clickY: 0 };
  let anyKeyPressed = false;

  const MOVE_KEYS = {
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
  };

  function onKeyDown(event) {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(event.code)) {
      event.preventDefault();
    }
    if (!event.repeat) anyKeyPressed = true;
    keys.add(event.code);
  }

  function onKeyUp(event) {
    keys.delete(event.code);
  }

  function onMouseMove(event) {
    const rect = canvas.getBoundingClientRect();
    mouse.x = (event.clientX - rect.left) * (canvas.width / rect.width);
    mouse.y = (event.clientY - rect.top) * (canvas.height / rect.height);
  }

  function onMouseDown(event) {
    onMouseMove(event);
    mouse.clicked = true;
    mouse.clickX = mouse.x;
    mouse.clickY = mouse.y;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);

  function moveDirection() {
    let x = 0;
    let y = 0;
    if (keys.has('ArrowLeft') || keys.has('KeyA')) x -= 1;
    if (keys.has('ArrowRight') || keys.has('KeyD')) x += 1;
    if (keys.has('ArrowUp') || keys.has('KeyW')) y -= 1;
    if (keys.has('ArrowDown') || keys.has('KeyS')) y += 1;
    if (x !== 0 && y !== 0) {
      const length = Math.hypot(x, y);
      x /= length;
      y /= length;
    }
    return { x, y };
  }

  function consumeClick() {
    const wasClicked = mouse.clicked;
    mouse.clicked = false;
    return wasClicked ? { x: mouse.clickX, y: mouse.clickY } : null;
  }

  function consumeKey(code) {
    if (!keys.has(code)) return false;
    keys.delete(code);
    return true;
  }

  return {
    keys,
    mouse,
    moveDirection,
    consumeClick,
    consumeKey,
    isSprinting: () => keys.has('ShiftLeft') || keys.has('ShiftRight'),
    wantsPass: () => consumeKey('KeyJ') || consumeKey('KeyZ'),
    wantsShoot: () => consumeKey('KeyK') || consumeKey('KeyX'),
    wantsThroughBall: () => consumeKey('KeyL') || consumeKey('KeyC'),
    wantsStart: () => consumeKey('Enter') || consumeKey('Space'),
    wantsPause: () => consumeKey('KeyP'),
    wantsSwitch: () => consumeKey('Tab'),
    pressedAnyKey: () => {
      const pressed = anyKeyPressed;
      anyKeyPressed = false;
      return pressed;
    },
  };
}
