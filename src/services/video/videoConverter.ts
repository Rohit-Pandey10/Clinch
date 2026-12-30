import {
  VideoConversionOptions,
  buildFFmpegArgs,
  buildVideoOutputName,
  getInputExtension,
  getVideoFormatInfo,
} from './videoArgs';

export interface VideoConversionResult {
  blob: Blob;
  url: string;
  outputName: string;
  outputMime: string;
  outputSize: number;
  sourceSize: number;
  durationMs: number;
}

interface FFmpegInstance {
  load(config?: { coreURL?: string; wasmURL?: string }): Promise<boolean>;
  writeFile(path: string, data: Uint8Array): Promise<boolean>;
  readFile(path: string): Promise<Uint8Array | string>;
  deleteFile(path: string): Promise<boolean>;
  exec(args: string[]): Promise<number>;
  terminate(): void;
  on(event: 'progress', cb: (evt: { progress: number; time: number }) => void): void;
  on(event: 'log', cb: (evt: { message: string }) => void): void;
  off(event: 'progress', cb: (evt: { progress: number; time: number }) => void): void;
  off(event: 'log', cb: (evt: { message: string }) => void): void;
}

let ffmpegInstance: FFmpegInstance | null = null;
let loadPromise: Promise<FFmpegInstance> | null = null;

async function getFFmpeg(onStage?: (text: string) => void): Promise<FFmpegInstance> {
  if (ffmpegInstance) return ffmpegInstance;
  if (loadPromise) return loadPromise;

  loadPromise = (async () => {
    onStage?.('Loading local video engine (~31 MB, cached by browser)…');
    const [{ FFmpeg }, { toBlobURL }] = await Promise.all([
      import('@ffmpeg/ffmpeg'),
      import('@ffmpeg/util'),
    ]);

    const ffmpeg = new FFmpeg() as unknown as FFmpegInstance;
    const baseURL = '/ffmpeg';
    const [coreURL, wasmURL] = await Promise.all([
      toBlobURL(`${baseURL}/ffmpeg-core.js`, 'text/javascript'),
      toBlobURL(`${baseURL}/ffmpeg-core.wasm`, 'application/wasm'),
    ]);

    await ffmpeg.load({ coreURL, wasmURL });
    ffmpegInstance = ffmpeg;
    return ffmpeg;
  })();

  try {
    return await loadPromise;
  } catch (err) {
    loadPromise = null;
    ffmpegInstance = null;
    throw err;
  }
}

export function terminateVideoEngine(): void {
  if (ffmpegInstance) {
    try {
      ffmpegInstance.terminate();
    } catch {
      // Ignore termination errors
    }
    ffmpegInstance = null;
  }
  loadPromise = null;
}

/**
 * Converts a video file 100% locally using single-threaded FFmpeg WASM.
 * Works without SharedArrayBuffer / COEP headers and keeps zero server uploads.
 */
export async function convertVideoFile(
  file: File,
  options: VideoConversionOptions,
  callbacks?: {
    onProgress?: (percent: number) => void;
    onStage?: (text: string) => void;
    signal?: AbortSignal;
  }
): Promise<VideoConversionResult> {
  if (callbacks?.signal?.aborted) {
    throw new Error('Conversion cancelled.');
  }

  const startedAt = performance.now();
  const ffmpeg = await getFFmpeg(callbacks?.onStage);

  if (callbacks?.signal?.aborted) {
    throw new Error('Conversion cancelled.');
  }

  const jobId = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const inExt = getInputExtension(file.name);
  const fmtInfo = getVideoFormatInfo(options.outputFormat);
  const inputPath = `in-${jobId}.${inExt}`;
  const outputPath = `out-${jobId}.${fmtInfo.ext}`;

  const logs: string[] = [];
  const handleLog = ({ message }: { message: string }) => {
    if (logs.length > 40) logs.shift();
    logs.push(message);
  };
  const handleProgress = ({ progress }: { progress: number }) => {
    if (Number.isFinite(progress)) {
      const pct = Math.max(0, Math.min(99, Math.round(progress * 100)));
      callbacks?.onProgress?.(pct);
    }
  };

  const onAbort = () => {
    terminateVideoEngine();
  };
  callbacks?.signal?.addEventListener('abort', onAbort, { once: true });

  ffmpeg.on('log', handleLog);
  ffmpeg.on('progress', handleProgress);

  try {
    callbacks?.onStage?.('Reading video into memory…');
    const bytes = new Uint8Array(await file.arrayBuffer());
    await ffmpeg.writeFile(inputPath, bytes);

    const args = buildFFmpegArgs(inputPath, outputPath, options);
    callbacks?.onStage?.(`Converting to ${fmtInfo.label}…`);

    const exitCode = await ffmpeg.exec(args);
    if (callbacks?.signal?.aborted) {
      throw new Error('Conversion cancelled.');
    }
    if (exitCode !== 0) {
      const tail = logs.slice(-4).join(' ');
      throw new Error(
        `Video conversion failed${tail ? `: ${tail.slice(0, 180)}` : '.'}`
      );
    }

    const outputData = await ffmpeg.readFile(outputPath);
    if (typeof outputData === 'string' || outputData.byteLength === 0) {
      throw new Error('Conversion produced an empty output file.');
    }

    const copied = new Uint8Array(outputData.byteLength);
    copied.set(outputData);
    const blob = new Blob([copied.buffer], { type: fmtInfo.mime });
    callbacks?.onProgress?.(100);

    return {
      blob,
      url: URL.createObjectURL(blob),
      outputName: buildVideoOutputName(file.name, options.outputFormat),
      outputMime: fmtInfo.mime,
      outputSize: blob.size,
      sourceSize: file.size,
      durationMs: Math.round(performance.now() - startedAt),
    };
  } finally {
    callbacks?.signal?.removeEventListener('abort', onAbort);
    try {
      ffmpeg.off('log', handleLog);
      ffmpeg.off('progress', handleProgress);
      await ffmpeg.deleteFile(inputPath);
      await ffmpeg.deleteFile(outputPath);
    } catch {
      // Engine may already be terminated on cancel
    }
  }
}
