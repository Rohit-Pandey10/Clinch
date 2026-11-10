import { test, expect } from '@playwright/test';
import { TOOLS } from '../../src/data/tools';

test.describe('Tool Page Guidance and Operational Limits', () => {
  test('every tool definition has a comprehensive guidance and limits paragraph', () => {
    expect(TOOLS.length).toBe(21);
    for (const tool of TOOLS) {
      expect(tool.guidanceParagraph, `Tool ${tool.id} missing guidanceParagraph`).toBeDefined();
      expect(tool.guidanceParagraph!.length).toBeGreaterThan(50);
      expect(tool.guidanceParagraph!.toLowerCase()).toContain('support');
      expect(tool.guidanceParagraph!.toLowerCase()).toContain('preserved');
    }
  });

  test('displays Guidance & Limits plain paragraph on tool pages', async ({ page }) => {
    const samplePaths = ['/merge-pdf', '/compress-pdf', '/pdf-to-jpg', '/watermark', '/protect-pdf'];

    for (const path of samplePaths) {
      await page.goto(path);
      const guidanceCard = page.locator('[data-testid="tool-guidance-limits"]');
      await expect(guidanceCard).toBeVisible();
      await expect(guidanceCard).toContainText('Tool Guidance & Limits');
      await expect(guidanceCard).toContainText('preserved');
    }
  });
});

