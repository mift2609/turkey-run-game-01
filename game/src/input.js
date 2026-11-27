// Keyboard and mouse state for the game. The rest of the game reads a plain
// snapshot each frame: which keys are held, which were pressed this frame, and
// where the mouse is (in the game's 1280x720 logical coordinates) with its clicks.

const KEY_ALIASES = {
  ArrowUp: 'jump',
  KeyW: 'jump',
  Space: 'jump',
  ArrowDown: 'duck',
  KeyS: 'duck',
  ArrowRight: 'dash',
  KeyD: 'dash',
  ArrowLeft: 'brake',
  KeyA: 'brake',
  KeyP: 'pause',
  Escape: 'pause',
  KeyM: 'mute',
  Enter: 'confirm',
};

export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  const clicks = [];
  const mouse = { x: 0, y: 0, down: false };

  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * 1280,
      y: ((event.clientY - rect.top) / rect.height) * 720,
    };
  }

  window.addEventListener('keydown', (event) => {
    const action = KEY_ALIASES[event.code];
    if (!action) return;
    event.preventDefault();
    if (!event.repeat) pressed.add(action);
    held.add(action);
  });

  window.addEventListener('keyup', (event) => {
    const action = KEY_ALIASES[event.code];
    if (action) held.delete(action);
  });

  canvas.addEventListener('mousemove', (event) => {
    const point = toLogical(event);
    mouse.x = point.x;
    mouse.y = point.y;
  });

  canvas.addEventListener('mousedown', (event) => {
    const point = toLogical(event);
    mouse.x = point.x;
    mouse.y = point.y;
    mouse.down = true;
    clicks.push(point);
    pressed.add('jump'); // a click also hops, handy on the title screen's big button
  });

  window.addEventListener('mouseup', () => {
    mouse.down = false;
  });

  return {
    // Called once per frame by the game loop; pressed/clicks reset after each read.
    snapshot() {
      const snap = {
        held: new Set(held),
        pressed: new Set(pressed),
        clicks: clicks.splice(0, clicks.length),
        mouse: { ...mouse },
      };
      pressed.clear();
      return snap;
    },
  };
}

// The control shape the simulation consumes each step; menus build these by hand too.
export function idleControls() {
  return { jumpHeld: false, jumpPressed: false, duck: false, dash: false, brake: false };
}

export function controlsFromSnapshot(snap) {
  return {
    jumpHeld: snap.held.has('jump'),
    jumpPressed: snap.pressed.has('jump'),
    duck: snap.held.has('duck'),
    dash: snap.held.has('dash'),
    brake: snap.held.has('brake'),
  };
}
