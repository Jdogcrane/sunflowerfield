// Single source of truth for colors, sizes, wind, and layout parameters.

export const DEFAULT_CONFIG = Object.freeze({
  palette: {
    skyZenith: '#0d071c',
    skyUpperMid: '#24103d',
    skyLowerMid: '#4e1f59',
    horizonGlowInner: '#b8526a',
    horizonGlowOuter: '#e8965a',
    cloudShadowDark: '#1e1033',
    cloudShadowLight: '#341a4d',
    cloudBodyDark: '#24123b',
    cloudBodyLight: '#381b52',
    cloudSilverLining: '#eef4ff',
    cloudWarmBounce: 'rgba(232, 150, 90, 0.28)',
    petalBase: '#b86214',
    petalMid: '#e8a317',
    petalTip: '#ffd559',
    seedDisc: '#26160c',
    seedStippleDark: '#3d2414',
    seedStippleLight: '#59351e',
    stemDark: '#1b2919',
    stemLight: '#2c4226',
  },
  layout: {
    horizonRatio: 0.42,
  },
  clouds: {
    count: 5,
    speed: 6, // px per second drift
    amplitude: 4, // px vertical bob
  },
  wind: {
    speed: 0.6, // wave cycles per second
    amplitude: 10, // px sway at bloom tip
  },
  flowers: {
    farLayerCount: 14,
    midLayerCount: 9,
    heroCount: 10,
  },
});

export const CONFIG = structuredClone(DEFAULT_CONFIG);