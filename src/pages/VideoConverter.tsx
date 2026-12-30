import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useLocation } from 'react-router-dom';
import { LOCAL_LIMITS } from '../config/limits';
import {
  Download,
  RefreshCw,
  Check,
  AlertCircle,
  VolumeX,
  Volume2,
} from 'lucide-react';
import { ToolLayout } from '../components/tools/ToolLayout';
import { FileDropzone } from '../components/upload/FileDropzone';
import { Button } from '../components/common/Button';
import { ProcessingIndicator } from '../components/processing/ProcessingIndicator';
import { formatFileSize } from '../utils/formatFileSize';
import { downloadFile } from '../utils/download';
import {
  VIDEO_FORMATS,
  VideoConversionOptions,
  VideoOutputFormat,
  VideoQualityPreset,
  VideoResolutionPreset,
  formatSecondsClock,
  getVideoFormatInfo,
  isVideoFileName,
} from '../services/video/videoArgs';
import {
  VideoConversionResult,
  convertVideoFile,
  terminateVideoEngine,
} from '../services/video/videoConverter';

const DEFAULT_OPTIONS: VideoConversionOptions = {
  outputFormat: 'mp4',
  quality: 'balanced',
  resolution: 'original',
  fps: 'original',
  mute: false,
  startTime: '',
  endTime: '',
  gifWidth: 480,
  gifFps: 12,
};

const QUICK_PRESETS: { label: string; apply: Partial<VideoConversionOptions> }[] = [
  { label: 'MOV → MP4', apply: { outputFormat: 'mp4', quality: 'balanced', resolution: 'original' } },
  { label: 'Compress MP4', apply: { outputFormat: 'mp4', quality: 'small', resolution: '720' } },
  { label: 'Video → GIF', apply: { outputFormat: 'gif', gifWidth: 480, gifFps: 12 } },
  { label: 'To WebM', apply: { outputFormat: 'webm', quality: 'balanced' } },
  { label: 'Extract MP3', apply: { outputFormat: 'mp3', quality: 'high' } },
  { label: 'Mute video', apply: { outputFormat: 'mp4', mute: true, quality: 'balanced' } },
];

