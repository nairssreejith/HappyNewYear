import type { LightingPresetId } from '../../types/experience';

export interface LightingPresetConfig {
  id: Exclude<LightingPresetId, 'auto'>;
  label: string;
  skyZenith: string;
  skyHorizon: string;
  skyGlow: string;
  fogColor: string;
  fogDensity: number;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  keyColor: string;
  keyIntensity: number;
  keyPosition: [number, number, number];
  rimColor: string;
  rimIntensity: number;
  envIntensity: number;
  beamOpacity: number;
}

export const LIGHTING_PRESETS: Record<Exclude<LightingPresetId, 'auto'>, LightingPresetConfig> = {
  twilight: {
    id: 'twilight',
    label: 'Twilight',
    skyZenith: '#0a1226',
    skyHorizon: '#233252',
    skyGlow: '#5d4b6a',
    fogColor: '#162138',
    fogDensity: 0.02,
    hemiSky: '#7e96cc',
    hemiGround: '#322923',
    hemiIntensity: 1.05,
    keyColor: '#ffd9aa',
    keyIntensity: 1.55,
    keyPosition: [14, 19, 14],
    rimColor: '#91b4ff',
    rimIntensity: 0.85,
    envIntensity: 0.45,
    beamOpacity: 0.11,
  },
  moonlit: {
    id: 'moonlit',
    label: 'Moonlit',
    skyZenith: '#070e1d',
    skyHorizon: '#162946',
    skyGlow: '#3c628c',
    fogColor: '#0e192e',
    fogDensity: 0.022,
    hemiSky: '#7ca3e0',
    hemiGround: '#1b242c',
    hemiIntensity: 0.95,
    keyColor: '#c8defe',
    keyIntensity: 1.45,
    keyPosition: [-12, 22, 8],
    rimColor: '#b0d0ff',
    rimIntensity: 1.05,
    envIntensity: 0.38,
    beamOpacity: 0.14,
  },
  'golden-glow': {
    id: 'golden-glow',
    label: 'Warm Glow',
    skyZenith: '#131830',
    skyHorizon: '#3c3148',
    skyGlow: '#b8764a',
    fogColor: '#252136',
    fogDensity: 0.018,
    hemiSky: '#a896c8',
    hemiGround: '#4a3324',
    hemiIntensity: 1.12,
    keyColor: '#ffcb86',
    keyIntensity: 1.85,
    keyPosition: [16, 15, 10],
    rimColor: '#f2b890',
    rimIntensity: 0.72,
    envIntensity: 0.52,
    beamOpacity: 0.13,
  },
  'finale-midnight': {
    id: 'finale-midnight',
    label: 'Starlight',
    skyZenith: '#050a18',
    skyHorizon: '#13203b',
    skyGlow: '#61487a',
    fogColor: '#0b1429',
    fogDensity: 0.016,
    hemiSky: '#8fa8e8',
    hemiGround: '#292230',
    hemiIntensity: 0.92,
    keyColor: '#ffe4ba',
    keyIntensity: 1.4,
    keyPosition: [10, 20, -18],
    rimColor: '#d0b0ff',
    rimIntensity: 0.95,
    envIntensity: 0.44,
    beamOpacity: 0.09,
  },
};

export const LIGHTING_PRESET_OPTIONS: Array<{ id: LightingPresetId; label: string }> = [
  { id: 'auto', label: 'Auto' },
  { id: 'twilight', label: 'Twilight' },
  { id: 'moonlit', label: 'Moonlit' },
  { id: 'golden-glow', label: 'Warm Glow' },
  { id: 'finale-midnight', label: 'Starlight' },
];
