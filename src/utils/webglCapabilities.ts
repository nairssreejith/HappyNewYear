import type { QualityTier, WebGLCapabilities } from '../types/experience';

/**
 * Probes WebGL2/WebGL1 availability, detects software renderers (SwiftShader,
 * llvmpipe, WARP) via the renderer string, and classifies device quality tier.
 *
 * IMPORTANT: `isSoftwareGl` is used ONLY to scale rendering cost (pixel ratio,
 * shadows, antialiasing). Scene content, layout, and UI stay identical.
 */
export function detectWebGLCapabilities(): WebGLCapabilities {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return {
      supported: false,
      isSoftwareGl: false,
      tier: 'unavailable',
      rendererName: 'Unavailable',
      maxTextureSize: 0,
      prefersReducedMotion: false,
      contextLost: false,
      reason: 'Browser rendering environment unavailable.',
    };
  }

  const prefersReducedMotion =
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

  const canvas = document.createElement('canvas');
  let gl: WebGL2RenderingContext | WebGLRenderingContext | null = null;

  try {
    gl =
      (canvas.getContext('webgl2', { failIfMajorPerformanceCaveat: false }) as WebGL2RenderingContext | null) ??
      (canvas.getContext('webgl', { failIfMajorPerformanceCaveat: false }) as WebGLRenderingContext | null);
  } catch {
    gl = null;
  }

  if (!gl) {
    return {
      supported: false,
      isSoftwareGl: false,
      tier: 'unavailable',
      rendererName: 'No WebGL context',
      maxTextureSize: 0,
      prefersReducedMotion,
      contextLost: false,
      reason: 'Your device or browser does not expose WebGL graphics.',
    };
  }

  let rendererName = 'Standard GPU';
  let maxTextureSize = 2048;

  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    rendererName = String(gl.getParameter(param) ?? 'Standard GPU');
    maxTextureSize = Number(gl.getParameter(gl.MAX_TEXTURE_SIZE) ?? 2048);
  } catch {
    rendererName = 'Standard GPU';
  } finally {
    // Release the probe context immediately so we never exhaust browser slots
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  }

  const isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererName);
  const isSmallScreen = Math.min(window.innerWidth, window.innerHeight) < 640;
  const deviceMemory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  const lowMemory = typeof deviceMemory === 'number' && deviceMemory <= 2;

  let tier: QualityTier = 'high';
  if (isSoftwareGl || maxTextureSize < 2048) {
    tier = 'limited';
  } else if (isSmallScreen || lowMemory || maxTextureSize < 4096) {
    tier = 'balanced';
  }

  return {
    supported: true,
    isSoftwareGl,
    tier,
    rendererName,
    maxTextureSize,
    prefersReducedMotion,
    contextLost: false,
  };
}