export const VideoConverter: React.FC = () => {
  const location = useLocation();
  const [file, setFile] = useState<File | null>(null);
  const [sourceUrl, setSourceUrl] = useState<string | null>(null);
  const [durationSec, setDurationSec] = useState<number>(0);
  const [options, setOptions] = useState<VideoConversionOptions>(DEFAULT_OPTIONS);

  const [status, setStatus] = useState<'idle' | 'processing' | 'done' | 'error'>('idle');
  const [progress, setProgress] = useState(0);
  const [stageText, setStageText] = useState('Preparing…');
  const [errorMessage, setErrorMessage] = useState('');
  const [result, setResult] = useState<VideoConversionResult | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const sourceUrlRef = useRef<string | null>(null);
  const resultUrlRef = useRef<string | null>(null);

  useEffect(() => {
    sourceUrlRef.current = sourceUrl;
  }, [sourceUrl]);

  useEffect(() => {
    resultUrlRef.current = result?.url || null;
  }, [result]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      if (sourceUrlRef.current) URL.revokeObjectURL(sourceUrlRef.current);
      if (resultUrlRef.current) URL.revokeObjectURL(resultUrlRef.current);
    };
  }, []);

  const handleFileSelected = useCallback((files: File[]) => {
    if (!files || files.length === 0) return;
    const selected = files[0];
    if (!selected.type.startsWith('video/') && !isVideoFileName(selected.name)) {
      setErrorMessage('Please choose a video file (MP4, MOV, WebM, MKV, AVI, M4V, WMV, or FLV).');
      setStatus('error');
      return;
    }

    if (sourceUrlRef.current) URL.revokeObjectURL(sourceUrlRef.current);
    if (resultUrlRef.current) URL.revokeObjectURL(resultUrlRef.current);

    setFile(selected);
    setSourceUrl(URL.createObjectURL(selected));
    setDurationSec(0);
    setResult(null);
    setErrorMessage('');
    setStatus('idle');
    setProgress(0);
  }, []);

  useEffect(() => {
    const state = location.state as { initialFiles?: File[] } | null;
    if (state?.initialFiles && state.initialFiles.length > 0) {
      handleFileSelected(state.initialFiles);
      window.history.replaceState({}, document.title);
    }
  }, [location.state, handleFileSelected]);

  const handleConvert = async () => {
    if (!file) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    if (resultUrlRef.current) {
      URL.revokeObjectURL(resultUrlRef.current);
      setResult(null);
    }

    setStatus('processing');
    setProgress(2);
    setStageText('Starting conversion…');
    setErrorMessage('');

    try {
      const converted = await convertVideoFile(file, options, {
        signal: controller.signal,
        onProgress: setProgress,
        onStage: setStageText,
      });
      setResult(converted);
      setStatus('done');
    } catch (err) {
      if (controller.signal.aborted) {
        setStatus('idle');
        setProgress(0);
        return;
      }
      setErrorMessage(err instanceof Error ? err.message : 'Video conversion failed.');
      setStatus('error');
    }
  };

  const handleCancel = () => {
    abortRef.current?.abort();
    terminateVideoEngine();
    setStatus('idle');
    setProgress(0);
  };

  const handleReset = () => {
    abortRef.current?.abort();
    if (sourceUrlRef.current) URL.revokeObjectURL(sourceUrlRef.current);
    if (resultUrlRef.current) URL.revokeObjectURL(resultUrlRef.current);
    setFile(null);
    setSourceUrl(null);
    setResult(null);
    setDurationSec(0);
    setErrorMessage('');
    setStatus('idle');
    setProgress(0);
    setOptions(DEFAULT_OPTIONS);
  };

  const fmtInfo = getVideoFormatInfo(options.outputFormat);
  const deltaPct =
    result && result.sourceSize > 0
      ? Math.round(((result.outputSize - result.sourceSize) / result.sourceSize) * 100)
      : 0;

  return (
    <ToolLayout
      title="Video Converter"
      description="Convert, compress, trim, mute, or extract audio from MP4, MOV, WebM, MKV, AVI, and GIF directly in your browser."
    >
      {status === 'processing' && (
        <ProcessingIndicator
          progress={progress}
          statusText={stageText}
          subText="Processing runs locally in your browser. Longer videos take more time on CPU."
          onCancel={handleCancel}
        />
      )}

      {status === 'error' && (
        <div
          role="alert"
          className="crop-mark-sheet paper-sheet-shadow p-6 text-center space-y-4 max-w-lg mx-auto"
        >
          <span className="crop-marks-bottom" aria-hidden="true" />
          <div className="w-10 h-10 rounded-control bg-[var(--danger-bg)] text-[var(--danger-fg)] flex items-center justify-center mx-auto">
            <AlertCircle className="w-5 h-5" />
          </div>
          <p className="text-body-sm text-[var(--text-2)]">{errorMessage}</p>
          <div className="flex items-center justify-center gap-2">
            {file && (
              <Button variant="secondary" size="md" onClick={() => setStatus('idle')}>
                Back to settings
              </Button>
            )}
            <Button variant="primary" size="md" onClick={handleReset}>
              Choose another file
            </Button>
          </div>
        </div>
      )}

      {status === 'idle' && !file && (
        <div className="space-y-3">
          <FileDropzone
            onFilesSelected={handleFileSelected}
            multiple={false}
            accept=".mp4,.mov,.m4v,.webm,.mkv,.avi,.wmv,.flv,.3gp,.ogv,.mpeg,.mpg,video/*"
            title="Select a video file"
            acceptedSentence={`MP4, MOV, WebM, MKV, AVI, M4V, WMV, FLV · Best under ${LOCAL_LIMITS.videoRecommendedMB} MB`}
          />
          <p className="font-mono text-xs text-[var(--text-3)] text-center tabular-nums">
            Loads ~31 MB local FFmpeg module once on first conversion
          </p>
        </div>
      )}

      {status === 'idle' && file && (
        <div className="space-y-6">
          {/* Source Preview Sheet */}
          <div className="crop-mark-sheet paper-sheet-shadow p-4 sm:p-5 space-y-3">
            <span className="crop-marks-bottom" aria-hidden="true" />
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[var(--border-subtle)]">
              <div className="min-w-0">
                <div className="font-headline text-sm font-semibold text-[var(--text-1)] truncate max-w-[360px]">
                  {file.name}
                </div>
                <div className="font-mono text-xs text-[var(--text-3)] tabular-nums">
                  {formatFileSize(file.size)}
                  {durationSec > 0 ? ` · ${formatSecondsClock(durationSec)}` : ''}
                </div>
              </div>
              <Button variant="ghost" size="sm" onClick={handleReset}>
                Change file
              </Button>
            </div>

            {sourceUrl && (
              <div className="bg-[var(--bg-inset)] rounded-control overflow-hidden flex items-center justify-center max-h-[300px]">
                <video
                  src={sourceUrl}
                  controls
                  onLoadedMetadata={(e) => {
                    const el = e.currentTarget;
                    if (Number.isFinite(el.duration)) setDurationSec(el.duration);
                  }}
                  className="max-h-[300px] w-auto max-w-full"
                />
              </div>
            )}
          </div>

          {/* Quick Conversion Shortcuts */}
          <div className="space-y-2">
            <span className="font-mono text-xs uppercase tracking-[0.06em] text-[var(--text-3)] block">
              Quick presets
            </span>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => setOptions((prev) => ({ ...prev, ...preset.apply }))}
                  className="h-8 px-2.5 rounded-control border border-[var(--border)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] text-xs font-medium text-[var(--text-2)] hover:text-[var(--text-1)] transition-colors"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          {/* Output Format Grid */}
          <div className="space-y-2 pt-3 border-t border-[var(--border)]">
            <span className="font-mono text-xs uppercase tracking-[0.06em] text-[var(--text-3)] block">
              Output format
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {VIDEO_FORMATS.map((fmt) => {
                const isActive = options.outputFormat === fmt.id;
                return (
                  <button
                    key={fmt.id}
                    type="button"
                    onClick={() => setOptions((prev) => ({ ...prev, outputFormat: fmt.id as VideoOutputFormat }))}
                    className={`p-3 rounded-control border text-left transition-colors ${
                      isActive
                        ? 'bg-[var(--accent-tint)] border-[var(--primary)] text-[var(--text-1)]'
                        : 'bg-[var(--bg-card)] border-[var(--border)] hover:bg-[var(--bg-hover)]'
                    }`}
                  >
                    <div className="font-headline text-sm font-bold">{fmt.label}</div>
                    <div className="text-xs text-[var(--text-2)]">{fmt.hint}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Format-Specific Options */}
          <div className="space-y-4 pt-3 border-t border-[var(--border)]">
            {fmtInfo.kind === 'gif' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="vid-gif-width" className="font-mono text-xs uppercase tracking-[0.06em] text-[var(--text-3)] block">
                    GIF width (px)
                  </label>
                  <select
                    id="vid-gif-width"
                    value={options.gifWidth}
                    onChange={(e) => setOptions((prev) => ({ ...prev, gifWidth: Number(e.target.value) }))}
                    className="w-full h-10 px-3 rounded-control bg-[var(--bg-card)] border border-[var(--border)] text-body-sm text-[var(--text-1)]"
                  >
                    <option value={320}>320 px (small)</option>
                    <option value={480}>480 px (balanced)</option>
                    <option value={640}>640 px (sharp)</option>
                    <option value={720}>720 px (large)</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="vid-gif-fps" className="font-mono text-xs uppercase tracking-[0.06em] text-[var(--text-3)] block">
                    Frame rate
                  </label>
                  <select
                    id="vid-gif-fps"
                    value={options.gifFps}
                    onChange={(e) => setOptions((prev) => ({ ...prev, gifFps: Number(e.target.value) }))}
                    className="w-full h-10 px-3 rounded-control bg-[var(--bg-card)] border border-[var(--border)] text-body-sm text-[var(--text-1)]"
                  >
                    <option value={8}>8 fps</option>
                    <option value={10}>10 fps</option>
                    <option value={12}>12 fps (recommended)</option>
                    <option value={15}>15 fps (smooth)</option>
                  </select>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="vid-quality" className="font-mono text-xs uppercase tracking-[0.06em] text-[var(--text-3)] block">
                    Quality
                  </label>
                  <select
                    id="vid-quality"
                    value={options.quality}
                    onChange={(e) => setOptions((prev) => ({ ...prev, quality: e.target.value as VideoQualityPreset }))}
                    className="w-full h-10 px-3 rounded-control bg-[var(--bg-card)] border border-[var(--border)] text-body-sm text-[var(--text-1)]"
                  >
                    <option value="high">High</option>
                    <option value="balanced">Balanced</option>
                    <option value="small">Small file</option>
                  </select>
                </div>

                {fmtInfo.kind === 'video' && (
                  <>
                    <div className="space-y-1.5">
                      <label htmlFor="vid-res" className="font-mono text-xs uppercase tracking-[0.06em] text-[var(--text-3)] block">
                        Resolution
                      </label>
                      <select
                        id="vid-res"
                        value={options.resolution}
                        onChange={(e) => setOptions((prev) => ({ ...prev, resolution: e.target.value as VideoResolutionPreset }))}
                        className="w-full h-10 px-3 rounded-control bg-[var(--bg-card)] border border-[var(--border)] text-body-sm text-[var(--text-1)]"
                      >
                        <option value="original">Original</option>
                        <option value="1080">1080p max</option>
                        <option value="720">720p max</option>
                        <option value="480">480p max</option>
                        <option value="360">360p max</option>
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="vid-fps" className="font-mono text-xs uppercase tracking-[0.06em] text-[var(--text-3)] block">
                        FPS
                      </label>
                      <select
                        id="vid-fps"
                        value={String(options.fps)}
                        onChange={(e) =>
                          setOptions((prev) => ({
                            ...prev,
                            fps: e.target.value === 'original' ? 'original' : Number(e.target.value),
                          }))
                        }
                        className="w-full h-10 px-3 rounded-control bg-[var(--bg-card)] border border-[var(--border)] text-body-sm text-[var(--text-1)]"
                      >
                        <option value="original">Original</option>
                        <option value="60">60 fps</option>
                        <option value="30">30 fps</option>
                        <option value="24">24 fps</option>
                        <option value="15">15 fps</option>
                      </select>
                    </div>
                  </>
                )}
              </div>
            )}

            {/* Trim Range & Mute */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
              <div className="space-y-1">
                <label htmlFor="vid-start" className="font-mono text-xs uppercase tracking-[0.06em] text-[var(--text-3)] block">
                  Start (optional)
                </label>
                <input
                  id="vid-start"
                  type="text"
                  placeholder="0:00"
                  value={options.startTime || ''}
                  onChange={(e) => setOptions((prev) => ({ ...prev, startTime: e.target.value }))}
                  className="w-full h-10 px-3 rounded-control bg-[var(--bg-card)] border border-[var(--border)] font-mono text-sm text-[var(--text-1)] tabular-nums"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="vid-end" className="font-mono text-xs uppercase tracking-[0.06em] text-[var(--text-3)] block">
                  End (optional)
                </label>
                <input
                  id="vid-end"
                  type="text"
                  placeholder={durationSec > 0 ? formatSecondsClock(durationSec) : '0:15'}
                  value={options.endTime || ''}
                  onChange={(e) => setOptions((prev) => ({ ...prev, endTime: e.target.value }))}
                  className="w-full h-10 px-3 rounded-control bg-[var(--bg-card)] border border-[var(--border)] font-mono text-sm text-[var(--text-1)] tabular-nums"
                />
              </div>

              {fmtInfo.kind === 'video' && (
                <button
                  type="button"
                  onClick={() => setOptions((prev) => ({ ...prev, mute: !prev.mute }))}
                  className={`h-10 px-3 rounded-control border text-caption font-medium inline-flex items-center justify-center gap-2 transition-colors ${
                    options.mute
                      ? 'bg-[var(--accent-tint)] border-[var(--primary)] text-[var(--accent-text)] font-semibold'
                      : 'bg-[var(--bg-card)] border-[var(--border)] text-[var(--text-2)] hover:text-[var(--text-1)]'
                  }`}
                >
                  {options.mute ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                  <span>{options.mute ? 'Audio muted' : 'Keep audio'}</span>
                </button>
              )}
            </div>
          </div>

          <div className="pt-4 border-t border-[var(--border)] flex items-center justify-between gap-3">
            <Button variant="ghost" size="md" onClick={handleReset}>
              Clear
            </Button>
            <Button variant="primary" size="lg" onClick={handleConvert}>
              Convert to {fmtInfo.label}
            </Button>
          </div>
        </div>
      )}

      {status === 'done' && result && (
        <div className="crop-mark-sheet paper-sheet-shadow p-5 sm:p-6 space-y-5">
          <span className="crop-marks-bottom" aria-hidden="true" />
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--border-subtle)]">
            <div className="space-y-0.5 min-w-0">
              <div className="flex items-center gap-2 text-[var(--success-fg)] font-headline font-semibold text-base">
                <Check className="w-4 h-4 stroke-[2.25]" />
                <span className="truncate">{result.outputName}</span>
              </div>
              <div className="font-mono text-xs text-[var(--text-3)] tabular-nums">
                {formatFileSize(result.sourceSize)} → <span className="text-[var(--text-1)] font-semibold">{formatFileSize(result.outputSize)}</span>{' '}
                <span className={deltaPct <= 0 ? 'text-[var(--success-fg)]' : 'text-[var(--warning-fg)]'}>
                  ({deltaPct > 0 ? `+${deltaPct}%` : `${deltaPct}%`})
                </span>{' '}
                · {(result.durationMs / 1000).toFixed(1)}s
              </div>
            </div>

            <Button
              variant="primary"
              size="md"
              onClick={() => downloadFile(result.blob, result.outputName, result.outputMime)}
              leftIcon={<Download className="w-4 h-4" />}
            >
              Download {fmtInfo.label}
            </Button>
          </div>

          <div className="bg-[var(--bg-inset)] rounded-control overflow-hidden flex items-center justify-center p-3 max-h-[360px]">
            {fmtInfo.kind === 'gif' ? (
              <img src={result.url} alt="Converted GIF preview" className="max-h-[320px] w-auto max-w-full rounded-sm" />
            ) : fmtInfo.kind === 'audio' ? (
              <audio src={result.url} controls className="w-full max-w-md" />
            ) : (
              <video src={result.url} controls className="max-h-[320px] w-auto max-w-full" />
            )}
          </div>

          <div className="flex items-center justify-between pt-1">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setStatus('idle')}
            >
              Adjust settings
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleReset}
              leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
            >
              Convert another
            </Button>
          </div>
        </div>
      )}
    </ToolLayout>
  );
};
