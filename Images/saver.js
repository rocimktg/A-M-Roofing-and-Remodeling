// ─────────────────────────────────────────────────────────────────────────────
//  Facebook Gallery Auto-Saver
//  Usage: node saver.js
//  Setup: npm install playwright sharp && npx playwright install chromium
// ─────────────────────────────────────────────────────────────────────────────

const { chromium } = require('playwright');
const https = require('https');
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const sharp = require('sharp');

// ─── CONFIG ──────────────────────────────────────────────────────────────────
const SAVE_FOLDER = '/Users/jon/Developer/Contractor Websites/A&M Roofing and Remodeling/Images';
const SOLID_COLOR_THRESHOLD = 0.70; // 70%+ same color = end card
const SESSION_DIR = path.join(os.homedir(), '.playwright-fb-session'); // Saves your login
// ─────────────────────────────────────────────────────────────────────────────

function jitter(base, variance = 400) {
  return base + Math.floor(Math.random() * variance * 2) - variance;
}

function sleep(ms) {
  return new Promise(r => setTimeout(r, ms));
}

// Downloads an image URL to a local filepath
function downloadImage(url, filepath) {
  return new Promise((resolve, reject) => {
    const protocol = url.startsWith('https') ? https : http;
    const file = fs.createWriteStream(filepath);

    protocol.get(url, { headers: { 'User-Agent': 'Mozilla/5.0' } }, (response) => {
      // Handle redirects
      if (response.statusCode === 301 || response.statusCode === 302) {
        file.close();
        return downloadImage(response.headers.location, filepath)
          .then(resolve)
          .catch(reject);
      }
      response.pipe(file);
      file.on('finish', () => { file.close(); resolve(); });
    }).on('error', (err) => {
      fs.unlink(filepath, () => {});
      reject(err);
    });
  });
}

// Analyzes a downloaded image for solid color dominance (end card detection)
async function isSolidColorImage(filepath) {
  try {
    const { data, info } = await sharp(filepath)
      .resize(50, 50) // Downsample to 50x50 grid for fast analysis
      .raw()
      .toBuffer({ resolveWithObject: true });

    const totalPixels = info.width * info.height;
    const colorBuckets = {};

    for (let i = 0; i < data.length; i += info.channels) {
      // Round RGB values into buckets of 20 to group similar colors
      const r = Math.round(data[i] / 20) * 20;
      const g = Math.round(data[i + 1] / 20) * 20;
      const b = Math.round(data[i + 2] / 20) * 20;
      const key = `${r},${g},${b}`;
      colorBuckets[key] = (colorBuckets[key] || 0) + 1;
    }

    const maxCount = Math.max(...Object.values(colorBuckets));
    const dominanceRatio = maxCount / totalPixels;
    console.log(`   🎨 Color dominance: ${(dominanceRatio * 100).toFixed(1)}%`);

    return dominanceRatio >= SOLID_COLOR_THRESHOLD;
  } catch (err) {
    console.log(`   ⚠️  Pixel analysis error: ${err.message}`);
    return false;
  }
}

// Finds the main large image src in the Facebook photo viewer
async function getMainImageSrc(page) {
  return await page.evaluate(() => {
    const imgs = Array.from(document.querySelectorAll('img'));
    let bestSrc = null;
    let bestArea = 0;

    for (const img of imgs) {
      if (!img.src || !img.src.startsWith('http')) continue;

      // Skip known small/irrelevant images
      const skip = ['emoji', 'reaction', 'icon', 'avatar', 'profile', 'sticker'];
      if (skip.some(word => img.src.includes(word))) continue;

      const rect = img.getBoundingClientRect();
      const area = rect.width * rect.height;

      if (area > bestArea && rect.width > 300) {
        bestArea = area;
        bestSrc = img.src;
      }
    }

    return bestSrc;
  });
}

async function run() {
  // Make sure folders exist
  fs.mkdirSync(SAVE_FOLDER, { recursive: true });
  fs.mkdirSync(SESSION_DIR, { recursive: true });

  // Launch persistent Chrome context (remembers your Facebook login)
  const browser = await chromium.launchPersistentContext(SESSION_DIR, {
    headless: false,
    channel: 'chrome',
    viewport: null,
    args: ['--start-maximized'],
  });

  const page = await browser.newPage();
  await page.goto('https://www.facebook.com');

  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('  📸 Facebook Gallery Auto-Saver');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('  1. Log into Facebook if prompted');
  console.log('  2. Navigate to the album');
  console.log('  3. Click the FIRST photo to open the viewer');
  console.log('  ⏳ Waiting for photo viewer to open...\n');

  // Wait up to 5 minutes for the user to open a photo
  await page.waitForURL(/photo\.php|\/photo\//, { timeout: 300000 });
  await sleep(jitter(2500, 500));

  console.log('🚀 Photo viewer detected! Taking over...\n');

  let counter = 1;
  let lastSrc = '';
  let stalledCount = 0;

  while (true) {
    await sleep(jitter(800, 300));

    // Get the current main image URL
    const imgSrc = await getMainImageSrc(page);

    if (!imgSrc) {
      console.log('⚠️  No image found yet, waiting...');
      await sleep(1500);
      continue;
    }

    // Stall detection — if same image appears 3 times, assume we're stuck
    if (imgSrc === lastSrc) {
      stalledCount++;
      if (stalledCount >= 3) {
        console.log('\n🛑 Image not changing. End of gallery or stalled. Stopping.');
        break;
      }
      await sleep(1000);
      continue;
    }
    stalledCount = 0;

    // Download to temp file first so we can analyze it
    const tempPath = path.join(os.tmpdir(), `fb_temp_check_${Date.now()}.jpg`);

    try {
      await downloadImage(imgSrc, tempPath);
    } catch (err) {
      console.log(`⚠️  Could not download image for analysis: ${err.message}`);
      await page.keyboard.press('ArrowRight');
      await sleep(jitter(1500, 400));
      continue;
    }

    // Check if this is the solid-color end card
    const isEndCard = await isSolidColorImage(tempPath);

    // Clean up temp file
    try { fs.unlinkSync(tempPath); } catch (_) {}

    if (isEndCard) {
      console.log('\n🛑 End card detected — skipping and stopping the script.');
      break;
    }

    // Not an end card — save it for real
    const finalPath = path.join(SAVE_FOLDER, `${counter}.jpg`);

    try {
      await downloadImage(imgSrc, finalPath);
      console.log(`✅ Saved: ${counter}.jpg`);
      counter++;
      lastSrc = imgSrc;
    } catch (err) {
      console.log(`⚠️  Failed to save image ${counter}: ${err.message}`);
    }

    // Human-like pause before pressing next
    await sleep(jitter(1200, 400));

    // Press right arrow key to advance to next photo
    await page.keyboard.press('ArrowRight');

    // Wait for next image to load before looping
    await sleep(jitter(1500, 500));
  }

  const total = counter - 1;
  console.log(`\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
  console.log(`  ✅ Done! Saved ${total} image${total !== 1 ? 's' : ''}`);
  console.log(`  📁 ${SAVE_FOLDER}`);
  console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`);

  await browser.close();
}

run().catch(console.error);
