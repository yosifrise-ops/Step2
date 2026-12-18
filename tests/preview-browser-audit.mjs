import { chromium } from 'playwright';
import AxeBuilder from '@axe-core/playwright';
import fs from 'node:fs/promises';
import path from 'node:path';

const baseURL = process.env.PREVIEW_URL;
if (!baseURL) throw new Error('PREVIEW_URL is required');
const outDir = path.resolve('artifacts/preview-qa');
await fs.mkdir(outDir, { recursive: true });

const targets = [
  { name: 'mobile-390', width: 390, height: 844 },
  { name: 'narrow-360', width: 360, height: 800 },
  { name: 'desktop-1365', width: 1365, height: 900 },
];
const report = { url: baseURL, startedAt: new Date().toISOString(), runs: [], failures: [] };
const browser = await chromium.launch({ headless: true });
try {
  for (const viewport of targets) {
    for (const theme of ['light', 'dark']) {
      const context = await browser.newContext({
        viewport: { width: viewport.width, height: viewport.height },
        deviceScaleFactor: 1,
        reducedMotion: 'reduce',
      });
      const page = await context.newPage();
      const consoleErrors = [];
      const pageErrors = [];
      const failedRequests = [];
      page.on('console', msg => { if (msg.type() === 'error') consoleErrors.push(msg.text()); });
      page.on('pageerror', err => pageErrors.push(err.message));
      page.on('requestfailed', req => failedRequests.push({ url: req.url(), error: req.failure()?.errorText }));
      const run = { viewport: viewport.name, theme, checks: {}, consoleErrors, pageErrors, failedRequests, axe: null };
      try {
        await page.addInitScript(value => localStorage.setItem('arsal_theme', value), theme);
        const response = await page.goto(baseURL, { waitUntil: 'networkidle', timeout: 60000 });
        run.checks.httpStatus = response?.status() ?? null;
        await page.waitForSelector('#productGrid .product-card', { timeout: 30000 });
        await page.waitForTimeout(1200);
        run.checks.themeApplied = await page.locator('html').evaluate(el => el.classList.contains('theme-dark')) === (theme === 'dark');
        run.checks.productCount = await page.locator('#productGrid .product-card').count();
        run.checks.horizontalOverflow = await page.evaluate(() => ({
          document: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          body: document.body.scrollWidth - document.documentElement.clientWidth,
        }));
        run.checks.heroHeading = await page.locator('.hero h1').first().evaluate(el => {
          const r = el.getBoundingClientRect();
          return { text: el.innerText, left: Math.round(r.left), right: Math.round(r.right), width: Math.round(r.width), viewport: innerWidth };
        }).catch(() => null);
        await page.screenshot({ path: path.join(outDir, viewport.name + '-' + theme + '-home.png'), fullPage: true });
        run.axe = await new AxeBuilder({ page }).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze()
          .then(r => ({ violations: r.violations.map(v => ({ id: v.id, impact: v.impact, description: v.description, nodes: v.nodes.length })) }))
          .catch(e => ({ error: e.message }));

        const firstProduct = page.locator('#productGrid .product-image[data-open]').first();
        await firstProduct.click();
        await page.waitForSelector('#productModal.show #modalContent .modal-product-info', { timeout: 10000 });
        run.checks.productModalOpened = true;
        run.checks.modalLayout = await page.locator('#productModal .modal').evaluate(el => {
          const r = el.getBoundingClientRect();
          return { x: Math.round(r.x), y: Math.round(r.y), width: Math.round(r.width), height: Math.round(r.height), scrollHeight: el.scrollHeight, clientHeight: el.clientHeight };
        });
        run.checks.modalHorizontalOverflow = await page.evaluate(() => {
          const modal = document.querySelector('#productModal .modal');
          return modal ? modal.scrollWidth - modal.clientWidth : null;
        });
        await page.screenshot({ path: path.join(outDir, viewport.name + '-' + theme + '-product-modal.png'), fullPage: false });
        await page.locator('#productModal [data-close], #productModal .modal-close').first().click().catch(() => {});
      } catch (error) {
        run.error = error.stack || error.message;
        report.failures.push({ viewport: viewport.name, theme, error: error.message });
      }
      if (run.checks.httpStatus && run.checks.httpStatus >= 400) report.failures.push({ viewport: viewport.name, theme, error: 'HTTP ' + run.checks.httpStatus });
      if (run.checks.themeApplied === false) report.failures.push({ viewport: viewport.name, theme, error: 'Theme preference not applied' });
      if (run.checks.horizontalOverflow && Math.max(run.checks.horizontalOverflow.document, run.checks.horizontalOverflow.body) > 2)
        report.failures.push({ viewport: viewport.name, theme, error: 'Horizontal page overflow: ' + JSON.stringify(run.checks.horizontalOverflow) });
      if (run.checks.modalHorizontalOverflow > 2) report.failures.push({ viewport: viewport.name, theme, error: 'Modal horizontal overflow: ' + run.checks.modalHorizontalOverflow });
      if (consoleErrors.length || pageErrors.length) report.failures.push({ viewport: viewport.name, theme, error: 'Browser console/page errors present' });
      report.runs.push(run);
      await context.close();
    }
  }
} finally {
  await browser.close();
}
report.finishedAt = new Date().toISOString();
await fs.writeFile(path.join(outDir, 'report.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
if (report.failures.length) process.exitCode = 1;
