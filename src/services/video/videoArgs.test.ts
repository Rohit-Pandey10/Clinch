import { describe, it, expect } from 'vitest';
import {
  buildFFmpegArgs,
  buildVideoOutputName,
  formatSecondsClock,
  isVideoFileName,
  parseTimestampSeconds,
} from './videoArgs';

describe('Video converter helpers', () => {
  it('detects supported video filenames and builds output names', () => {
    expect(isVideoFileName('clip.MOV')).toBe(true);
    expect(isVideoFileName('screen.webm')).toBe(true);
    expect(isVideoFileName('movie.mkv')).toBe(true);
    expect(isVideoFileName('photo.jpg')).toBe(false);
    expect(buildVideoOutputName('Demo.MOV', 'mp4')).toBe('Demo.mp4');
    expect(buildVideoOutputName('Demo.mp4', 'gif')).toBe('Demo.gif');
    expect(buildVideoOutputName('Podcast.mp4', 'mp3')).toBe('Podcast.mp3');
  });

  it('parses and formats timestamps cleanly', () => {
    expect(parseTimestampSeconds('')).toBeNull();
    expect(parseTimestampSeconds('12.5')).toBe(12.5);
    expect(parseTimestampSeconds('01:30')).toBe(90);
    expect(parseTimestampSeconds('01:02:03')).toBe(3723);
    expect(parseTimestampSeconds('bad')).toBeNull();
    expect(formatSecondsClock(90)).toBe('1:30');
    expect(formatSecondsClock(3723)).toBe('1:02:03');
  });

  it('builds MP4 H.264 args with trim, scale, and mute', () => {
    const args = buildFFmpegArgs('in.mov', 'out.mp4', {
      outputFormat: 'mp4',
      quality: 'small',
      resolution: '720',
      fps: 30,
      mute: true,
      startTime: '2',
      endTime: '10',
      gifWidth: 480,
      gifFps: 12,
    });
    expect(args.slice(0, 4)).toEqual(['-ss', '2', '-i', 'in.mov']);
    expect(args).toContain('-t');
    expect(args).toContain('8');
    expect(args).toContain('libx264');
    expect(args).toContain('32'); // small CRF
    expect(args).toContain('-an');
    expect(args).toContain('+faststart');
    expect(args[args.length - 1]).toBe('out.mp4');
  });

  it('builds palette GIF and MP3 extraction args', () => {
    const gifArgs = buildFFmpegArgs('in.mp4', 'out.gif', {
      outputFormat: 'gif',
      quality: 'balanced',
      resolution: 'original',
      fps: 'original',
      mute: false,
      gifWidth: 320,
      gifFps: 10,
    });
    expect(gifArgs.join(' ')).toContain('palettegen');
    expect(gifArgs.join(' ')).toContain('fps=10,scale=320:-1');

    const mp3Args = buildFFmpegArgs('in.mp4', 'out.mp3', {
      outputFormat: 'mp3',
      quality: 'high',
      resolution: 'original',
      fps: 'original',
      mute: false,
      gifWidth: 480,
      gifFps: 12,
    });
    expect(mp3Args).toContain('-vn');
    expect(mp3Args).toContain('libmp3lame');
    expect(mp3Args).toContain('192k');
  });
});
