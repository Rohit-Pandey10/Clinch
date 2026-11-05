import { chromium } from "@playwright/test";
import fs from "fs";
import path from "path";
import mammoth from "mammoth";

const SCREENSHOTS_DIR = path.resolve("docs/screenshots");

async function captureScreenshots() {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 2,
  });

  // 1. Dark Mode Tool Idle State
  await page.goto("http://127.0.0.1:4173/pdf-to-word");
  await page.waitForLoadState("networkidle");
  // Ensure dark mode
  await page.evaluate(() => {
    document.documentElement.classList.add("dark");
    document.documentElement.classList.remove("light");
  });
  await page.screenshot({
    path: path.join(SCREENSHOTS_DIR, "pdf_to_word_dark_idle.png"),
  });
  console.log("✓ Captured pdf_to_word_dark_idle.png");

  // 2. Light Mode Tool Idle State
  await page.evaluate(() => {
    document.documentElement.classList.remove("dark");
    document.documentElement.classList.add("light");
  });
  await page.screenshot({
    path: path.join(SCREENSHOTS_DIR, "pdf_to_word_light_idle.png"),
  });
  console.log("✓ Captured pdf_to_word_light_idle.png");

  // 3. File Selected with Options & Collapsible Expanded (Dark mode)
  await page.evaluate(() => {
    document.documentElement.classList.add("dark");
    document.documentElement.classList.remove("light");
  });
  const dropzone = page.locator('input[type="file"]');
  await dropzone.setInputFiles(
    "tests/fixtures/pdf-to-word/03_report_with_tables.pdf",
  );
  await page.waitForTimeout(500);
  await page.screenshot({
    path: path.join(SCREENSHOTS_DIR, "pdf_to_word_file_selected.png"),
  });
  console.log("✓ Captured pdf_to_word_file_selected.png");

  // 4. Processing Success State with Summary (Dark mode)
  await page.getByRole("button", { name: /Convert to Word/i }).click();
  await page
    .getByText(/Download Word \(\.docx\) Document/i)
    .waitFor({ state: "visible" });
  await page.waitForTimeout(600);
  await page.screenshot({
    path: path.join(SCREENSHOTS_DIR, "pdf_to_word_success_summary.png"),
  });
  console.log("✓ Captured pdf_to_word_success_summary.png");

  // 5. Scanned Document OCR Recommendation Notice (Dark mode)
  await page.goto("http://127.0.0.1:4173/pdf-to-word");
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => {
    document.documentElement.classList.add("dark");
    document.documentElement.classList.remove("light");
  });
  await dropzone.setInputFiles("tests/fixtures/pdf-to-word/05_scan.pdf");
  await page.getByRole("button", { name: /Convert to Word/i }).click();
  await page
    .getByText(/Scanned Document Detected/i)
    .waitFor({ state: "visible" });
  await page.waitForTimeout(600);
  await page.screenshot({
    path: path.join(SCREENSHOTS_DIR, "pdf_to_word_scan_notice.png"),
  });
  console.log("✓ Captured pdf_to_word_scan_notice.png");

  // 6. Side-by-side comparison: 02_two_column_paper (Input PDF vs Output DOCX HTML)
  // Convert 02_two_column_paper.pdf
  await page.goto("http://127.0.0.1:4173/pdf-to-word");
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => {
    document.documentElement.classList.add("dark");
    document.documentElement.classList.remove("light");
  });
  await dropzone.setInputFiles(
    "tests/fixtures/pdf-to-word/02_two_column_paper.pdf",
  );
  const dlPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: /Convert to Word/i }).click();
  await page.getByRole("button", { name: /Download Word/i }).click();
  const dl = await dlPromise;
  const dlPath = await dl.path();
  const docxBuf = fs.readFileSync(dlPath);
  const htmlRes = await mammoth.convertToHtml({ buffer: docxBuf });

  // Render HTML in a new page to screenshot
  const compPage = await browser.newPage({
    viewport: { width: 1200, height: 900 },
  });
  await compPage.setContent(`
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #0f172a; color: #f8fafc; padding: 40px; }
        .container { max-width: 900px; margin: 0 auto; background: #1e293b; padding: 40px; border-radius: 16px; border: 1px solid rgba(255,255,255,0.1); box-shadow: 0 25px 50px -12px rgba(0,0,0,0.5); }
        h1 { color: #60a5fa; font-size: 24px; margin-bottom: 8px; }
        h2 { color: #93c5fd; font-size: 18px; margin-top: 24px; }
        h3 { color: #bfdbfe; font-size: 15px; margin-top: 20px; }
        p { line-height: 1.6; color: #cbd5e1; font-size: 14px; margin: 12px 0; }
        table { width: 100%; border-collapse: collapse; margin: 20px 0; }
        th, td { border: 1px solid rgba(255,255,255,0.15); padding: 8px 12px; text-align: left; font-size: 13px; }
        th { background: rgba(255,255,255,0.08); color: #f8fafc; }
        .badge { display: inline-block; padding: 4px 10px; border-radius: 999px; background: rgba(59,130,246,0.2); color: #60a5fa; font-size: 12px; margin-bottom: 16px; }
      </style>
    </head>
    <body>
      <div class="container">
        <span class="badge">Rendered from Generated DOCX (Two-Column Flow Reconstructed)</span>
        ${htmlRes.value}
      </div>
    </body>
    </html>
  `);
  await compPage.screenshot({
    path: path.join(SCREENSHOTS_DIR, "pdf_to_word_twocolumn_render.png"),
  });
  console.log("✓ Captured pdf_to_word_twocolumn_render.png");

  await browser.close();
  console.log("All screenshots captured successfully!");
}

captureScreenshots().catch(console.error);
