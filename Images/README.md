# Facebook Gallery Auto-Saver — Setup Guide

## One-Time Setup (do this once)

Open Terminal and run these commands one at a time:

```bash
# 1. Navigate to the folder where you saved saver.js
cd '/Users/jon/Developer/Contractor Websites/A&M Roofing and Remodeling'

# 2. Initialize the project
npm init -y

# 3. Install dependencies
npm install playwright sharp

# 4. Install the Chromium browser
npx playwright install chromium
```

---

## Every Time You Use It

```bash
# Navigate to the project folder
cd '/Users/jon/Developer/Contractor Websites/A&M Roofing and Remodeling'

# Run the script
node saver.js
```

Then:
1. A Chrome window will open to Facebook
2. Log in if prompted (your session saves after the first time)
3. Navigate to the business page → Photos → click the **first photo**
4. The script takes over automatically from there
5. Walk away — it will stop itself when it hits the end card

---

## What to Expect in Terminal

```
📸 Facebook Gallery Auto-Saver
  1. Log into Facebook if prompted
  2. Navigate to the album
  3. Click the FIRST photo to open the viewer
  ⏳ Waiting for photo viewer to open...

🚀 Photo viewer detected! Taking over...

✅ Saved: 1.jpg
   🎨 Color dominance: 12.4%
✅ Saved: 2.jpg
   🎨 Color dominance: 8.1%
...
   🎨 Color dominance: 84.3%
🛑 End card detected — skipping and stopping the script.

✅ Done! Saved 47 images
📁 /Users/jon/Developer/Contractor Websites/A&M Roofing and Remodeling/Images
```

---

## Notes

- Images are saved as `1.jpg`, `2.jpg`, `3.jpg` etc.
- The solid-color end card is never saved
- Your Facebook login is remembered between runs (stored in `~/.playwright-fb-session`)
- If a new album has a different end card color, the 70% threshold will still catch it
