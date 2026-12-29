import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Image as ImageIcon,
  RotateCcw,
  Upload,
  X,
} from 'lucide-react';
import { experienceController } from '../controller/ExperienceController';
import { funZoneController } from '../controller/FunZoneController';
import { memoryRegistry } from '../controller/MemoryRegistry';
import { wishingTreeController } from '../controller/WishingTreeController';
import { useMemoryRegistryState } from '../controller/useExperience';
import { EXPERIENCE_CONFIG } from '../data/experienceConfig';
import { FRAME_TYPE_META } from '../data/memories';
import type { MemoryItem, MemoryRecordState, RevealSequencePhase } from '../types/memory';

const VARIATION_CLASSES = [
  'reveal-var-tilt-left',
  'reveal-var-rise-turn',
  'reveal-var-tilt-right',
  'reveal-var-swirl-bloom',
  'reveal-var-float-in',
  'reveal-var-swing-open',
];

const AUTO_ADVANCE_DELAY_MS = 7000;

function isPhaseAtLeast(current: RevealSequencePhase, min: RevealSequencePhase): boolean {
  const order: RevealSequencePhase[] = [
    'idle',
    'glowing',
    'emerging',
    'photo',
    'caption',
    'ready',
  ];
  return order.indexOf(current) >= order.indexOf(min);
}

interface PhotoSurfaceProps {
  memory: MemoryItem;
  imageSrc: string | null;
  record: MemoryRecordState | undefined;
  visible: boolean;
  maxHeightClass?: string;
  maxWidthClass?: string;
  onRequestUpload: () => void;
}

/**
 * Displays the REAL photograph completely unaltered (zero filters, color shifts,
 * or crops). Only the surrounding frame, glow, and emergence motion are stylized.
 */
function PhotoSurface({
  memory,
  imageSrc,
  record,
  visible,
  maxHeightClass = 'max-h-[48vh]',
  maxWidthClass = 'max-w-[74vw]',
  onRequestUpload,
}: PhotoSurfaceProps) {
  const aspectRatio = record?.naturalAspectRatio ?? memory.aspectRatioHint;
  const hasLoadError = record?.status === 'error';

  const revealClasses = visible
    ? 'opacity-100 scale-100 transition-all duration-700 ease-out'
    : 'opacity-0 scale-[0.985] transition-all duration-300 ease-out';

  if (imageSrc && !hasLoadError) {
    return (
      <div
        className={`relative flex items-center justify-center overflow-hidden bg-[#0c1220] ${maxHeightClass} ${maxWidthClass}`}
      >
        <img
          src={imageSrc}
          alt={memory.alt}
          loading="eager"
          decoding="async"
          onLoad={(e) => {
            const img = e.currentTarget;
            memoryRegistry.reportImageLoaded(memory.id, img.naturalWidth, img.naturalHeight);
          }}
          onError={() => memoryRegistry.reportImageError(memory.id)}
          className={`block ${maxHeightClass} ${maxWidthClass} w-auto h-auto object-contain select-none ${revealClasses}`}
        />
      </div>
    );
  }

  const isLandscape = aspectRatio > 1.08;
  const isSquare = aspectRatio >= 0.92 && aspectRatio <= 1.08;
  const placeholderSize = isLandscape
    ? 'w-[min(70vw,420px)] aspect-[4/3]'
    : isSquare
      ? 'w-[min(66vw,320px)] aspect-square'
      : 'w-[min(64vw,290px)] aspect-[3/4]';

  return (
    <div
      className={`flex flex-col items-center justify-center gap-3 rounded-sm border border-[#f5efe4]/14 bg-[#10182a] px-5 py-6 text-center ${placeholderSize} max-h-[48vh] ${revealClasses}`}
    >
      <ImageIcon className="h-7 w-7 text-[#f0b35e]/80" aria-hidden="true" />
      <div className="space-y-1">
        <p className="font-display text-sm font-medium text-[#f5efe4]">
          {hasLoadError ? 'Image Unavailable' : 'Photograph Slot'}
        </p>
        <p className="font-mono text-[10px] text-[#b3bdcf] break-all">
          {memory.expectedPath}
        </p>
        <p className="text-[11px] text-[#7b879e]">
          {isLandscape ? 'Landscape (4:3)' : isSquare ? 'Square (1:1)' : 'Portrait (3:4)'} · Zero crop
        </p>
      </div>
      <button
        type="button"
        onClick={onRequestUpload}
        className="mt-1 inline-flex items-center gap-1.5 rounded border border-[#f0b35e]/45 px-3 py-1.5 text-[11px] font-medium text-[#f0b35e] transition-colors hover:bg-[#f0b35e]/15 cursor-pointer"
      >
        <Upload className="h-3 w-3" aria-hidden="true" />
        <span>Preview Local Photo</span>
      </button>
    </div>
  );
}

