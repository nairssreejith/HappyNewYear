import { useRef, useState } from 'react';
import { Eye, Play, RotateCcw, Square, Upload, X } from 'lucide-react';
import { characterAnimationController } from '../controller/CharacterAnimationController';
import { experienceController } from '../controller/ExperienceController';
import { memoryRegistry } from '../controller/MemoryRegistry';
import {
  useCharacterAnimationState,
  useMemoryRegistryState,
} from '../controller/useExperience';
import {
  CHARACTER_SPEC_PROFILES,
  REQUIRED_ANIMATION_CLIPS,
} from '../data/characterSpecs';
import { EXPERIENCE_CONFIG } from '../data/experienceConfig';
import { FRAME_TYPE_META } from '../data/memories';
import type {
  AssetCategory,
  AssetManifestItem,
  CharacterId,
  ExperienceState,
} from '../types/experience';

interface AssetManifestDrawerProps {
  open: boolean;
  assets: Record<string, AssetManifestItem>;
  state: ExperienceState;
  onClose: () => void;
}

const CATEGORY_TABS: Array<{ id: AssetCategory | 'all'; label: string }> = [
  { id: 'character', label: 'Characters' },
  { id: 'photo', label: 'Memories' },
  { id: 'all', label: 'All' },
  { id: 'audio', label: 'Audio' },
  { id: 'environment', label: 'Stage' },
];

function formatStatusLabel(status: AssetManifestItem['status']): { text: string; tone: string } {
  switch (status) {
    case 'loaded':
      return { text: 'Loaded', tone: 'text-[#8fd1a8]' };
    case 'procedural-ready':
      return { text: 'Active (Procedural)', tone: 'text-[#9ab4e8]' };
    case 'loading':
      return { text: 'Loading', tone: 'text-[#f0b35e]' };
    case 'error':
      return { text: 'Load Error', tone: 'text-[#e08b7e]' };
    default:
      return { text: 'Awaiting GLB', tone: 'text-[#f0b35e]' };
  }
}

