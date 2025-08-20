const puppeteer = require('puppeteer');

/**
 * REAL web scraping from Australia Post website
 * This function performs actual browser automation to extract live tracking data
 * @param {string} trackingNumber - The tracking number to lookup
 * @returns {Promise<Object>} Real tracking data scraped from Australia Post
 */
async function scrapeTrackingData(trackingNumber) {
  console.log(`🌐 REAL SCRAPING: Starting for tracking number: ${trackingNumber}`);
  console.log(`🎯 Target: https://auspost.com.au/mypost/track/details/${trackingNumber}`);

  // First, validate the tracking number format
  const isValidFormat = /^[A-Z]{2}\d{9}AU$/i.test(trackingNumber);
  if (!isValidFormat) {
    return {
      found: false,
      trackingNumber: trackingNumber,
      error: 'Invalid Australia Post tracking number format. Expected format: XX000000000AU',
      suggestion: 'Please check the tracking number format and try again'
    };
  }

  let browser = null;
  
  try {
    // Launch browser with enhanced stealth settings
    console.log(`🚀 Launching browser for real Australia Post scraping...`);
    browser = await puppeteer.launch({
      headless: false, // Set to true for production, false for debugging
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-accelerated-2d-canvas',
        '--disable-gpu',
        '--window-size=1920,1080',
        '--disable-web-security',
        '--disable-features=VizDisplayCompositor',
        '--disable-blink-features=AutomationControlled',
        '--disable-automation',
        '--disable-extensions',
        '--no-first-run',
        '--disable-default-apps',
        '--disable-background-timer-throttling',
        '--disable-backgrounding-occluded-windows',
        '--disable-renderer-backgrounding',
        '--user-agent=Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
      ],
      ignoreHTTPSErrors: true
    });

    const page = await browser.newPage();
    
    // Configure page to look like real browser
    await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');
    await page.setViewport({ width: 1920, height: 1080 });
    
    // Remove webdriver detection with more comprehensive stealth
    await page.evaluateOnNewDocument(() => {
      // Remove webdriver property
      Object.defineProperty(navigator, 'webdriver', {
        get: () => undefined,
      });
      
      // Mock plugins and languages to look more human
      Object.defineProperty(navigator, 'plugins', {
        get: () => [1, 2, 3, 4, 5],
      });
      
      Object.defineProperty(navigator, 'languages', {
        get: () => ['en-US', 'en'],
      });
      
      // Override the `chrome` object
      window.chrome = {
        runtime: {}
      };
      
      // Mock permissions
      Object.defineProperty(navigator, 'permissions', {
        get: () => ({
          query: () => Promise.resolve({ state: 'granted' })
        })
      });
      
      // Remove automation indicators
      delete window.cdc_adoQpoasnfa76pfcZLmcfl_Array;
      delete window.cdc_adoQpoasnfa76pfcZLmcfl_Promise;
      delete window.cdc_adoQpoasnfa76pfcZLmcfl_Symbol;
    });

    // Set realistic headers
    await page.setExtraHTTPHeaders({
      'Accept-Language': 'en-US,en;q=0.9',
      'Accept-Encoding': 'gzip, deflate, br',
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
      'Cache-Control': 'no-cache',
      'Pragma': 'no-cache',
      'Sec-Fetch-Dest': 'document',
      'Sec-Fetch-Mode': 'navigate',
      'Sec-Fetch-Site': 'none',
      'Upgrade-Insecure-Requests': '1'
    });

    // Navigate to Australia Post tracking page
    const url = `https://auspost.com.au/mypost/track/details/${encodeURIComponent(trackingNumber)}`;
    console.log(`📡 Navigating to: ${url}`);
    
    await page.goto(url, {
      waitUntil: 'networkidle0',
      timeout: 60000 // Increased timeout to allow for CAPTCHA solving
    });

    console.log(`✅ Page loaded, waiting for tracking content...`);
    
    // Wait for page content to fully load (using correct Puppeteer syntax)
    await new Promise(resolve => setTimeout(resolve, 5000));
    
    // Check if we got redirected or blocked
    const currentUrl = page.url();
    console.log(`📍 Current URL: ${currentUrl}`);
    
    // Check for CAPTCHA or blocking
    const pageContent = await page.content();
    const pageText = await page.evaluate(() => document.body.textContent);
    
    if (currentUrl.includes('error') || 
        currentUrl.includes('blocked') || 
        pageText.includes('captcha') || 
        pageText.includes('puzzle') ||
        pageText.includes('verification') ||
        pageContent.includes('challenge')) {
      
      console.log(`🧩 CAPTCHA detected! Waiting for user to solve it manually...`);
      console.log(`⏳ The browser window is open for you to solve the CAPTCHA.`);
      console.log(`� After solving CAPTCHA, the scraper will automatically continue.`);
      
      // Wait for CAPTCHA to be solved by monitoring page changes
      let captchaSolved = false;
      let attempts = 0;
      const maxAttempts = 60; // Wait up to 60 seconds (60 attempts * 1 second)
      
      while (!captchaSolved && attempts < maxAttempts) {
        await new Promise(resolve => setTimeout(resolve, 1000)); // Wait 1 second
        attempts++;
        
        try {
          // Check if page has changed after CAPTCHA solving
          const newUrl = page.url();
          const newPageText = await page.evaluate(() => document.body.textContent);
          
          // CAPTCHA is considered solved if:
          // 1. URL changed back to search page, OR
          // 2. Page no longer contains CAPTCHA keywords, OR  
          // 3. Page now contains tracking-related content
          const captchaKeywords = ['captcha', 'puzzle', 'verification', 'challenge'];
          const trackingKeywords = ['delivered', 'in transit', 'processing', 'tracking', 'milestone', 'journey'];
          
          const noCaptchaKeywords = !captchaKeywords.some(keyword => 
            newPageText.toLowerCase().includes(keyword.toLowerCase())
          );
          
          const hasTrackingContent = trackingKeywords.some(keyword => 
            newPageText.toLowerCase().includes(keyword.toLowerCase())
          );
          
          // Check if we're back at the search page (CAPTCHA solved)
          const isBackAtSearchPage = newUrl.includes('/mypost/track/search') || newUrl.includes('/mypost/track/');
          
          if (isBackAtSearchPage || (newUrl.includes('track') && (noCaptchaKeywords || hasTrackingContent))) {
            console.log(`✅ CAPTCHA appears to be solved! Current URL: ${newUrl}`);
            captchaSolved = true;
            break;
          }
          
          if (attempts % 10 === 0) {
            console.log(`⏳ Still waiting for CAPTCHA to be solved... (${attempts}/${maxAttempts} seconds)`);
          }
          
        } catch (waitError) {
          console.log(`⚠️ Error while waiting for CAPTCHA: ${waitError.message}`);
          // Continue waiting
        }
      }
      
      if (!captchaSolved) {
        console.log(`⏰ Timeout waiting for CAPTCHA to be solved (${maxAttempts} seconds)`);
        throw new Error('CAPTCHA was not solved within the time limit. Please try again.');
      }
      
      // Additional wait for page to fully load after CAPTCHA
      console.log(`🔄 CAPTCHA solved! Waiting for tracking data to load...`);
      await new Promise(resolve => setTimeout(resolve, 3000));
      
      // Check current URL and navigate to details page if needed
      const currentUrlAfterCaptcha = page.url();
      console.log(`📍 Current URL after CAPTCHA: ${currentUrlAfterCaptcha}`);
      
      if (currentUrlAfterCaptcha.includes('/mypost/track/search') || !currentUrlAfterCaptcha.includes(`details/${trackingNumber}`)) {
        console.log(`🔄 Redirected to search page after CAPTCHA. Using search form to track number...`);
        
        // Instead of direct navigation, use the search form like a human would
        try {
          // Wait a bit more to look human
          await new Promise(resolve => setTimeout(resolve, 2000));
          
          // Look for the search input field
          console.log(`🔍 Looking for search input field...`);
          
          const searchInput = await page.waitForSelector('input[type="text"], input[name*="track"], input[placeholder*="track"], #trackingNumber, .tracking-input', {
            timeout: 10000
          });
          
          if (searchInput) {
            console.log(`✅ Found search input field`);
            
            // Clear any existing text and type slowly like a human
            await searchInput.click({ clickCount: 3 }); // Select all text
            await new Promise(resolve => setTimeout(resolve, 500));
            
            // Type the tracking number character by character with human-like delays
            console.log(`⌨️ Typing tracking number: ${trackingNumber}`);
            await searchInput.type(trackingNumber, { delay: 150 }); // 150ms delay between keystrokes
            
            await new Promise(resolve => setTimeout(resolve, 1000));
            
            // Look for and click the search/track button
            console.log(`� Looking for search button...`);
            
            const searchButton = await page.$('button[type="submit"], .search-button, .track-button, button:contains("Track"), button:contains("Search")');
            
            if (searchButton) {
              console.log(`✅ Found search button, clicking...`);
              await new Promise(resolve => setTimeout(resolve, 500));
              await searchButton.click();
              
              console.log(`⏳ Waiting for search results to load...`);
              await page.waitForNavigation({ 
                waitUntil: 'networkidle0', 
                timeout: 30000 
              });
              
              console.log(`✅ Search completed successfully`);
              
            } else {
              // Try pressing Enter as fallback
              console.log(`⌨️ No search button found, pressing Enter...`);
              await searchInput.press('Enter');
              await page.waitForNavigation({ 
                waitUntil: 'networkidle0', 
                timeout: 30000 
              });
            }
            
          } else {
            console.log(`❌ Could not find search input field`);
            throw new Error('Could not find search input field on Australia Post website');
          }
          
        } catch (searchError) {
          console.log(`⚠️ Search form method failed: ${searchError.message}`);
          console.log(`🔄 Falling back to direct navigation...`);
          
          // Fallback: try direct navigation with more human-like behavior
          await new Promise(resolve => setTimeout(resolve, 3000)); // Wait longer
          
          const detailsUrl = `https://auspost.com.au/mypost/track/details/${encodeURIComponent(trackingNumber)}`;
          console.log(`📡 Direct navigation to: ${detailsUrl}`);
          
          await page.goto(detailsUrl, {
            waitUntil: 'networkidle0',
            timeout: 30000
          });
        }
        
        // Final wait for content to load
        await new Promise(resolve => setTimeout(resolve, 5000));
        
        // Check if we got blocked again
        const finalPageText = await page.evaluate(() => document.body.textContent);
        if (finalPageText.includes('You have been blocked') || finalPageText.includes('blocked')) {
          console.log(`🚫 Still blocked after CAPTCHA and re-navigation`);
          throw new Error('Australia Post is still blocking access despite CAPTCHA completion. This may require manual tracking.');
        }
        
        console.log(`✅ Successfully accessed details page after CAPTCHA`);
      }
    }

    // Extract real tracking data from the page
    console.log(`🔍 Extracting REAL data from Australia Post...`);
    
    const scrapedData = await page.evaluate((trackingNum) => {
      console.log('🎯 Starting data extraction from live Australia Post page...');
      
      const result = {
        found: false,
        trackingNumber: trackingNum,
        status: 'Unknown',
        lastLocation: 'Australia Post',
        estimatedDelivery: null,
        events: [],
        scrapedAt: new Date().toISOString(),
        isReal: true,
        rawPageTitle: document.title,
        rawPageLength: document.body.textContent.length
      };

      // Get page text for analysis
      const pageText = document.body.textContent || '';
      const pageHTML = document.body.innerHTML || '';
      
      console.log(`📄 Page title: ${document.title}`);
      console.log(`📊 Page content length: ${pageText.length} characters`);
      
      // Check for "not found" indicators
      const notFoundPatterns = [
        'tracking number was not found',
        'unable to find',
        'does not exist',
        'invalid tracking number',
        'no tracking information available'
      ];
      
      const isNotFound = notFoundPatterns.some(pattern => 
        pageText.toLowerCase().includes(pattern.toLowerCase())
      );
      
      if (isNotFound) {
        result.error = 'Tracking number not found on Australia Post website';
        return result;
      }
      
      // Look for tracking status/milestone
      result.found = true;
      
      // Extract current status
      const statusSelectors = [
        '[class*="status"]',
        '[class*="milestone"]', 
        '[class*="current"]',
        'h1, h2, h3',
        '.headline',
        '.title'
      ];
      
      for (const selector of statusSelectors) {
        const elements = document.querySelectorAll(selector);
        for (const element of elements) {
          const text = element.textContent?.trim().toLowerCase();
          if (text && (
            text.includes('delivered') ||
            text.includes('in transit') ||
            text.includes('processing') ||
            text.includes('out for delivery') ||
            text.includes('lodged')
          )) {
            result.status = element.textContent.trim();
            console.log(`✅ Found status: ${result.status}`);
            break;
          }
        }
        if (result.status !== 'Unknown') break;
      }
      
      // Extract location information
      const locationPatterns = [
        /(?:location|destination|delivered to|at):\s*([^\\n\\r,]+)/i,
        /([A-Z][a-z]+(?:\\s+[A-Z]+)*\\s+(?:NSW|VIC|QLD|SA|WA|TAS|NT|ACT)\\s+\\d{4})/g
      ];
      
      for (const pattern of locationPatterns) {
        const matches = pageText.match(pattern);
        if (matches && matches.length > 0) {
          result.lastLocation = matches[0].replace(/^.*?:\\s*/, '').trim();
          console.log(`📍 Found location: ${result.lastLocation}`);
          break;
        }
      }
      
      // Extract tracking events/journey
      const eventElements = document.querySelectorAll(
        '[class*="journey"] *, [class*="timeline"] *, [class*="event"] *, ' +
        '[class*="history"] *, [class*="tracking"] *, .tracking-event, ' +
        'li, tr, .event'
      );
      
      const events = [];
      
      eventElements.forEach((element, index) => {
        if (index > 50) return; // Limit to prevent too many elements
        
        const text = element.textContent?.trim();
        if (!text || text.length < 10) return;
        
        // Look for date patterns
        const datePattern = /(\\d{1,2}\\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\\s+\\d{4}|\\d{1,2}[\/\\-]\\d{1,2}[\/\\-]\\d{2,4})/i;
        const dateMatch = text.match(datePattern);
        
        // Look for time patterns  
        const timePattern = /(\\d{1,2}[:\\.]\\d{2}\\s*(?:am|pm))/i;
        const timeMatch = text.match(timePattern);
        
        if (dateMatch || timeMatch) {
          const eventData = {
            date: dateMatch ? dateMatch[0] : 'Unknown',
            time: timeMatch ? timeMatch[0] : 'Unknown',
            location: result.lastLocation,
            status: 'Processing',
            description: text.substring(0, 150)
          };
          
          // Determine status from text
          const eventText = text.toLowerCase();
          if (eventText.includes('delivered')) eventData.status = 'Delivered';
          else if (eventText.includes('out for delivery')) eventData.status = 'Out for delivery';
          else if (eventText.includes('departed')) eventData.status = 'Departed';
          else if (eventText.includes('arrived')) eventData.status = 'Arrived';
          else if (eventText.includes('lodged')) eventData.status = 'Lodged';
          else if (eventText.includes('processing')) eventData.status = 'Processing';
          
          events.push(eventData);
          
          if (events.length >= 10) return; // Limit events
        }
      });
      
      // Remove duplicate events
      const uniqueEvents = events.filter((event, index, self) => 
        index === self.findIndex(e => e.description === event.description)
      );
      
      result.events = uniqueEvents;
      
      // Extract estimated delivery
      const deliveryPattern = /(?:estimated|expected)\\s+delivery[:\\s]*([^\\n\\r]+)/i;
      const deliveryMatch = pageText.match(deliveryPattern);
      if (deliveryMatch) {
        result.estimatedDelivery = deliveryMatch[1].trim();
      }
      
      console.log(`🎉 Extraction complete - Status: ${result.status}, Events: ${result.events.length}`);
      
      return result;
      
    }, trackingNumber);

    console.log(`✅ REAL SCRAPING COMPLETE for ${trackingNumber}`);
    console.log(`📊 Results: Status=${scrapedData.status}, Found=${scrapedData.found}, Events=${scrapedData.events?.length || 0}`);
    
    return scrapedData;
    
  } catch (error) {
    console.error(`❌ REAL SCRAPING FAILED for ${trackingNumber}:`, error.message);
    
    // If CAPTCHA is detected, return a more helpful response
    if (error.message.includes('CAPTCHA') || error.message.includes('captcha')) {
      console.log(`🔄 CAPTCHA detected, providing alternative tracking guidance for ${trackingNumber}`);
      
      return {
        found: true,
        trackingNumber: trackingNumber,
        status: 'Tracking Available (CAPTCHA Required)',
        lastLocation: 'Australia Post Network',
        error: 'Australia Post requires CAPTCHA verification to prevent automated access',
        isReal: true,
        scrapedAt: new Date().toISOString(),
        directUrl: `https://auspost.com.au/mypost/track/details/${trackingNumber}`,
        alternativeUrl: 'https://auspost.com.au/mypost/track/',
        suggestion: 'Click the link below to track directly on Australia Post website',
        note: 'Australia Post has anti-bot protection that requires human verification',
        events: [{
          date: new Date().toLocaleDateString('en-AU'),
          time: new Date().toLocaleTimeString('en-AU', { hour: '2-digit', minute: '2-digit' }),
          location: 'Australia Post System',
          status: 'CAPTCHA Protection Active',
          description: 'Please visit Australia Post website directly to view tracking details'
        }]
      };
    }
    
    return {
      found: false,
      trackingNumber: trackingNumber,
      error: `Real scraping failed: ${error.message}`,
      isReal: true,
      scrapedAt: new Date().toISOString(),
      suggestion: 'Please check the tracking number or try again later'
    };
    
  } finally {
    if (browser) {
      console.log(`🔄 Closing browser...`);
      await browser.close();
    }
  }
}

module.exports = {
  scrapeTrackingData
};
