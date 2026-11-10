import { describe, it, expect, vi } from 'vitest';
import { rotateImageFile, compressImageToTargetSize } from './imageProcessing';

describe('Image Processing Utilities', () => {
  it('returns original file if rotation angle is 0 or 360', async () => {
    const file = new File(['mock image content'], 'sample.jpg', { type: 'image/jpeg' });
    const res0 = await rotateImageFile(file, 0);
    expect(res0).toBe(file);

    const res360 = await rotateImageFile(file, 360);
    expect(res360).toBe(file);
  });

  it('returns original file if target size is already met in compressImageToTargetSize', async () => {
    const file = new File(['mock small data'], 'test.jpg', { type: 'image/jpeg' });
    const res = await compressImageToTargetSize(file, 1000000);
    expect(res.targetReached).toBe(true);
    expect(res.newSize).toBe(file.size);
    expect(res.file).toBe(file);
  });
});

