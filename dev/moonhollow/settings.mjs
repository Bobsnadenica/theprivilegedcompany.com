// Only the host configures the table. The same limits apply to the UI and wire format.
export const phases = { night: 30, day: 60, vote: 30 };
export const choices = {
  size: Array.from({ length: 13 }, (_, i) => i + 4),
  night: [15, 20, 30, 40, 60, 90, 120],
  day: [30, 45, 60, 90, 120, 180],
  vote: [10, 15, 20, 25, 30, 45, 60],
  lineup: ['rotate', 'classic', 'eclipse'],
  voting: ['random', 'fool', 'headhunter'],
  killer: ['random', 'killer', 'arsonist'],
  fill: [true, false],
};
export const defaults = {
  size: 16,
  ...phases,
  lineup: 'rotate',
  voting: 'random',
  killer: 'random',
  fill: true,
};
export function validSettings(s) {
  return !!s && Object.entries(choices).every(([key, values]) => values.includes(s[key]));
}
export function composition(size) {
  const wolves = size < 7 ? 1 : size < 11 ? 2 : size < 15 ? 3 : 4;
  const solos = Number(size >= 5) + Number(size >= 10);
  return { village: size - wolves - solos, pack: wolves, solo: solos };
}
