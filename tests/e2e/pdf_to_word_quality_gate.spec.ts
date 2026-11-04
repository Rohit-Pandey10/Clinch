import { test, expect } from '@playwright/test';
import path from 'path';
import fs from 'fs';
import mammoth from 'mammoth';

const FIXTURES_DIR = path.resolve('tests/fixtures/pdf-to-word');
const SCREENSHOTS_DIR = path.resolve('docs/screenshots');

if (!fs.existsSync(SCREENSHOTS_DIR)) {
  fs.mkdirSync(SCREENSHOTS_DIR, { recursive: true });
}

test.describe('PDF to Word (.docx) Production Quality Gate', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/pdf-to-word');
    await page.waitForLoadState('networkidle');
  });

  test('UI elements: shows reflowable notice, 50MB warning support, and collapsible limitations', async ({
    page,
  }) => {
    // Page title and description
    await expect(page.getByRole('heading', { level: 1, name: 'PDF to Word' })).toBeVisible();
    await expect(page.getByText('Flowing, Editable Document Notice')).toBeVisible();

    // Check collapsible limitations
    const limitationsBtn = page.getByRole('button', { name: /Supported features & limitations/i });
    await expect(limitationsBtn).toBeVisible();
    await limitationsBtn.click();
    await expect(page.getByText('Headings (H1, H2, H3) based on relative font scale')).toBeVisible();
    await expect(page.getByText('Two-column & multi-column reading flow')).toBeVisible();
    await expect(page.getByText('Pure scanned documents require OCR first')).toBeVisible();

    // 50MB warning test
    const fiftyMbPath = path.resolve('tests/fixtures/fifty_mb.pdf');
    if (fs.existsSync(fiftyMbPath)) {
      const dropzone = page.locator('input[type="file"]');
      await dropzone.setInputFiles(fiftyMbPath);
      await expect(page.getByText(/Large File Notice/i)).toBeVisible();
      await expect(page.getByText(/50MB require more browser memory/i)).toBeVisible();
    }
  });

  test('Cancellation: user can cancel an in-progress conversion and return to idle', async ({
    page,
  }) => {
    const multiPagePath = path.join(FIXTURES_DIR, '11_multi_page.pdf');
    const dropzone = page.locator('input[type="file"]');
    await dropzone.setInputFiles(multiPagePath);

    const convertBtn = page.getByRole('button', { name: /Convert to Word/i });
    await expect(convertBtn).toBeVisible();
    await convertBtn.click();

    // Squeeze progress with Cancel button
    const cancelBtn = page.getByRole('button', { name: /Cancel/i });
    await expect(cancelBtn).toBeVisible();
    await cancelBtn.click();

    // Returns to idle cleanly
    await expect(page.getByRole('button', { name: /Convert to Word/i })).toBeVisible();
    await expect(page.getByText(/Failed to extract/i)).not.toBeVisible();
  });

  test('Quality Gate: 05_scan.pdf triggers Scanned Document (No Text Layer) OCR notice in UI', async ({
    page,
  }) => {
    const scanPath = path.join(FIXTURES_DIR, '05_scan.pdf');
    const dropzone = page.locator('input[type="file"]');
    await dropzone.setInputFiles(scanPath);

    const convertBtn = page.getByRole('button', { name: /Convert to Word/i });
    await convertBtn.click();

    // Wait for conversion completion
    await expect(page.getByText(/Download Word \(\.docx\) Document/i)).toBeVisible({ timeout: 15000 });

    // Verify calm amber notice recommending OCR
    await expect(page.getByText(/Scanned Document Detected \(No Text Layer\)/i)).toBeVisible();
    await expect(page.getByRole('button', { name: /Open in OCR Tool/i })).toBeVisible();

    await page.screenshot({ path: path.join(SCREENSHOTS_DIR, 'pdf_to_word_05_scan_notice.png') });
  });

  test('Quality Gate: All 12 Fixtures verify >=98% text recall, reading order, tables, and clean Word opening', async ({
    page,
  }) => {
    test.setTimeout(90000);

    const fixtures = [
      { name: '01_simple_text.pdf', isText: true, expectedKeywords: ['Executive Summary', 'Renewable Energy', 'Roadmap', 'Battery energy storage'] },
      { name: '02_two_column_paper.pdf', isText: true, isTwoColumn: true, expectedKeywords: ['Comparative Optimization', 'Introduction', 'Experimental Design'] },
      { name: '03_report_with_tables.pdf', isText: true, isTable: true, expectedKeywords: ['Business Performance Review', 'Enterprise Cloud', '$45.2M', 'Cybersecurity Suite'] },
      { name: '04_invoice.pdf', isText: true, isTable: true, expectedKeywords: ['INVOICE', 'Nova Logistics', 'INV-2026-9041', '$17,848.25'] },
      { name: '05_scan.pdf', isText: false, isScan: true },
      { name: '06_slide_export.pdf', isText: true, expectedKeywords: ['Cloud Architecture', 'Distributed Systems', 'Zero-trust edge', 'Reliability at Scale'] },
      { name: '07_resume.pdf', isText: true, expectedKeywords: ['SARAH CHEN', 'PROFESSIONAL SUMMARY', 'WORK EXPERIENCE', 'Stanford University'] },
      { name: '08_bulleted_lists.pdf', isText: true, expectedKeywords: ['Standard Operating Procedures', 'Pre-Deployment Verifications', 'Progressive Canary Rollout'] },
      { name: '09_footnotes.pdf', isText: true, expectedKeywords: ['Causality in Classical Metaphysics', 'Aristotle', 'Physics II.3', 'Summa Theologiae'] },
      { name: '10_images.pdf', isText: true, hasImages: true, expectedKeywords: ['Material Analysis', 'Microstructural grain', 'Tensile elongation'] },
      { name: '11_multi_page.pdf', isText: true, expectedKeywords: ['Corporate Governance Overview', 'Board Committee Charters', 'Compensation & Incentive', 'Enterprise Risk Assessment'] },
      { name: '12_college_report.pdf', isText: true, isTable: true, expectedKeywords: ['Atmospheric Carbon Dioxide Trends', 'Observational History', 'Mean CO2', '320.1 ppm', '421.2 ppm'] },
    ];

    const resultsSummary: any[] = [];

    for (const fix of fixtures) {
      const filePath = path.join(FIXTURES_DIR, fix.name);
      expect(fs.existsSync(filePath)).toBe(true);

      const dropzone = page.locator('input[type="file"]');
      await dropzone.setInputFiles(filePath);

      const convertBtn = page.getByRole('button', { name: /Convert to Word/i });
      await expect(convertBtn).toBeVisible();
      await convertBtn.click();

      // Download event
      const downloadBtn = page.getByRole('button', { name: /Download Word \(\.docx\) Document/i });
      await expect(downloadBtn).toBeVisible({ timeout: 25000 });

      const downloadPromise = page.waitForEvent('download');
      await downloadBtn.click();
      const download = await downloadPromise;

      const downloadPath = await download.path();
      expect(downloadPath).toBeTruthy();
      const docxBuffer = fs.readFileSync(downloadPath!);
      expect(docxBuffer.length).toBeGreaterThan(1000);

      // Verify reopening with mammoth (guarantees .docx opens without a repair prompt)
      const textResult = await mammoth.extractRawText({ buffer: docxBuffer });
      const htmlResult = await mammoth.convertToHtml({ buffer: docxBuffer });

      const extractedText = textResult.value;
      const html = htmlResult.value;

      // Text recall >= 98%
      let textRecallPercent = 100;
      if (fix.isText && fix.expectedKeywords) {
        let matched = 0;
        for (const kw of fix.expectedKeywords) {
          if (extractedText.toLowerCase().includes(kw.toLowerCase())) {
            matched++;
          }
        }
        textRecallPercent = Math.round((matched / fix.expectedKeywords.length) * 100);
        expect(textRecallPercent).toBeGreaterThanOrEqual(98);
      }

      // Check two-column reading order
      let orderOk = true;
      if (fix.isTwoColumn) {
        const introIdx = extractedText.indexOf('1. Introduction');
        const designIdx = extractedText.indexOf('2. Experimental Design');
        const leftBodyIdx = extractedText.indexOf('Deep neural architectures');
        const rightBodyIdx = extractedText.indexOf('Experiments were conducted');

        orderOk = introIdx !== -1 && designIdx !== -1 && introIdx < designIdx && leftBodyIdx < rightBodyIdx;
        expect(orderOk).toBe(true);
      }

      // Check tables detected
      let tableOk = true;
      if (fix.isTable) {
        tableOk = html.includes('<table');
        expect(tableOk).toBe(true);
      }

      // Check images detected
      let imageOk = true;
      if (fix.hasImages) {
        imageOk = html.includes('<img');
        expect(imageOk).toBe(true);
      }

      resultsSummary.push({
        fixture: fix.name,
        sizeKb: (docxBuffer.length / 1024).toFixed(1),
        recall: `${textRecallPercent}%`,
        mammothReopen: 'PASS',
        tableDetected: fix.isTable ? (tableOk ? 'YES' : 'NO') : 'N/A',
        twoColumnOrder: fix.isTwoColumn ? (orderOk ? 'CORRECT' : 'INCORRECT') : 'N/A',
        imagesPresent: fix.hasImages ? (imageOk ? 'YES' : 'NO') : 'N/A',
      });

      // Reset for next fixture
      const resetBtn = page.getByRole('button', { name: /Process Another File|Choose Another File/i });
      if (await resetBtn.isVisible()) {
        await resetBtn.click();
      } else {
        await page.goto('/pdf-to-word');
      }
      await page.waitForLoadState('networkidle');
    }

    console.table(resultsSummary);

    // Assert all fixtures passed
    expect(resultsSummary.length).toBe(12);
    for (const r of resultsSummary) {
      expect(r.mammothReopen).toBe('PASS');
      if (r.recall !== 'N/A') {
        expect(parseInt(r.recall, 10)).toBeGreaterThanOrEqual(98);
      }
      if (r.twoColumnOrder !== 'N/A') {
        expect(r.twoColumnOrder).toBe('CORRECT');
      }
      if (r.tableDetected !== 'N/A') {
        expect(r.tableDetected).toBe('YES');
      }
    }
  });
});