/**
 * Animated PhotoReveal component orchestrating Steps 4–10 of each individual
 * photograph's reveal moment:
 *   glow -> sound -> varied frame emergence & rotation -> unaltered photo ->
 *   animated caption + character reaction -> Continue Journey button.
 *
 * Supports mouse parallax tilt on the surrounding frame, touch swipe left/right
 * for prev/next navigation, Replay Current Reveal, Close, and Continue Journey.
 */
export function PhotoReveal() {
  const snapshot = useMemoryRegistryState();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const touchStartXRef = useRef<number | null>(null);
  const [tilt, setTilt] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [autoPaused, setAutoPaused] = useState(false);

  const memory = memoryRegistry.getMemoryById(snapshot.activeMemoryId);
  const viewerOpen = snapshot.viewerOpen && Boolean(memory);

  const chapterMemories = memory
    ? memoryRegistry.getMemoriesForChapter(memory.chapterId)
    : [];
  const chapterIdx = memory
    ? chapterMemories.findIndex((m) => m.id === memory.id)
    : -1;
  const hasPrev = chapterIdx > 0;
  const hasNext = chapterIdx >= 0 && chapterIdx < chapterMemories.length - 1;
  const chapter = memory
    ? EXPERIENCE_CONFIG.chapters.find((c) => c.id === memory.chapterId)
    : undefined;
  const isFinaleStop = chapter
    ? chapter.index >= EXPERIENCE_CONFIG.chapters.length - 1
    : false;

  const autoContinueActive =
    viewerOpen &&
    snapshot.autoContinueOnComplete &&
    snapshot.revealPhase === 'ready' &&
    !autoPaused;

  // Keyboard shortcuts strictly scoped to the current stop's photos
  useEffect(() => {
    if (!viewerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        memoryRegistry.closeViewer();
      } else if (e.key === 'ArrowRight') {
        e.stopPropagation();
        memoryRegistry.openNextInChapter(snapshot.autoContinueOnComplete);
      } else if (e.key === 'ArrowLeft') {
        e.stopPropagation();
        memoryRegistry.openPrevInChapter();
      } else if (e.key === 'r' || e.key === 'R') {
        e.stopPropagation();
        memoryRegistry.replayCurrentReveal();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [viewerOpen, snapshot.autoContinueOnComplete]);

  // Reset cursor tilt smoothly whenever active memory changes
  useEffect(() => {
    setTilt({ x: 0, y: 0 });
    setAutoPaused(false);
  }, [snapshot.activeMemoryId, snapshot.revealRunId]);

  // Auto-advance through this stop's photos and auto-continue walking once all are shown
  useEffect(() => {
    if (!autoContinueActive || !memory) return;

    const timer = window.setTimeout(() => {
      if (hasNext) {
        memoryRegistry.openNextInChapter(true);
      } else {
        memoryRegistry.closeViewer();
        if (memory.chapterId === 'magical-playground' && !funZoneController.getSnapshot().active) {
          funZoneController.enterFunZone();
        } else if (memory.chapterId === 'wishing-tree' && !wishingTreeController.getSnapshot().active) {
          wishingTreeController.enterWishingTree();
        } else if (!isFinaleStop) {
          experienceController.completeStationInteraction(true);
        }
      }
    }, AUTO_ADVANCE_DELAY_MS);

    return () => window.clearTimeout(timer);
  }, [autoContinueActive, memory, hasNext, isFinaleStop, snapshot.revealRunId]);

  if (!viewerOpen || !memory) return null;

  const phase = snapshot.revealPhase;
  const showFrame = isPhaseAtLeast(phase, 'emerging');
  const showPhoto = isPhaseAtLeast(phase, 'photo');
  const showCaption = isPhaseAtLeast(phase, 'caption');
  const showContinue = isPhaseAtLeast(phase, 'ready');

  const imageSrc = memoryRegistry.getEffectiveImageSrc(memory.id);
  const record = snapshot.records[memory.id];
  const frameMeta = FRAME_TYPE_META[memory.frameType];
  const variationClass = VARIATION_CLASSES[(memory.displayOrder - 1) % VARIATION_CLASSES.length];

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const blobUrl = URL.createObjectURL(file);
    memoryRegistry.setPreviewPhoto(memory.id, blobUrl);
    e.target.value = '';
  };

  const requestUpload = () => fileInputRef.current?.click();

  const handleContinueJourney = () => {
    // 1. Advance strictly through remaining photos attached to THIS stop
    if (hasNext) {
      memoryRegistry.openNextInChapter(snapshot.autoContinueOnComplete);
      return;
    }

    // 2. All photos at this stop are done — enter Chapter 4 Fun Zone at magical-playground,
    //    or stay in Fun Zone if opened via Mystery Gift, else continue walking
    memoryRegistry.closeViewer();
    if (funZoneController.getSnapshot().active) {
      return;
    }
    if (memory.chapterId === 'magical-playground') {
      funZoneController.enterFunZone();
      return;
    }
    if (memory.chapterId === 'wishing-tree') {
      wishingTreeController.enterWishingTree();
      return;
    }
    if (!isFinaleStop) {
      experienceController.completeStationInteraction(true);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ x: -py * 5.5, y: px * 5.5 });
  };

  const handlePointerLeave = () => {
    setTilt({ x: 0, y: 0 });
    setAutoPaused(false);
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    setAutoPaused(true);
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    setAutoPaused(false);
    const startX = touchStartXRef.current;
    const endX = e.changedTouches[0]?.clientX;
    touchStartXRef.current = null;
    if (startX === null || endX === undefined) return;
    const deltaX = endX - startX;
    if (Math.abs(deltaX) < 55) return;
    if (deltaX < 0 && hasNext) {
      memoryRegistry.openNextInChapter(snapshot.autoContinueOnComplete);
    } else if (deltaX > 0 && hasPrev) {
      memoryRegistry.openPrevInChapter();
    }
  };

  const captionClass = showCaption
    ? 'opacity-100 translate-y-0 transition-all duration-500 ease-out'
    : 'opacity-0 translate-y-2.5 transition-all duration-300 ease-out';

  const frameWrapperKey = `${memory.id}-${snapshot.revealRunId}`;

  const renderFrame = () => {
    switch (memory.frameType) {
      case 'polaroid':
        return (
          <div
            className={`relative rounded-[3px] bg-[#f4eee2] p-3 pb-5 shadow-[0_24px_64px_rgba(0,0,0,0.68)] sm:p-4 sm:pb-6 ${
              showFrame ? `memory-anim-polaroid ${variationClass}` : 'opacity-0 scale-90'
            }`}
          >
            <span
              className="pointer-events-none absolute -top-2.5 left-1/2 h-5 w-16 -translate-x-1/2 -rotate-2 border border-[#f5efe4]/35 bg-[#f0d9a8]/60"
              aria-hidden="true"
            />
            <PhotoSurface
              memory={memory}
              imageSrc={imageSrc}
              record={record}
              visible={showPhoto}
              onRequestUpload={requestUpload}
            />
            <div className={`mt-3.5 max-w-[min(74vw,420px)] text-center ${captionClass}`}>
              <p className="font-display text-sm sm:text-base font-medium leading-snug text-[#1c2333]">
                {memory.caption}
              </p>
              {memory.dateLabel && (
                <p className="mt-1 font-mono text-[11px] text-[#5e6573]">{memory.dateLabel}</p>
              )}
            </div>
          </div>
        );

      case 'golden-frame':
        return (
          <div
            className={`relative rounded-sm border-2 border-[#d4a359] bg-gradient-to-br from-[#2a2217] via-[#171c2b] to-[#261d12] p-3 shadow-[0_0_54px_rgba(240,179,94,0.28),0_24px_64px_rgba(0,0,0,0.74)] sm:p-4 ${
              showFrame ? `memory-anim-gold ${variationClass}` : 'opacity-0 scale-90'
            }`}
          >
            <div className="relative border border-[#f0b35e]/55 p-2 sm:p-3">
              <span className="pointer-events-none absolute -left-1 -top-1 h-3 w-3 border-l-2 border-t-2 border-[#f6cf93]" aria-hidden="true" />
              <span className="pointer-events-none absolute -right-1 -top-1 h-3 w-3 border-r-2 border-t-2 border-[#f6cf93]" aria-hidden="true" />
              <span className="pointer-events-none absolute -bottom-1 -left-1 h-3 w-3 border-b-2 border-l-2 border-[#f6cf93]" aria-hidden="true" />
              <span className="pointer-events-none absolute -bottom-1 -right-1 h-3 w-3 border-b-2 border-r-2 border-[#f6cf93]" aria-hidden="true" />
              <PhotoSurface
                memory={memory}
                imageSrc={imageSrc}
                record={record}
                visible={showPhoto}
                onRequestUpload={requestUpload}
              />
            </div>
            <div className={`mt-3 max-w-[min(74vw,430px)] text-center ${captionClass}`}>
              <p className="font-display text-sm sm:text-base font-medium leading-snug text-[#f5efe4]">
                {memory.caption}
              </p>
              {memory.dateLabel && (
                <p className="mt-1 font-mono text-[11px] text-[#f0b35e]/85">{memory.dateLabel}</p>
              )}
            </div>
          </div>
        );

      case 'glass-bubble':
        return (
          <div
            className={`relative flex flex-col items-center rounded-[2rem] border border-[#c7dcff]/38 bg-[#122038]/84 p-5 shadow-[inset_0_1px_18px_rgba(200,224,255,0.2),0_20px_56px_rgba(0,0,0,0.65)] sm:p-6 ${
              showFrame ? `memory-anim-bubble ${variationClass}` : 'opacity-0 scale-90'
            }`}
          >
            <span
              className="pointer-events-none absolute left-6 top-3 h-10 w-24 -rotate-12 rounded-full bg-gradient-to-br from-[#e7f1ff]/24 to-transparent"
              aria-hidden="true"
            />
            <div className="overflow-hidden rounded-xl border border-[#d6e7ff]/25 bg-[#0b1222]">
              <PhotoSurface
                memory={memory}
                imageSrc={imageSrc}
                record={record}
                visible={showPhoto}
                maxHeightClass="max-h-[45vh]"
                onRequestUpload={requestUpload}
              />
            </div>
            <div className={`mt-3.5 max-w-[min(72vw,400px)] text-center ${captionClass}`}>
              <p className="font-display text-sm sm:text-base font-medium leading-snug text-[#f5efe4]">
                {memory.caption}
              </p>
              {memory.dateLabel && (
                <p className="mt-1 font-mono text-[11px] text-[#a9c4f0]">{memory.dateLabel}</p>
              )}
            </div>
          </div>
        );

      case 'magical-book':
        return (
          <div
            className={`grid max-w-[min(92vw,760px)] grid-cols-1 overflow-hidden rounded-md border border-[#b99564]/45 bg-[#201916] shadow-[0_26px_70px_rgba(0,0,0,0.74)] sm:grid-cols-[minmax(190px,240px)_1fr] ${
              showFrame ? 'memory-anim-book' : 'opacity-0 scale-90'
            }`}
          >
            <div className="flex flex-col justify-between border-b border-[#b99564]/25 bg-[#f2e8d5] p-5 text-[#221d1a] sm:border-b-0 sm:border-r sm:p-6">
              <div className={captionClass}>
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#7a6448]">
                  {chapter?.title ?? 'Memory Folio'}
                </p>
                <p className="mt-3 font-display text-base sm:text-lg font-medium leading-relaxed text-[#1d1815]">
                  {memory.caption}
                </p>
              </div>
              <p className="mt-4 border-t border-[#7a6448]/25 pt-2.5 font-mono text-[11px] text-[#6d5940]">
                {memory.dateLabel ?? 'A Little Journey Into 2027'}
              </p>
            </div>
            <div className="flex items-center justify-center bg-[#efe3cd] p-4 sm:p-5">
              <div className="overflow-hidden rounded-[2px] border border-[#b99564]/35 bg-[#0e1525] p-1 shadow-inner">
                <PhotoSurface
                  memory={memory}
                  imageSrc={imageSrc}
                  record={record}
                  visible={showPhoto}
                  maxHeightClass="max-h-[46vh]"
                  maxWidthClass="max-w-[54vw]"
                  onRequestUpload={requestUpload}
                />
              </div>
            </div>
          </div>
        );

      case 'lantern':
        return (
          <div
            className={`flex flex-col items-center ${
              showFrame ? `memory-anim-lantern ${variationClass}` : 'opacity-0 scale-90'
            }`}
          >
            <div className="h-3.5 w-20 rounded-t-full border border-b-0 border-[#f0b35e]/50 bg-[#231d19]" />
            <div className="h-2.5 w-[min(76vw,360px)] rounded-t-md border border-[#d1a158]/45 bg-[#2a211a]" />
            <div className="relative border-x-2 border-[#c8964c]/65 bg-gradient-to-b from-[#2f2316] via-[#1c1a24] to-[#2e2214] p-3.5 shadow-[0_0_54px_rgba(240,179,94,0.3)] sm:p-4">
              <PhotoSurface
                memory={memory}
                imageSrc={imageSrc}
                record={record}
                visible={showPhoto}
                maxHeightClass="max-h-[45vh]"
                onRequestUpload={requestUpload}
              />
              <div className={`mt-3 max-w-[min(72vw,400px)] text-center ${captionClass}`}>
                <p className="font-display text-sm sm:text-base font-medium leading-snug text-[#f6e8cb]">
                  {memory.caption}
                </p>
              </div>
            </div>
            <div className="h-3 w-[min(76vw,360px)] rounded-b-md border border-[#d1a158]/45 bg-[#2a211a]" />
          </div>
        );

      case 'treasure-chest':
        return (
          <div className="flex flex-col items-center" style={{ perspective: 1100 }}>
            <div
              className={`h-6 w-[min(78vw,390px)] rounded-t-xl border border-b-0 border-[#cfa05e]/55 bg-gradient-to-b from-[#4c301c] to-[#2c1b10] ${
                showFrame ? 'memory-anim-chest-lid' : ''
              }`}
            />
            <div
              className={`relative -mt-2 rounded-md border border-[#cfa05e]/55 bg-gradient-to-b from-[#241812] via-[#141926] to-[#261910] p-3.5 shadow-[0_0_50px_rgba(240,179,94,0.28),0_26px_64px_rgba(0,0,0,0.74)] sm:p-4 ${
                showFrame ? 'memory-anim-chest-rise' : 'opacity-0 scale-90'
              }`}
            >
              <PhotoSurface
                memory={memory}
                imageSrc={imageSrc}
                record={record}
                visible={showPhoto}
                maxHeightClass="max-h-[45vh]"
                onRequestUpload={requestUpload}
              />
              <div className={`mt-3 max-w-[min(72vw,400px)] text-center ${captionClass}`}>
                <p className="font-display text-sm sm:text-base font-medium leading-snug text-[#f5efe4]">
                  {memory.caption}
                </p>
                {memory.dateLabel && (
                  <p className="mt-1 font-mono text-[11px] text-[#f0b35e]/85">{memory.dateLabel}</p>
                )}
              </div>
            </div>
            <div className="relative -mt-1 flex h-5 w-[min(78vw,390px)] items-center justify-center rounded-b-md border border-[#cfa05e]/50 bg-[#3a2415]">
              <span
                className="h-2.5 w-6 rounded-sm border border-[#f6cf93]/75 bg-[#cfa05e]"
                aria-hidden="true"
              />
            </div>
          </div>
        );
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex flex-col items-center justify-center bg-[#060a13]/82 px-4 py-6"
      role="dialog"
      aria-modal="true"
      aria-label={`Memory ${memory.displayOrder}: ${memory.subCaption ?? memory.id}`}
      onClick={() => memoryRegistry.closeViewer()}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Top minimal meta & Close control — scoped strictly to this stop */}
      <div
        className="mb-3 flex w-full max-w-[min(92vw,760px)] items-center justify-between gap-3 text-xs text-[#b3bdcf]"
        onClick={(e) => e.stopPropagation()}
      >
        <p className="tabular-nums truncate">
          <span className="font-medium text-[#f0b35e]">
            {chapter?.title ?? 'Memory Stop'}
          </span>
          <span className="mx-2 text-[#7b879e]" aria-hidden="true">
            ·
          </span>
          <span className="text-[#f5efe4]">
            Photo {chapterIdx + 1} / {chapterMemories.length}
          </span>
          <span className="hidden sm:inline text-[#7b879e]">
            {' '}· Memory #{memory.displayOrder} of {snapshot.orderedIds.length} · {frameMeta.shortLabel}
          </span>
        </p>

        <button
          type="button"
          onClick={() => memoryRegistry.closeViewer()}
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[#f5efe4]/15 bg-[#0e1525] text-[#f5efe4] transition-colors hover:border-[#f0b35e]/60 cursor-pointer"
          aria-label="Close memory"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Centered interactive frame stage with subtle cursor parallax & pause-on-hover */}
      <div
        key={frameWrapperKey}
        onClick={(e) => {
          e.stopPropagation();
          if (phase !== 'ready') {
            memoryRegistry.skipRevealAnimation();
          }
        }}
        onPointerEnter={(e) => {
          if (e.pointerType !== 'touch') setAutoPaused(true);
        }}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className="transition-transform duration-200 ease-out"
        style={{
          transform: `perspective(1200px) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`,
        }}
      >
        {renderFrame()}
      </div>

      {/* Minimal dot indicators strictly for this stop's photos */}
      {chapterMemories.length > 1 && (
        <div
          className="mt-4 flex items-center justify-center gap-2"
          onClick={(e) => e.stopPropagation()}
          role="tablist"
          aria-label={`Photos at ${chapter?.title ?? 'this stop'}`}
        >
          {chapterMemories.map((item, idx) => {
            const active = item.id === memory.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                aria-label={`Show photo ${idx + 1} of ${chapterMemories.length} at this stop`}
                onClick={() => memoryRegistry.openMemory(item.id, snapshot.autoContinueOnComplete)}
                className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                  active ? 'w-6 bg-[#f0b35e]' : 'w-2 bg-[#f5efe4]/28 hover:bg-[#f5efe4]/55'
                }`}
              />
            );
          })}
        </div>
      )}

      {/* Bottom controls: Previous, Replay, Next (strictly within this stop), and Continue */}
      <div
        className="mt-3.5 flex flex-wrap items-center justify-center gap-2.5"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={() => memoryRegistry.openPrevInChapter()}
          disabled={!hasPrev}
          className="inline-flex h-10 items-center gap-1 rounded-md border border-[#f5efe4]/15 bg-[#0e1525] px-3 text-xs font-medium text-[#f5efe4] transition-colors hover:border-[#f0b35e]/60 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
          aria-label="Previous photo at this stop"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          <span className="hidden sm:inline">Prev</span>
        </button>

        <button
          type="button"
          onClick={() => memoryRegistry.replayCurrentReveal()}
          className="inline-flex h-10 items-center gap-1.5 rounded-md border border-[#f5efe4]/15 bg-[#0e1525] px-3 text-xs font-medium text-[#b3bdcf] transition-colors hover:border-[#f0b35e]/50 hover:text-[#f5efe4] cursor-pointer"
          aria-label="Replay current reveal"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Replay</span>
        </button>

        <button
          type="button"
          onClick={() => memoryRegistry.openNextInChapter(snapshot.autoContinueOnComplete)}
          disabled={!hasNext}
          className="inline-flex h-10 items-center gap-1 rounded-md border border-[#f5efe4]/15 bg-[#0e1525] px-3 text-xs font-medium text-[#f5efe4] transition-colors hover:border-[#f0b35e]/60 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
          aria-label="Next photo at this stop"
        >
          <span className="hidden sm:inline">Next</span>
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={handleContinueJourney}
          className={`relative inline-flex h-10 items-center gap-1.5 overflow-hidden rounded-md bg-[#f0b35e] px-4 text-xs font-semibold text-[#0b1120] transition-all duration-300 hover:bg-[#f6cf93] cursor-pointer ${
            showContinue ? 'opacity-100 translate-y-0' : 'opacity-45 translate-y-1'
          }`}
        >
          <span>
            {hasNext
              ? `Next Photo (${chapterIdx + 2}/${chapterMemories.length})`
              : isFinaleStop
                ? 'Finish Finale'
                : 'Continue Walk'}
          </span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
          {autoContinueActive && (
            <span
              key={`timer-${memory.id}-${snapshot.revealRunId}`}
              className="pointer-events-none absolute inset-x-0 bottom-0 h-[3px] origin-left bg-[#0b1120]/35"
              style={{
                animation: `memory-auto-progress ${AUTO_ADVANCE_DELAY_MS}ms linear forwards`,
              }}
              aria-hidden="true"
            />
          )}
        </button>
      </div>
    </div>
  );
}
