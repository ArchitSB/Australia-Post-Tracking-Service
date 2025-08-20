const puppeteer = require('puppeteer');

/**
 * Scrape real tracking data from Australia Post website using Puppeteer
 * @param {string} trackingNumber - The tracking number to lookup
 * @returns {Promise<Object>} Real tracking data object
 */
async function scrapeTrackingData(trackingNumber) {
  console.log(`🔍 Starting REAL web scraping for tracking number: ${trackingNumber}`);
  console.log(`🌐 Target URLs: https://auspost.com.au/mypost/track/search and https://auspost.com.au/mypost/track/details/${trackingNumber}`);

  let browser = null;
  
  try {
    // Launch Puppeteer browser optimized for Australia Post
    browser = await puppeteer.launch({
      headless: 'new',
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-gpu',
        '--disable-web-security',
        '--disable-features=VizDisplayCompositor',
        '--disable-extensions',
        '--disable-plugins',
        '--ignore-certificate-errors',
        '--disable-blink-features=AutomationControlled',
        '--user-agent=Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
      ],
      ignoreHTTPSErrors: true,
      timeout: 15000
    });

    const page = await browser.newPage();
    
    // Set realistic browser environment
    await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');
    await page.setViewport({ width: 1920, height: 1080 });
    
    // Block unnecessary resources to speed up loading
    await page.setRequestInterception(true);
    page.on('request', (req) => {
      const resourceType = req.resourceType();
      if (['image', 'media', 'font'].includes(resourceType)) {
        req.abort();
      } else {
        req.continue();
      }
    });

    // Set timeouts
    page.setDefaultTimeout(12000);
    page.setDefaultNavigationTimeout(12000);
    
    // Try the direct details URL first
    const detailsUrl = `https://auspost.com.au/mypost/track/details/${encodeURIComponent(trackingNumber)}`;
    
    console.log(`📡 Loading details page: ${detailsUrl}`);
    
    try {
      await page.goto(detailsUrl, {
        waitUntil: 'networkidle0',
        timeout: 12000
      });
      
      console.log(`✅ Details page loaded, waiting for content...`);
      
      // Wait for tracking content to load
      await page.waitForSelector('body', { timeout: 5000 });
      
      // Additional wait for dynamic content
      await new Promise(resolve => setTimeout(resolve, 3000));
      
    } catch (detailsError) {
      console.log(`⚠️ Details page failed: ${detailsError.message}`);
      
      // Fallback to search page
      const searchUrl = `https://auspost.com.au/mypost/track/search`;
      console.log(`🔄 Trying search page: ${searchUrl}`);
      
      await page.goto(searchUrl, {
        waitUntil: 'networkidle0',
        timeout: 12000
      });
      
      // Find and fill the search input
      const searchInput = await page.$('input[type="text"], input[name*="track"], input[placeholder*="track"], #tracking-input, .search-input');
      if (searchInput) {
        await searchInput.type(trackingNumber);
        
        // Find and click search button
        const searchButton = await page.$('button[type="submit"], .search-button, .track-button, button:contains("Track")');
        if (searchButton) {
          await searchButton.click();
          await page.waitForNavigation({ waitUntil: 'networkidle0', timeout: 10000 });
        }
      }
      
      await new Promise(resolve => setTimeout(resolve, 3000));
    }
    
    console.log(`📋 Extracting tracking data from Australia Post...`);
    
    // Extract tracking information from the loaded page
    const trackingData = await page.evaluate((trackingNum) => {
      console.log('🔍 Starting data extraction from Australia Post page...');
      
      const pageText = document.body.textContent || '';
      const pageHTML = document.body.innerHTML || '';
      
      console.log('Page text length:', pageText.length);
      console.log('Page HTML length:', pageHTML.length);
      
      // Check if tracking number was not found
      const notFoundKeywords = [
        'not found', 'cannot be found', 'unable to locate', 'invalid tracking',
        'no results', 'does not exist', 'sorry, we couldn\'t find',
        'no tracking information', 'tracking number is not valid'
      ];
      
      const isNotFound = notFoundKeywords.some(keyword => 
        pageText.toLowerCase().includes(keyword.toLowerCase())
      );
      
      if (isNotFound) {
        return {
          found: false,
          trackingNumber: trackingNum,
          error: 'Tracking number not found on Australia Post website'
        };
      }
      
      // Initialize result object
      const result = {
        found: true,
        trackingNumber: trackingNum,
        status: 'Processing',
        lastLocation: 'Australia Post',
        estimatedDelivery: null,
        events: [],
        scrapedAt: new Date().toISOString(),
        isReal: true
      };
      
      // Extract current status/milestone
      let statusFound = false;
      
      // 1. Look for milestone or status text
      const statusPatterns = [
        /current\s+milestone[:\s]*([^\n\r•]+)/i,
        /status[:\s]*([^\n\r•]+)/i,
        /milestone[:\s]*([^\n\r•]+)/i,
        /(delivered|in\s+transit|pending|processing|out\s+for\s+delivery)/i
      ];
      
      for (const pattern of statusPatterns) {
        const match = pageText.match(pattern);
        if (match && match[1]) {
          result.status = match[1].trim().split(/[\n\r•]/)[0].trim();
          statusFound = true;
          console.log('Found status:', result.status);
          break;
        }
      }
      
      // 2. Look for status in specific elements
      if (!statusFound) {
        const statusElements = document.querySelectorAll(
          '.status, .milestone, .current-status, .tracking-status, ' +
          '[class*="status"], [class*="milestone"], ' +
          'h1, h2, h3, .headline, .title'
        );
        
        for (const element of statusElements) {
          const text = element.textContent?.trim();
          if (text && (
            text.toLowerCase().includes('delivered') ||
            text.toLowerCase().includes('in transit') ||
            text.toLowerCase().includes('pending') ||
            text.toLowerCase().includes('processing') ||
            text.toLowerCase().includes('out for delivery')
          )) {
            result.status = text;
            statusFound = true;
            console.log('Found status in element:', result.status);
            break;
          }
        }
      }
      
      // 3. Extract location information
      const locationPatterns = [
        /(?:delivered\s+(?:to|in)|last\s+location)[:\s]*([^\n\r•]+)/i,
        /(?:location|destination)[:\s]*([^\n\r•]+)/i
      ];
      
      for (const pattern of locationPatterns) {
        const match = pageText.match(pattern);
        if (match && match[1]) {
          result.lastLocation = match[1].trim().split(/[\n\r•]/)[0].trim();
          console.log('Found location:', result.lastLocation);
          break;
        }
      }
      
      // 4. Extract journey events
      const events = [];
      
      // Look for event elements in the journey/timeline
      const eventElements = document.querySelectorAll(
        '.journey-item, .timeline-item, .event, .tracking-event, ' +
        '[class*="journey"], [class*="timeline"], [class*="event"], ' +
        'tr, li'
      );
      
      eventElements.forEach((element, index) => {
        const text = element.textContent?.trim();
        if (!text || text.length < 10) return;
        
        // Look for date patterns
        const datePatterns = [
          /(\d{1,2})\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\s*(\d{2,4})?/i,
          /(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})/,
          /(mon|tue|wed|thu|fri|sat|sun)\s+(\d{1,2})\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/i
        ];
        
        let dateFound = null;
        for (const pattern of datePatterns) {
          const match = text.match(pattern);
          if (match) {
            dateFound = match[0];
            break;
          }
        }
        
        // Look for time patterns
        const timePattern = /(\d{1,2})[:\.](\d{2})\s*(am|pm)/i;
        const timeMatch = text.match(timePattern);
        const timeFound = timeMatch ? timeMatch[0] : 'N/A';
        
        if (dateFound) {
          // Extract description (remove date/time)
          let description = text
            .replace(dateFound, '')
            .replace(timeFound, '')
            .replace(/[•\-\|]/g, '')
            .trim();
          
          if (description.length > 5) {
            // Determine event status
            let eventStatus = 'Processing';
            const desc = description.toLowerCase();
            if (desc.includes('delivered')) eventStatus = 'Delivered';
            else if (desc.includes('picked up')) eventStatus = 'Picked up';
            else if (desc.includes('lodged')) eventStatus = 'Lodged';
            else if (desc.includes('departed')) eventStatus = 'Departed';
            else if (desc.includes('arrived')) eventStatus = 'Arrived';
            else if (desc.includes('customs')) eventStatus = 'Customs';
            else if (desc.includes('transit')) eventStatus = 'In Transit';
            else if (desc.includes('delivery')) eventStatus = 'Out for delivery';
            
            // Extract location from description
            let location = 'Australia Post';
            const locationMatch = description.match(/([A-Z][A-Z\s,()]+(?:NSW|VIC|QLD|SA|WA|TAS|NT|ACT|IN))/);
            if (locationMatch) {
              location = locationMatch[1].trim();
            }
            
            events.push({
              date: dateFound,
              time: timeFound,
              location: location,
              status: eventStatus,
              description: description.substring(0, 100)
            });
          }
        }
      });
      
      // Remove duplicates and limit events
      const uniqueEvents = events.filter((event, index, self) => 
        index === self.findIndex(e => 
          e.description === event.description && e.date === event.date
        )
      );
      
      result.events = uniqueEvents.slice(0, 25);
      
      // Set estimated delivery for delivered packages
      if (result.status.toLowerCase().includes('delivered')) {
        const deliveryPattern = /delivered[^\d]*(\d{1,2}[\s\-\/](jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[\s\-\/]?\d{2,4}?)/i;
        const deliveryMatch = pageText.match(deliveryPattern);
        if (deliveryMatch) {
          result.estimatedDelivery = deliveryMatch[1];
        }
      }
      
      console.log('Extraction complete:', {
        status: result.status,
        location: result.lastLocation,
        eventsCount: result.events.length
      });
      
      return result;
      
    }, trackingNumber);
    
    console.log(`✅ Successfully scraped data for ${trackingNumber}`);
    console.log(`📊 Status: ${trackingData.status}, Location: ${trackingData.lastLocation}, Events: ${trackingData.events?.length || 0}`);
    
    return trackingData;
    
  } catch (error) {
    console.error(`❌ Error scraping tracking data for ${trackingNumber}:`, error.message);
    
    return {
      found: false,
      trackingNumber: trackingNumber,
      error: `Failed to retrieve real-time data from Australia Post: ${error.message}`,
      isReal: false,
      suggestion: 'Please check the tracking number and try again, or visit auspost.com.au directly'
    };
    
  } finally {
    if (browser) {
      await browser.close();
    }
  }
}

module.exports = {
  scrapeTrackingData
};
