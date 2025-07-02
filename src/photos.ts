#!/usr/bin/env node

/**
 * Google Photos Scraper - Extracts image URLs from public albums
 */

import { chromium, Page, Browser } from 'playwright';
import { writeFileSync } from 'fs';

// Configuration interface
interface Config {
  maxNoNewPhotos: number;
  maxScrollAttempts: number;
  scrollDelay: number;
  initialLoadDelay: number;
  finalSweepDelay: number;
}

// Configuration
const CONFIG: Config = {
  maxNoNewPhotos: 50,
  maxScrollAttempts: 300,
  scrollDelay: 200,
  initialLoadDelay: 500,
  finalSweepDelay: 3000
};

const isValidGooglePhotosUrl = (url: string): boolean =>
  url.includes('photos.app.goo.gl') || url.includes('photos.google.com');

// Live console update utilities
const consoleLive = {
  update: (text: string): void => {
    process.stdout.clearLine(0);
    process.stdout.cursorTo(0);
    process.stdout.write(text);
  },
  
  newLine: (text: string): void => {
    process.stdout.write(`\n${text}`);
  },
  
  clear: (): void => {
    process.stdout.clearLine(0);
    process.stdout.cursorTo(0);
  }
};

const extractPhotoUrls = async (page: Page): Promise<string[]> => {
  return await page.evaluate((): string[] => {
    const photoUrlRegex = /https:\/\/lh3\.googleusercontent\.com\/pw\/[^"'\]]+/g;
    const html = document.documentElement.innerHTML;
    const matches = html.match(photoUrlRegex) || [];

    // Clean URLs by removing sizing parameters (everything after =w or =h)
    const cleanUrls = matches.map((url: string) => {
      const baseUrl = url.split('=')[0];
      return baseUrl;
    });

    return [...new Set(cleanUrls)];
  });
};

const saveUrls = (urls: string[]): void => {
  writeFileSync('photo-urls.json', JSON.stringify(urls, null, 2));
  writeFileSync('photo-urls.txt', urls.join('\n'));
  console.log(`Saved ${urls.length} URLs to photo-urls.json and photo-urls.txt`);
};

const scrapeGooglePhotos = async (albumUrl: string): Promise<string[]> => {
  console.log(`Scraping album: ${albumUrl}`);

  const browser: Browser = await chromium.launch({ headless: true });
  const page: Page = await browser.newPage();

  const allUrls = new Set<string>();

  try {
    await page.goto(albumUrl, { waitUntil: 'networkidle' });
    await page.waitForTimeout(CONFIG.initialLoadDelay);

    let noNewPhotosCount = 0;
    let scrollAttempts = 0;

    console.log('Collecting photo URLs...');

    while (noNewPhotosCount < CONFIG.maxNoNewPhotos && scrollAttempts < CONFIG.maxScrollAttempts) {
      const currentUrls = await extractPhotoUrls(page);
      const beforeCount = allUrls.size;

      currentUrls.forEach(url => allUrls.add(url));
      const newPhotos = allUrls.size - beforeCount;

      noNewPhotosCount = newPhotos === 0 ? noNewPhotosCount + 1 : 0;

      // Enhanced live progress display with more details
      const progressText = `Found ${allUrls.size} photos (+${newPhotos}) | Tries: ${noNewPhotosCount}/${CONFIG.maxNoNewPhotos}`;
      
      if (scrollAttempts === 0) {
        // First update - just write it
        process.stdout.write(progressText);
      } else {
        // Update the existing line
        consoleLive.update(progressText);
      }

      await page.keyboard.press('PageDown');
      await page.waitForTimeout(CONFIG.scrollDelay);
      scrollAttempts++;
    }

    // Move to new line when complete and show final results
    consoleLive.newLine(`\n✅ Collection complete: ${allUrls.size} photos found`);
  } finally {
    await browser.close();
  }

  return Array.from(allUrls);
};

const main = async (): Promise<string[]> => {
  const albumUrl = process.argv[2];
  const width = process.argv[3] || '9999';
  const height = process.argv[4] || '9999';

  if (!albumUrl) {
    console.error(`Usage: google-photos-scraper <album-url> [width] [height]
Example: google-photos-scraper https://photos.app.goo.gl/hVP32gj7N6y5F8Gx2 1920 1080
Example: google-photos-scraper https://photos.app.goo.gl/hVP32gj7N6y5F8Gx2 (defaults to 9999x9999)

Arguments:
  album-url: Google Photos album URL
  width:     Image width (default: 9999)
  height:    Image height (default: 9999)

Requires: npm install playwright && npx playwright install`);
    process.exit(1);
  }

  if (!isValidGooglePhotosUrl(albumUrl)) {
    console.error('Invalid Google Photos URL');
    process.exit(1);
  }

  try {
    const photoUrls = (await scrapeGooglePhotos(albumUrl))
      .map(url => `${url}=w${width}-h${height}`); // Append configurable size parameters to URLs
    
    console.log(`Using image dimensions: ${width}x${height}`);
    saveUrls(photoUrls);
    return photoUrls;
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('Error:', errorMessage);
    if (errorMessage.includes('playwright')) {
      console.error('Install Playwright: npm install playwright && npx playwright install');
    }
    process.exit(1);
  }
};

// Only run main if this file is executed directly
if (require.main === module) {
  main().catch(console.error);
}

export { main, scrapeGooglePhotos };
