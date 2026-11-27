// Gobble Dash — every tuning number in one place, grouped by the system that owns it.
// Distances are in metres, positions in canvas pixels, times in seconds.

export const VIEW = {
  width: 1280,
  height: 720,
  groundY: 606, // the top of the dirt the runners stand on
};

export const RUN = {
  goalMeters: 1000, // reach the Freedom Gate at this distance to escape
  metersPerPixel: 1 / 26, // world scroll speed -> distance rate
  startFeathers: 3, // lives; an obstacle hit costs one
  turkeyHomeX: 330, // where the turkey sits on screen when nothing pushes it around
};

export const TURKEY = {
  width: 92,
  height: 78,
  duckHeight: 48,
  runSpeed: 430, // px/s of world scroll at a steady run
  brakeSpeed: 305,
  dashSpeed: 660,
  dashSeconds: 0.45,
  dashCooldown: 1.5,
  gravity: 2500,
  jumpVelocity: -1040,
  coyoteSeconds: 0.09,
  jumpBufferSeconds: 0.12,
  hurtSeconds: 0.85, // scroll penalty after a hit
  invulnerableSeconds: 1.25,
};

export const FARMER = {
  startGap: 300, // px behind the turkey when the run begins
  catchGap: 30, // at or below this the turkey is grabbed
  scareGap: 165, // the HUD warning and heartbeat kick in under this
  driftGain: 26, // px/s the gap grows while the turkey runs clean
  dashGain: 120, // px/s the gap grows while the turkey dashes
  rubberBand: 0.55, // how hard the farmer hurries when far behind (0..1 feel factor)
  lungeEvery: [5.5, 9.0], // seconds between lunges, random in this range
  lungeWindup: 0.55, // telegraph time before a lunge lands
  lungeSpeed: 210, // px/s the gap closes during a lunge
  lungeSeconds: 0.8,
  stumbleChance: 0.4, // chance he trips on an obstacle that scrolls past him
  stumbleSeconds: 0.7,
  hitGain: 128, // px of gap the farmer wins when the turkey hits something
  mudGain: 95, // px/s the farmer wins while the turkey wades through mud
};

export const STAGES = [
  { until: 300, name: 'The Farmyard', sky: '#8fc3e8', hill: '#7fae56', ground: '#8a6a42' },
  { until: 620, name: 'The Barnyard', sky: '#e8b06a', hill: '#a8834a', ground: '#7d5c36' },
  { until: 880, name: 'The Kitchen', sky: '#5a4632', hill: '#4c3a28', ground: '#6e5133' },
  { until: Infinity, name: 'The Home Stretch', sky: '#f2c14e', hill: '#8fae56', ground: '#8a6a42' },
];

// What each stage throws at the turkey, and how often. gap is the metres between spawns.
export const SPAWN_TABLES = [
  { gap: [26, 40], kinds: ['hay', 'fence', 'mud', 'hay', 'corn', 'fence'] },
  { gap: [22, 34], kinds: ['crate', 'barrel', 'hay', 'corn', 'fence', 'mud', 'barrel'] },
  { gap: [19, 30], kinds: ['oven', 'knife', 'table', 'crate', 'corn', 'oven', 'knife'] },
  { gap: [17, 27], kinds: ['oven', 'knife', 'fence', 'table', 'corn', 'knife', 'oven'] },
];

export const SCORES = {
  corn: 25,
  goldenCorn: 100,
  nearMiss: 15, // clearing an obstacle by a whisker
  meterBonus: 1, // score per metre run
};

export const PALETTE = {
  ink: '#2b1a0c',
  cream: '#fdf3d8',
  paper: '#f7e3bb',
  orange: '#e07b28',
  red: '#b3392c',
  gold: '#f2b234',
  leaf: '#7fae56',
};
