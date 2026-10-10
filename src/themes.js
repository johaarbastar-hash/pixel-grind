// Themes: how the road looks. Gameplay is the same in every theme (each
// obstacle type just gets a different skin), so courses, scores, daily runs
// and challenge links don't depend on the theme. Art: sprites.js (city) and
// bastar.js.

export const THEMES = [
  {
    id: 'city',
    name: 'CITY',
    // Game-over line, by bail reason: obstacle type, 'gap' or 'flip'.
    bail: {
      lowBlock: 'HIT A CONE',
      tallBlock: 'HIT A TRASH CAN',
      ledge: 'HIT A LEDGE',
      rail: 'HIT A RAIL',
      overhead: 'HIT A BARRIER',
      gap: 'FELL IN A HOLE',
      flip: 'LANDED MID-FLIP',
    },
  },
  {
    id: 'bastar',
    name: 'BASTAR',
    bail: {
      lowBlock: 'HIT A MILESTONE',
      tallBlock: 'HIT A HAYSTACK',
      ledge: 'HIT A WALL',
      rail: 'HIT A BAMBOO RAIL',
      overhead: 'HIT A BOOM GATE',
      gap: 'FELL IN A POTHOLE',
      flip: 'LANDED MID-FLIP',
    },
  },
];

export function themeById(id) {
  return THEMES.find((t) => t.id === id) || THEMES[0];
}
