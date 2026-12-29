import * as THREE from 'three';
import { EXPERIENCE_CONFIG } from '../data/experienceConfig';
import type {
  CameraKeyframe,
  CameraPreset,
  ChapterConfig,
  Vec3Tuple,
} from '../types/experience';
import { getChapterAnchorPlacement, sampleTrailPose, STORY_CURVE } from './splinePath';

export interface StoryWaypoint {
  id: string;
  index: number;
  t: number;
  label: string;
  pauseOnArrival: boolean;
  hasInteractivePhoto: boolean;
}

export interface PairFormationPose {
  center: Vec3Tuple;
  rotationY: number;
  sreejith: { position: Vec3Tuple; rotationY: number };
  aswathy: { position: Vec3Tuple; rotationY: number };
}

/**
 * Reusable Arc-Length Path & Waypoint System.
 *
 * Guarantees consistent walking speed in meters/second along curved splines,
 * synchronized side-by-side pair movement, deterministic station crossing
 * detection, and cinematic camera framing for all 6 shot types.
 */
export class StoryPathSystem {
  public readonly curve: THREE.CatmullRomCurve3;
  public readonly totalLengthMeters: number;
  public readonly waypoints: StoryWaypoint[];

  constructor(curve: THREE.CatmullRomCurve3, chapters: ChapterConfig[]) {
    this.curve = curve;
    this.totalLengthMeters = Math.max(1, curve.getLength());
    this.waypoints = chapters.map((ch) => ({
      id: ch.id,
      index: ch.index,
      t: ch.splineProgress,
      label: ch.title,
      // Automatically pause at memory stops and finale; prologue waits for user start
      pauseOnArrival: ch.index > 0,
      hasInteractivePhoto: Boolean(ch.photo),
    }));
  }

  /**
   * Advances normalized spline progress [0, 1] by an exact arc-length distance
   * in meters so walking speed remains natural and uniform around every bend.
   */
  public advanceByDistance(currentT: number, distanceMeters: number): number {
    const dt = distanceMeters / this.totalLengthMeters;
    return THREE.MathUtils.clamp(currentT + dt, 0, 1);
  }

  /**
   * Computes synchronized side-by-side formation transforms for both characters
   * so they genuinely walk together along the shared path centerline.
   */
  public getFormationPose(
    t: number,
    leftLaneOffset: number,
    rightLaneOffset: number,
  ): PairFormationPose {
    const center = sampleTrailPose(t, 0);
    const leftPose = sampleTrailPose(t, leftLaneOffset);
    const rightPose = sampleTrailPose(t, rightLaneOffset);

    return {
      center: center.position,
      rotationY: center.rotationY,
      sreejith: {
        position: leftPose.position,
        rotationY: leftPose.rotationY,
      },
      aswathy: {
        position: rightPose.position,
        rotationY: rightPose.rotationY,
      },
    };
  }

  /**
   * Detects the first unvisited waypoint whose `t` threshold was crossed
   * between `prevT` and `nextT` so stations are never skipped during fast frames.
   */
  public findCrossedWaypoint(
    prevT: number,
    nextT: number,
    visitedIndices: ReadonlyArray<number>,
  ): StoryWaypoint | null {
    if (nextT <= prevT) return null;
    for (const wp of this.waypoints) {
      if (!wp.pauseOnArrival) continue;
      if (visitedIndices.includes(wp.index)) continue;
      if (prevT < wp.t && nextT >= wp.t) {
        return wp;
      }
    }
    return null;
  }

  /**
   * Finds the next waypoint strictly ahead of current normalized progress `t`.
   */
  public getNextWaypoint(currentIndex: number): StoryWaypoint | null {
    return this.waypoints[currentIndex + 1] ?? null;
  }

  /**
   * Computes exact world-space camera position & target keyframes for every
   * supported cinematic shot preset relative to the walking pair.
   */
  public computeCameraShot(
    preset: CameraPreset,
    t: number,
    activeChapter?: ChapterConfig,
    customFocus?: CameraKeyframe | null,
  ): CameraKeyframe {
    if (customFocus && preset === 'focus') {
      return customFocus;
    }

    const center = sampleTrailPose(t, 0);
    const [cx, cy, cz] = center.position;
    const [tx, , tz] = center.tangent;
    const [rx, , rz] = center.right;

    switch (preset) {
      case 'tracking':
        // Smooth rear third-person tracking shot behind the walking pair
        return {
          position: [cx - tx * 6.8 + rx * 0.6, cy + 2.75, cz - tz * 6.8 + rz * 0.6],
          target: [cx + tx * 2.8, cy + 1.35, cz + tz * 2.8],
        };

      case 'side':
        // Cinematic lateral side view framing both friends walking together
        return {
          position: [cx + rx * 6.6 - tx * 0.8, cy + 2.25, cz + rz * 6.6 - tz * 0.8],
          target: [cx + tx * 0.5, cy + 1.25, cz + tz * 0.5],
        };

      case 'closeup':
        // Intimate front-3/4 close-up highlighting facial expressions & companionship
        return {
          position: [cx + tx * 3.8 + rx * 1.9, cy + 1.78, cz + tz * 3.8 + rz * 1.9],
          target: [cx, cy + 1.3, cz],
        };

      case 'overview':
        return EXPERIENCE_CONFIG.cameras.overview;

      case 'focus': {
        if (activeChapter?.photo) {
          const anchor = getChapterAnchorPlacement(
            activeChapter.splineProgress,
            activeChapter.side,
            activeChapter.lateralOffset,
          );
          const sideSign = activeChapter.side === 'right' ? 1 : -1;
          return {
            position: [
              cx - rx * sideSign * 3.8 - tx * 4.4,
              cy + 2.55,
              cz - rz * sideSign * 3.8 - tz * 4.4,
            ],
            target: [anchor.position[0] * 0.55 + cx * 0.45, 1.72, anchor.position[2] * 0.55 + cz * 0.45],
          };
        }
        if (activeChapter?.cameraFocus) {
          return activeChapter.cameraFocus;
        }
        return {
          position: [cx - tx * 5.6 + rx * 2.8, cy + 2.6, cz - tz * 5.6 + rz * 2.8],
          target: [cx, cy + 1.35, cz],
        };
      }

      case 'establishing':
      default: {
        if (activeChapter?.cameraFocus && Math.abs(t - activeChapter.splineProgress) < 0.06) {
          return activeChapter.cameraFocus;
        }
        // Wide establishing shot pulling gently ahead and above the corridor
        return {
          position: [cx + rx * 6.2 - tx * 8.4, cy + 4.4, cz + rz * 6.2 - tz * 8.4],
          target: [cx + tx * 3.2, cy + 1.5, cz + tz * 3.2],
        };
      }
    }
  }
}

export const storyPathSystem = new StoryPathSystem(STORY_CURVE, EXPERIENCE_CONFIG.chapters);
