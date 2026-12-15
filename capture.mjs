// Screenshots + ~60s recording of the Arabic demo flow (fallback panel, same MCP tools).
import { chromium } from 'playwright-core';
import { readdirSync } from 'node:fs';
import { homedir } from 'node:os';
const cache = `${homedir()}/.cache/ms-playwright`;
const dir = readdirSync(cache).find(d => d.startsWith('chromium'));
const exe = '/opt/meta-chromium/chrome';
const browser = await chromium.launch({ executablePath: exe });
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, recordVideo: { dir: 'recording', size: { width: 1280, height: 900 } } });
const page = await ctx.newPage();
await page.goto('http://localhost:7108', { waitUntil: 'networkidle' });
await page.waitForTimeout(2500);
await page.screenshot({ path: 'screenshots/01-store-rtl.png' });
const chips = page.locator('.chip');
for (let i = 0; i < 4; i++) {
  await chips.nth(i).click();
  await page.waitForTimeout(3500);
  await page.screenshot({ path: `screenshots/0${i + 2}-answer-${i + 1}.png` });
}
await page.waitForTimeout(2000);
await page.screenshot({ path: 'screenshots/06-full-flow.png', fullPage: true });
await ctx.close(); await browser.close();
console.log('capture done');
