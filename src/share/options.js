/** Styles offered by the sharing studio. The first value of each list is the default. */

export const RATIOS = {
  post: { label: 'Príspevok', height: 1350, fontSize: 70, margin: 100 },
  story: { label: 'Stories', height: 1920, fontSize: 82, margin: 250 }, // room for the buttons of Instagram
  square: { label: 'Štvorec', height: 1080, fontSize: 70, margin: 100 },
};

export const FONTS = {
  sans: {
    label: 'Moderné',
    family: '-apple-system,BlinkMacSystemFont,"SF Pro Display",system-ui,sans-serif',
  },
  serif: { label: 'Knižné', family: 'ui-serif,"New York",Georgia,"Times New Roman",serif' },
  round: { label: 'Oblé', family: 'ui-rounded,"SF Pro Rounded",-apple-system,system-ui,sans-serif' },
};

export const ALIGNMENTS = { left: 'Vľavo', center: 'Na stred' };

/** 'art' = picture of the chapter, 'none' = transparent */
export const BACKGROUNDS = ['art', '#000000', '#ffffff', '#f3ead7', '#14213d', '#5c1a2b', '#1f4d3a', 'none'];
/** 'auto' = white or black by the background */
export const TEXT_COLORS = ['auto', '#ffffff', '#111111', '#f5b942', '#ff5a6e', '#6fd08c', '#7ab8ff'];
/** Colours for painting single words. */
export const PEN_COLORS = [
  '#f5b942',
  '#ff5a6e',
  '#ff9f45',
  '#6fd08c',
  '#7ab8ff',
  '#d59bff',
  '#ffffff',
  '#111111',
];

export const COLOR_NAMES = {
  art: 'Obraz kapitoly',
  none: 'Bez pozadia',
  auto: 'Automaticky',
  '#000000': 'Čierna',
  '#ffffff': 'Biela',
  '#f3ead7': 'Krémová',
  '#14213d': 'Modrá',
  '#5c1a2b': 'Bordová',
  '#1f4d3a': 'Zelená',
};

const CHOICES = {
  bg: BACKGROUNDS,
  ratio: Object.keys(RATIOS),
  font: Object.keys(FONTS),
  align: Object.keys(ALIGNMENTS),
  ink: TEXT_COLORS,
  ref: [true, false], // show the reference
  nums: [false, true], // show the numbers of verses
};
export const RANGES = {
  size: { min: 60, max: 150, initial: 100 }, // % of the usual font size
  dim: { min: 15, max: 100, initial: 55 }, // % of the brightness of the picture
};

/** Fills in defaults and drops invalid values. The keys are stored with the settings of the user. */
export function normalizeStyle(stored) {
  const style = {};
  for (const [key, values] of Object.entries(CHOICES)) {
    style[key] = values.includes(stored?.[key]) ? stored[key] : values[0];
  }
  for (const [key, { min, max, initial }] of Object.entries(RANGES)) {
    const value = stored?.[key];
    style[key] = value >= min && value <= max ? +value : initial;
  }
  return style;
}
