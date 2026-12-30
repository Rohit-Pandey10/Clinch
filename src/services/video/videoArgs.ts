/**
 * Pure, dependency-free FFmpeg command builders, format metadata, and timestamp helpers
 * for Clinch's client-side Video Converter.
 */

export type VideoOutputFormat = 'mp4' | 'webm' | 'mov' | 'mkv' | 'gif' | 'mp3' | 'wav' | 'm4a';
export type VideoQualityPreset = 'high' | 'balanced' | 'small';
export type VideoResolutionPreset = 'original' | '1080' | '720' | '480' | '360';

export interface VideoConversionOptions {
  outputFormat: VideoOutputFormat;
  quality: VideoQualityPreset;
  resolution: VideoResolutionPreset;
  fps: number | 'original';
  mute: boolean;
  startTime?: string; // e.g. "00:05" or "5"
  endTime?: string;   // e.g. "00:15" or "15"
  gifWidth: number;   // e.g. 480
  gifFps: number;     // e.g. 12
}

export interface VideoFormatInfo {
  id: VideoOutputFormat;
  label: string;
  ext: string;
  mime: string;
  kind: 'video' | 'gif' | 'audio';
  hint: string;
}

export const VIDEO_FORMATS: VideoFormatInfo[] = [
  { id: 'mp4', label: 'MP4', ext: 'mp4', mime: 'video/mp4', kind: 'video', hint: 'Universal H.264' },
  { id: 'webm', label: 'WebM', ext: 'webm', mime: 'video/webm', kind: 'video', hint: 'Web VP8/Opus' },
  { id: 'mov', label: 'MOV', ext: 'mov', mime: 'video/quicktime', kind: 'video', hint: 'QuickTime' },
  { id: 'mkv', label: 'MKV', ext: 'mkv', mime: 'video/x-matroska', kind: 'video', hint: 'Matroska' },
  { id: 'gif', label: 'GIF', ext: 'gif', mime: 'image/gif', kind: 'gif', hint: 'Animated loop' },
  { id: 'mp3', label: 'MP3', ext: 'mp3', mime: 'audio/mpeg', kind: 'audio', hint: 'Audio only' },
  { id: 'm4a', label: 'M4A', ext: 'm4a', mime: 'audio/mp4', kind: 'audio', hint: 'AAC audio' },
  { id: 'wav', label: 'WAV', ext: 'wav', mime: 'audio/wav', kind: 'audio', hint: 'Lossless audio' },
];

export function getVideoFormatInfo(format: VideoOutputFormat): VideoFormatInfo {
  return VIDEO_FORMATS.find((f) => f.id === format) || VIDEO_FORMATS[0];
}

export function isVideoFileName(fileName: string): boolean {
  return /\.(mp4|mov|m4v|webm|mkv|avi|wmv|flv|3gp|ogv|mpeg|mpg)$/i.test(fileName || '');
}

export function getInputExtension(fileName: string): string {
  const match = /\.([a-zA-Z0-9]+)$/.exec(fileName || '');
  return match ? match[1].toLowerCase() : 'mp4';
}

export function buildVideoOutputName(sourceName: string, outputFormat: VideoOutputFormat): string {
  const base = (sourceName || 'video').replace(/\.[^.]+$/, '') || 'video';
  return `${base}.${outputFormat}`;
}

/**
 * Parses a timestamp like "90", "1:30", or "01:02:03.5" into seconds.
 * Returns null if blank or invalid.
 */
export function parseTimestampSeconds(input?: string): number | null {
  const trimmed = (input || '').trim();
  if (!trimmed) return null;

  if (/^\d+(\.\d+)?$/.test(trimmed)) {
    const val = Number(trimmed);
    return Number.isFinite(val) && val >= 0 ? val : null;
  }

  const parts = trimmed.split(':').map((p) => Number(p));
  if (parts.some((n) => !Number.isFinite(n) || n < 0)) return null;

  if (parts.length === 2) {
    return parts[0] * 60 + parts[1];
  }
  if (parts.length === 3) {
    return parts[0] * 3600 + parts[1] * 60 + parts[2];
  }
  return null;
}