function CharacterPipelineCard({
  characterId,
  state,
}: {
  characterId: CharacterId;
  state: ExperienceState;
}) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const animSnapshot = useCharacterAnimationState();
  const channel = animSnapshot.channels[characterId];
  const clipTest = animSnapshot.clipTest;
  const isTestingThis = clipTest.running && clipTest.characterId === characterId;

  const profile = CHARACTER_SPEC_PROFILES[characterId];
  const asset = state.assets[`char-${characterId}`];
  const report = state.characterReports[characterId];
  const hasPreview = Boolean(state.previewModelUrls[characterId]);
  const activeAnim = channel.activeState;
  const status = asset ? formatStatusLabel(asset.status) : { text: 'Awaiting GLB', tone: 'text-[#f0b35e]' };

  const handleToggleClipTest = () => {
    if (isTestingThis) {
      characterAnimationController.stopClipSequenceTest();
      return;
    }
    const available = report ? new Set(report.matchedStates) : null;
    characterAnimationController.startClipSequenceTest(characterId, available);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const blobUrl = URL.createObjectURL(file);
    experienceController.setPreviewModelUrl(characterId, blobUrl);
    e.target.value = '';
  };

  return (
    <section className="py-5 first:pt-1">
      <div className="flex items-start gap-4">
        {/* Reviewed user reference photo */}
        <div className="h-24 w-20 shrink-0 overflow-hidden rounded-md border border-[#f5efe4]/15 bg-[#0b1120]">
          <img
            src={profile.referencePhotoUrl}
            alt={`${profile.displayName} reference portrait`}
            className="h-full w-full object-cover object-top"
            referrerPolicy="no-referrer"
          />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="font-display text-lg font-medium text-[#f5efe4]">
                {profile.displayName}
              </h3>
              <p className="text-[11px] text-[#8fd1a8]">Reference reviewed · {profile.targetHeightMeters} m target</p>
            </div>
            <span className={`text-xs font-medium shrink-0 ${status.tone}`}>{status.text}</span>
          </div>

          <p className="mt-2 font-mono text-[11px] text-[#b3bdcf] break-all">
            public/assets/characters/{characterId}.glb
          </p>

          {/* Local GLB test loader */}
          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".glb,.gltf"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex min-h-[32px] items-center gap-1.5 rounded border border-[#f5efe4]/20 px-2.5 py-1 text-[11px] font-medium text-[#f5efe4] transition-colors hover:border-[#f0b35e] hover:text-[#f0b35e] cursor-pointer"
            >
              <Upload className="h-3 w-3" aria-hidden="true" />
              <span>{hasPreview ? 'Replace Test GLB' : 'Test Local GLB'}</span>
            </button>
            {hasPreview && (
              <button
                type="button"
                onClick={() => experienceController.clearPreviewModelUrl(characterId)}
                className="inline-flex min-h-[32px] items-center rounded px-2 py-1 text-[11px] text-[#b3bdcf] hover:text-[#e08b7e] cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Live GLB validation summary once imported */}
      {report && (
        <div className="mt-3 rounded-md border border-[#f5efe4]/12 bg-[#0b1120]/75 p-3 text-xs">
          <div className="flex flex-wrap gap-x-3 gap-y-1 text-[#b3bdcf] tabular-nums">
            <span>{report.triangleCount.toLocaleString()} tris</span>
            <span aria-hidden="true">·</span>
            <span>{report.boneCount} bones</span>
            <span aria-hidden="true">·</span>
            <span>{report.heightMeters} m tall</span>
            <span aria-hidden="true">·</span>
            <span>
              {report.matchedStates.length}/{REQUIRED_ANIMATION_CLIPS.length} clips
            </span>
            <span aria-hidden="true">·</span>
            <span>{report.matchedExpressions.length} morphs</span>
          </div>
          {report.warnings.length > 0 && (
            <ul className="mt-2 space-y-1 text-[11px] text-[#f0b35e]">
              {report.warnings.map((w, i) => (
                <li key={i}>{w}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Reviewed visual brief & outfit palette */}
      <div className="mt-3 space-y-2.5 text-xs leading-relaxed text-[#b3bdcf]">
        <p>
          <span className="text-[#f5efe4] font-medium">Hair &amp; likeness: </span>
          {profile.hairAndFacialHair}
        </p>
        <p>
          <span className="text-[#f5efe4] font-medium">Outfit direction: </span>
          {profile.outfitConcept}
        </p>

        {/* Quiet swatch strip */}
        <div className="flex flex-wrap gap-x-3 gap-y-1.5 pt-0.5">
          {profile.outfitPalette.map((swatch) => (
            <div key={swatch.item} className="flex items-center gap-1.5 text-[11px] text-[#b3bdcf]">
              <span
                className="inline-block h-3 w-3 rounded-sm border border-[#f5efe4]/20 shrink-0"
                style={{ backgroundColor: swatch.hex }}
                aria-hidden="true"
              />
              <span>{swatch.item}</span>
            </div>
          ))}
        </div>

        {/* Audition required clip states & sequential self-test */}
        <div className="pt-1">
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <p className="text-[11px] text-[#7b879e]">
              Animation controller
              {channel.transitionInProgress ? ' · transitioning' : ''}
              {channel.lookTargetKind === 'photo' ? ' · facing photo' : ''}
            </p>
            <button
              type="button"
              onClick={handleToggleClipTest}
              className={`inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                isTestingThis
                  ? 'bg-[#e08b7e]/20 text-[#e08b7e] hover:bg-[#e08b7e]/30'
                  : 'border border-[#f0b35e]/40 text-[#f0b35e] hover:bg-[#f0b35e]/15'
              }`}
            >
              {isTestingThis ? (
                <>
                  <Square className="h-2.5 w-2.5" aria-hidden="true" />
                  <span>Stop Test</span>
                </>
              ) : (
                <>
                  <Play className="h-2.5 w-2.5" aria-hidden="true" />
                  <span>Test All Clips</span>
                </>
              )}
            </button>
          </div>

          <div className="flex flex-wrap gap-1">
            {REQUIRED_ANIMATION_CLIPS.map((clip) => {
              const selected = activeAnim === clip.state;
              const testItem =
                clipTest.characterId === characterId
                  ? clipTest.results.find((r) => r.state === clip.state)
                  : undefined;
              const missingInGlb = testItem?.status === 'missing-in-glb';
              const testedOk = testItem?.status === 'tested';

              return (
                <button
                  key={clip.state}
                  type="button"
                  onClick={() => experienceController.setActorAnimation(characterId, clip.state)}
                  className={`rounded px-2 py-1 text-[11px] transition-colors cursor-pointer whitespace-nowrap ${
                    selected
                      ? 'bg-[#f0b35e] text-[#0b1120] font-medium'
                      : missingInGlb
                        ? 'border border-[#e08b7e]/45 text-[#e08b7e]'
                        : testedOk
                          ? 'border border-[#8fd1a8]/45 text-[#8fd1a8]'
                          : 'border border-[#f5efe4]/12 text-[#b3bdcf] hover:text-[#f5efe4]'
                  }`}
                >
                  {clip.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

function MemoriesManagerList({ onCloseDrawer }: { onCloseDrawer: () => void }) {
  const memState = useMemoryRegistryState();
  const ordered = memoryRegistry.getOrderedMemories();
  const coverage = memoryRegistry.getCoverage();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const targetMemoryIdRef = useRef<string | null>(null);

  const handlePickPhoto = (memoryId: string) => {
    targetMemoryIdRef.current = memoryId;
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const memoryId = targetMemoryIdRef.current;
    if (!file || !memoryId) return;
    const blobUrl = URL.createObjectURL(file);
    memoryRegistry.setPreviewPhoto(memoryId, blobUrl);
    e.target.value = '';
  };

  return (
    <div className="space-y-4">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
      />

      <div className="flex items-center justify-between gap-2 pb-1">
        <p className="text-xs text-[#b3bdcf] tabular-nums">
          <span className="text-[#f5efe4] font-medium">
            {coverage.revealed} / {coverage.total}
          </span>{' '}
          memories revealed ({coverage.percent}%)
        </p>
        {coverage.revealed > 0 && (
          <button
            type="button"
            onClick={() => memoryRegistry.resetRevealed()}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-[#b3bdcf] hover:text-[#f0b35e] cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            <span>Reset</span>
          </button>
        )}
      </div>

      <p className="text-xs leading-relaxed text-[#7b879e]">
        Driven entirely by <span className="font-mono text-[#b3bdcf]">src/data/memories.ts</span>.
        Reorder, rewrite captions, or change reveal frames there without editing any scene code.
      </p>

      <div className="divide-y divide-[#f5efe4]/10">
        {ordered.map((mem) => {
          const rec = memState.records[mem.id];
          const src = memoryRegistry.getEffectiveImageSrc(mem.id);
          const revealed = memState.revealedIds.includes(mem.id);
          const chapter = EXPERIENCE_CONFIG.chapters.find((c) => c.id === mem.chapterId);
          const frameMeta = FRAME_TYPE_META[mem.frameType];

          return (
            <div key={mem.id} className="flex items-start gap-3 py-3.5 first:pt-1">
              {/* Mini aspect-safe thumbnail */}
              <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded border border-[#f5efe4]/12 bg-[#0b1120]">
                {src && rec?.status !== 'error' ? (
                  <img
                    src={src}
                    alt={mem.alt}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-contain"
                  />
                ) : (
                  <span className="font-mono text-[10px] text-[#7b879e]">
                    {String(mem.displayOrder).padStart(2, '0')}
                  </span>
                )}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="truncate text-sm font-medium text-[#f5efe4]">
                    #{String(mem.displayOrder).padStart(2, '0')} · {mem.subCaption ?? mem.id}
                  </h3>
                  <span
                    className={`shrink-0 text-[11px] font-medium ${
                      revealed ? 'text-[#8fd1a8]' : 'text-[#7b879e]'
                    }`}
                  >
                    {revealed ? 'Revealed' : 'Queued'}
                  </span>
                </div>

                <p className="mt-0.5 text-[11px] text-[#b3bdcf]">
                  {frameMeta.shortLabel} · {chapter?.title ?? mem.chapterId}
                  {rec?.naturalWidth && rec?.naturalHeight
                    ? ` · ${rec.naturalWidth}×${rec.naturalHeight}`
                    : ` · ${mem.orientationHint}`}
                </p>

                <p className="mt-1 font-mono text-[10px] text-[#7b879e] break-all">
                  {mem.expectedPath}
                </p>

                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onCloseDrawer();
                      memoryRegistry.openMemory(mem.id);
                    }}
                    className="inline-flex min-h-[28px] items-center gap-1 rounded border border-[#f0b35e]/40 px-2 py-1 text-[11px] font-medium text-[#f0b35e] hover:bg-[#f0b35e]/15 cursor-pointer"
                  >
                    <Eye className="h-3 w-3" aria-hidden="true" />
                    <span>Open Frame</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePickPhoto(mem.id)}
                    className="inline-flex min-h-[28px] items-center gap-1 rounded border border-[#f5efe4]/15 px-2 py-1 text-[11px] text-[#b3bdcf] hover:text-[#f5efe4] cursor-pointer"
                  >
                    <Upload className="h-3 w-3" aria-hidden="true" />
                    <span>{src ? 'Replace' : 'Preview'}</span>
                  </button>
                  {memState.previewUrls[mem.id] && (
                    <button
                      type="button"
                      onClick={() => memoryRegistry.clearPreviewPhoto(mem.id)}
                      className="text-[11px] text-[#7b879e] hover:text-[#e08b7e] cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Transparent asset supply & character pipeline drawer listing reviewed
 * reference portraits, outfit specifications, local GLB testing/validation,
 * and every required GLB, photo, audio, and texture slot.
 */
export function AssetManifestDrawer({
  open,
  assets,
  state,
  onClose,
}: AssetManifestDrawerProps) {
  const [filter, setFilter] = useState<AssetCategory | 'all'>('character');

  if (!open) return null;

  const allItems = Object.values(assets);
  const filtered = allItems.filter((item) => {
    if (filter === 'all') return true;
    if (filter === 'environment') {
      return item.category === 'environment' || item.category === 'texture';
    }
    return item.category === filter;
  });

  const awaitingRequired = allItems.filter(
    (item) => item.required && item.status === 'awaiting-asset',
  ).length;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#070b14]/65"
      role="dialog"
      aria-modal="true"
      aria-label="Character pipeline and asset manifest"
      onClick={onClose}
    >
      <div
        className="flex h-full w-full max-w-lg flex-col border-l border-[#f5efe4]/12 bg-[#0e1525] text-[#f5efe4]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-[#f5efe4]/10 px-6 py-5">
          <div>
            <h2 className="font-display text-2xl font-medium text-[#f5efe4]">
              Character Pipeline &amp; Assets
            </h2>
            <p className="mt-1 text-xs text-[#b3bdcf] tabular-nums">
              {awaitingRequired} required assets awaiting upload · Tier: {state.capabilities.tier}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-md text-[#b3bdcf] transition-colors hover:bg-[#f5efe4]/10 hover:text-[#f5efe4] cursor-pointer"
            aria-label="Close asset manifest"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Category filter tabs */}
        <div className="flex items-center gap-1 border-b border-[#f5efe4]/10 px-5 py-3 overflow-x-auto">
          {CATEGORY_TABS.map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#f5efe4]/14 text-[#f5efe4]'
                    : 'text-[#8a96ad] hover:text-[#f5efe4]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-6 py-4 subtle-scroll">
          {filter === 'character' ? (
            <div className="divide-y divide-[#f5efe4]/12">
              <p className="pb-4 text-xs leading-relaxed text-[#b3bdcf]">
                Reference photographs have been reviewed. Because rigged, feature-film-style 3D
                models require external sculpting and rigging (Blender / Maya), export both
                compressed GLBs to the paths below — or use <strong className="text-[#f5efe4]">Test Local GLB</strong> to
                validate them live in the scene.
              </p>
              <CharacterPipelineCard characterId="sreejith" state={state} />
              <CharacterPipelineCard characterId="aswathy" state={state} />
            </div>
          ) : filter === 'photo' ? (
            <MemoriesManagerList onCloseDrawer={onClose} />
          ) : (
            <div className="divide-y divide-[#f5efe4]/10">
              {filtered.map((item) => {
                const status = formatStatusLabel(item.status);
                return (
                  <div key={item.id} className="py-4 first:pt-1">
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="text-sm font-medium text-[#f5efe4]">{item.label}</h3>
                      <span className={`text-xs font-medium shrink-0 ${status.tone}`}>
                        {status.text}
                      </span>
                    </div>

                    <p className="mt-1.5 font-mono text-[11px] text-[#b3bdcf] break-all">
                      {item.expectedPath}
                    </p>

                    <p className="mt-1.5 text-xs text-[#7b879e]">
                      <span>{item.formatSpec}</span>
                      <span className="mx-1.5" aria-hidden="true">
                        ·
                      </span>
                      <span className="tabular-nums">{item.budgetNote}</span>
                    </p>

                    <p className="mt-1.5 text-xs leading-relaxed text-[#b3bdcf]/90">
                      {item.notes}
                    </p>

                    {item.errorMessage && (
                      <p className="mt-1.5 text-xs text-[#e08b7e]">{item.errorMessage}</p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="border-t border-[#f5efe4]/10 px-6 py-4 text-xs text-[#7b879e]">
          Full spec: <span className="font-mono text-[#b3bdcf]">docs/CHARACTER_PIPELINE.md</span>
        </div>
      </div>
    </div>
  );
}
