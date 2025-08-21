const puppeteer = require('puppeteer');

async function testTrack24() {
  const trackingNumber = 'EJ338908399AU';
  const browser = await puppeteer.launch({ 
    headless: false,  // Show browser window
    devtools: true    // Open dev tools
  });
  
  const page = await browser.newPage();
  
  console.log('🔍 Loading Track24.net...');
  await page.goto(`https://track24.net/?code=${trackingNumber}`, {
    waitUntil: 'networkidle0',
    timeout: 30000
  });
  
  console.log('📄 Page loaded, waiting 10 seconds to see content...');
  await new Promise(resolve => setTimeout(resolve, 10000));
  
  // Get page content for debugging
  const pageTitle = await page.title();
  const pageText = await page.evaluate(() => document.body.textContent);
  const pageHTML = await page.evaluate(() => document.body.innerHTML);
  
  console.log('=== PAGE TITLE ===');
  console.log(pageTitle);
  
  console.log('\n=== PAGE TEXT SAMPLE (first 1000 chars) ===');
  console.log(pageText.substring(0, 1000));
  
  console.log('\n=== PAGE HTML SAMPLE (first 2000 chars) ===');
  console.log(pageHTML.substring(0, 2000));
  
  console.log('\n=== LOOKING FOR TRACKING ELEMENTS ===');
  
  // Look for common tracking elements
  const trackingElements = await page.evaluate(() => {
    const elements = [];
    
    // Common selectors
    const selectors = [
      '[class*="track"]', '[class*="status"]', '[class*="delivery"]',
      '[class*="shipment"]', '[id*="track"]', '[id*="status"]',
      'table', 'tbody', 'tr', '.timeline', '.history'
    ];
    
    selectors.forEach(selector => {
      const found = document.querySelectorAll(selector);
      found.forEach((el, index) => {
        if (el.textContent.trim().length > 10) {
          elements.push({
            selector: selector,
            index: index,
            text: el.textContent.trim().substring(0, 200),
            classes: el.className,
            id: el.id
          });
        }
      });
    });
    
    return elements;
  });
  
  console.log('Found tracking elements:', trackingElements);
  
  console.log('\n⏳ Keeping browser open for manual inspection...');
  console.log('Press Ctrl+C to close');
  
  // Keep browser open for manual inspection
  await new Promise(() => {});
}

testTrack24().catch(console.error);