export function formatSecondsClock(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${m}:${String(s).padStart(2, '0')}`;
}

const H264_CRF: Record<VideoQualityPreset, string> = {
  high: '20',
  balanced: '26',
  small: '32',
};

const VP8_BITRATE: Record<VideoQualityPreset, string> = {
  high: '2M',
  balanced: '1M',
  small: '500k',
};

const AUDIO_BITRATE: Record<VideoQualityPreset, string> = {
  high: '192k',
  balanced: '128k',
  small: '96k',
};

function buildScaleFilter(resolution: VideoResolutionPreset): string | null {
  if (resolution === 'original') {
    // Ensure even dimensions for yuv420p H.264 encoders
    return 'scale=trunc(iw/2)*2:trunc(ih/2)*2';
  }
  // Never upscale; keep aspect ratio and force even dimensions
  return `scale='trunc(min(iw,${resolution}*iw/ih)/2)*2':'trunc(min(ih,${resolution})/2)*2'`;
}

/**
 * Constructs safe, deterministic FFmpeg CLI arguments for virtual-FS execution.
 */
export function buildFFmpegArgs(
  inputPath: string,
  outputPath: string,
  options: VideoConversionOptions
): string[] {
  const args: string[] = [];

  const startSec = parseTimestampSeconds(options.startTime);
  const endSec = parseTimestampSeconds(options.endTime);

  // Place -ss before -i for fast seek
  if (startSec !== null && startSec > 0) {
    args.push('-ss', String(startSec));
  }

  args.push('-i', inputPath);

  if (endSec !== null) {
    const startVal = startSec ?? 0;
    if (endSec > startVal) {
      args.push('-t', String(Number((endSec - startVal).toFixed(3))));
    }
  }

  const fmt = options.outputFormat;

  // Audio-only outputs
  if (fmt === 'mp3') {
    args.push('-vn', '-c:a', 'libmp3lame', '-b:a', AUDIO_BITRATE[options.quality], '-y', outputPath);
    return args;
  }
  if (fmt === 'wav') {
    args.push('-vn', '-c:a', 'pcm_s16le', '-ar', '44100', '-y', outputPath);
    return args;
  }
  if (fmt === 'm4a') {
    args.push('-vn', '-c:a', 'aac', '-b:a', AUDIO_BITRATE[options.quality], '-movflags', '+faststart', '-y', outputPath);
    return args;
  }

  // Animated GIF (palettegen + paletteuse for crisp colors)
  if (fmt === 'gif') {
    const fps = Math.max(4, Math.min(24, Math.round(options.gifFps || 12)));
    const width = Math.max(160, Math.min(1080, Math.round(options.gifWidth || 480)));
    const filter = `fps=${fps},scale=${width}:-1:flags=lanczos,split[s0][s1];[s0]palettegen=stats_mode=diff[p];[s1][p]paletteuse=dither=bayer:bayer_scale=3`;
    args.push('-vf', filter, '-loop', '0', '-y', outputPath);
    return args;
  }

  // Video outputs (MP4, MOV, MKV, WebM)
  const vfParts: string[] = [];
  if (options.fps !== 'original') {
    vfParts.push(`fps=${options.fps}`);
  }
  const scale = buildScaleFilter(options.resolution);
  if (scale) vfParts.push(scale);

  if (vfParts.length > 0) {
    args.push('-vf', vfParts.join(','));
  }

  if (fmt === 'webm') {
    // VP8 encodes markedly faster than VP9 in single-threaded WASM while keeping solid quality
    args.push('-c:v', 'libvpx', '-b:v', VP8_BITRATE[options.quality], '-deadline', 'realtime', '-cpu-used', '4');
    if (options.mute) {
      args.push('-an');
    } else {
      args.push('-c:a', 'libopus', '-b:a', AUDIO_BITRATE[options.quality]);
    }
    args.push('-y', outputPath);
    return args;
  }

  // H.264 containers (mp4, mov, mkv)
  args.push(
    '-c:v',
    'libx264',
    '-preset',
    'ultrafast',
    '-crf',
    H264_CRF[options.quality],
    '-pix_fmt',
    'yuv420p'
  );

  if (options.mute) {
    args.push('-an');
  } else {
    args.push('-c:a', 'aac', '-b:a', AUDIO_BITRATE[options.quality]);
  }

  if (fmt === 'mp4' || fmt === 'mov') {
    args.push('-movflags', '+faststart');
  }

  args.push('-y', outputPath);
  return args;
}
