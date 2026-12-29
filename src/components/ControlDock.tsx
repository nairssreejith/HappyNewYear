import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Pause,
  Play,
} from 'lucide-react';
import { EXPERIENCE_CONFIG } from '../data/experienceConfig';
import { LIGHTING_PRESET_OPTIONS } from '../scene/environment/lightingPresets';
import type {
  CameraPreset,
  ExperienceMode,
  LightingPresetId,
  StationArrivalState,
} from '../types/experience';

interface ControlDockProps {
  mode: ExperienceMode;
  arrival: StationArrivalState;
  activeChapterIndex: number;
  progress: number;
  cameraPreset: CameraPreset;
  lightingPreset: LightingPresetId;
  collapsed: boolean;
  useFallback2D: boolean;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  onScrub: (value: number) => void;
  onCameraPreset: (preset: CameraPreset) => void;
  onLightingPreset: (preset: LightingPresetId) => void;
  onToggleCollapsed: () => void;
}

const CAMERA_OPTIONS: Array<{ id: CameraPreset; label: string }> = [
  { id: 'establishing', label: 'Wide' },
  { id: 'tracking', label: 'Track' },
  { id: 'side', label: 'Side' },
  { id: 'closeup', label: 'Close' },
  { id: 'focus', label: 'Focus' },
  { id: 'overview', label: 'Overview' },
];

/**
 * Unified collapsible bottom control dock pinned to bottom center.
 * Consolidates playback, chapter navigation, timeline scrubber, all 6 camera
 * shot presets, and lighting moods without obstructing the central 3D viewport.
 */
export function ControlDock({
  mode,
  arrival,
  activeChapterIndex,
  progress,
  cameraPreset,
  lightingPreset,
  collapsed,
  useFallback2D,
  onTogglePlay,
  onPrev,
  onNext,
  onScrub,
  onCameraPreset,
  onLightingPreset,
  onToggleCollapsed,
}: ControlDockProps) {
  const isPlaying = mode === 'playing';
  const totalChapters = EXPERIENCE_CONFIG.chapters.length;
  const playLabel = isPlaying
    ? 'Pause'
    : arrival.awaitingContinue
      ? 'Continue'
      : 'Walk';

  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex flex-col items-center px-3 pb-4 sm:px-6 sm:pb-5"
      style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}
    >
      {/* Collapse / Expand tab attached to top edge of dock */}
      <button
        type="button"
        onClick={onToggleCollapsed}
        className={`pointer-events-auto flex items-center gap-1.5 border border-[#f5efe4]/10 bg-[#090f1c]/74 px-3.5 py-1.5 text-[11px] font-medium tracking-wide text-[#c9d2e3] transition-colors hover:border-[#f0b35e]/45 hover:text-[#f5efe4] cursor-pointer whitespace-nowrap shrink-0 ${
          collapsed ? 'rounded-md' : 'mb-1 rounded-t-md border-b-0'
        }`}
        aria-expanded={!collapsed}
        aria-label={collapsed ? 'Show controls' : 'Hide controls'}
      >
        {collapsed ? (
          <>
            <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Controls</span>
          </>
        ) : (
          <>
            <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Hide</span>
          </>
        )}
      </button>

      {/* Main dock surface */}
      {!collapsed && (
        <nav
          aria-label="Journey controls"
          className="pointer-events-auto flex w-full max-w-[min(1020px,96vw)] flex-wrap items-center justify-between gap-3 rounded-lg border border-[#f5efe4]/10 bg-[#090f1c]/78 px-3.5 py-2.5 shadow-[0_14px_40px_rgba(0,0,0,0.45)] lg:flex-nowrap lg:gap-4 lg:px-4"
        >
          {/* Transport controls */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onPrev}
              disabled={activeChapterIndex === 0}
              className="flex h-10 w-10 items-center justify-center rounded-md text-[#f5efe4] transition-colors hover:bg-[#f5efe4]/10 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
              aria-label="Previous location"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onTogglePlay}
              className="flex h-10 items-center gap-2 rounded-md bg-[#f0b35e] px-3.5 text-xs font-semibold text-[#0b1120] transition-colors hover:bg-[#f6cf93] whitespace-nowrap shrink-0 cursor-pointer"
              aria-label={isPlaying ? 'Pause walking' : arrival.awaitingContinue ? 'Continue walking' : 'Start walking'}
            >
              {isPlaying ? (
                <Pause className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>{playLabel}</span>
            </button>

            <button
              type="button"
              onClick={onNext}
              disabled={activeChapterIndex >= totalChapters - 1}
              className="flex h-10 w-10 items-center justify-center rounded-md text-[#f5efe4] transition-colors hover:bg-[#f5efe4]/10 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
              aria-label="Next location"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {/* Continuous spline scrubber */}
          <div className="flex min-w-[120px] flex-1 items-center gap-3">
            <input
              type="range"
              min={0}
              max={1}
              step={0.002}
              value={progress}
              onChange={(e) => onScrub(Number(e.target.value))}
              className="journey-scrubber h-6 w-full"
              aria-label="Trail progress"
            />
            <span className="w-9 text-right font-mono text-xs text-[#b3bdcf] tabular-nums shrink-0">
              {Math.round(progress * 100)}%
            </span>
          </div>

          {/* Camera preset & lighting controls (3D mode only) */}
          {!useFallback2D && (
            <div className="flex w-full items-center gap-2 sm:w-auto shrink-0">
              <div
                className="subtle-scroll flex flex-1 items-center gap-0.5 overflow-x-auto rounded-md border border-[#f5efe4]/10 bg-[#0b1120]/70 p-0.5 sm:flex-none"
                role="group"
                aria-label="Camera shots"
              >
                {CAMERA_OPTIONS.map((opt) => {
                  const active = cameraPreset === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onCameraPreset(opt.id)}
                      className={`rounded px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-[#f5efe4]/14 text-[#f5efe4]'
                          : 'text-[#8a96ad] hover:text-[#f5efe4]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              <label className="sr-only" htmlFor="lighting-preset-select">
                Lighting mood
              </label>
              <select
                id="lighting-preset-select"
                value={lightingPreset}
                onChange={(e) => onLightingPreset(e.target.value as LightingPresetId)}
                className="h-[34px] rounded-md border border-[#f5efe4]/12 bg-[#0b1120]/85 px-2.5 text-xs font-medium text-[#f5efe4] transition-colors hover:border-[#f0b35e]/50 cursor-pointer shrink-0"
              >
                {LIGHTING_PRESET_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id} className="bg-[#0e1525] text-[#f5efe4]">
                    {opt.id === 'auto' ? 'Light: Auto' : opt.label}
                  </option>
                ))}
              </select>
            </div>
          )}
        </nav>
      )}
    </div>
  );
}
