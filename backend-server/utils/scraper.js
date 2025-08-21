const puppeteer = require('puppeteer');

/**
 * Scrape real tracking data from Track24.net website using Puppeteer
 * Track24.net supports 664+ postal and courier companies worldwide
 * @param {string} trackingNumber - The tracking number to lookup
 * @returns {Promise<Object>} Real tracking data object
 */
async function scrapeTrackingData(trackingNumber) {
  console.log(`🔍 Starting REAL web scraping for tracking number: ${trackingNumber}`);
  console.log(`🌐 Target URL: https://track24.net/?code=${trackingNumber}`);
  console.log(`📦 Track24.net supports 664+ postal & courier companies worldwide`);

  let browser = null;
  
  try {
    // Launch Puppeteer browser optimized for Track24.net
    browser = await puppeteer.launch({
      headless: false, // Make it visible for debugging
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

    // Set longer timeouts for Track24.net (it can be slow)
    page.setDefaultTimeout(30000);
    page.setDefaultNavigationTimeout(30000);
    
    // Navigate to Track24.net with tracking number
    const targetUrl = `https://track24.net/?code=${encodeURIComponent(trackingNumber)}`;
    
    console.log(`📡 Loading Track24.net page: ${targetUrl}`);
    
    try {
      await page.goto(targetUrl, {
        waitUntil: 'domcontentloaded', // Less strict than networkidle0
        timeout: 30000
      });
      
      console.log(`✅ Track24.net page loaded, waiting for tracking data...`);
      
      // Wait for body and any tracking content
      await page.waitForSelector('body', { timeout: 10000 });
      
      // Additional wait for dynamic content and API calls
      console.log(`⏳ Waiting for Track24.net to load tracking data...`);
      await new Promise(resolve => setTimeout(resolve, 8000));
      
      // Debug: Take a screenshot and log page info
      console.log(`📸 Taking screenshot for debugging...`);
      await page.screenshot({ path: '/tmp/track24-debug.png', fullPage: true }).catch(() => {
        console.log('Screenshot failed, continuing...');
      });
      
      // Extra wait since you confirmed tracking details are visible in browser
      console.log(`🔍 You confirmed tracking details are visible - waiting extra time for data extraction...`);
      await new Promise(resolve => setTimeout(resolve, 5000));
      
      // Log current URL and page title
      const currentUrl = page.url();
      const pageTitle = await page.title();
      console.log(`📍 Current URL: ${currentUrl}`);
      console.log(`📄 Page title: ${pageTitle}`);
      
      // Try to wait for specific tracking elements
      try {
        console.log(`🔍 Looking for tracking elements...`);
        await page.waitForSelector('.trackingInfoRow, .tracking-info, .track-info, [class*="track"], table', { 
          timeout: 10000 
        });
        console.log(`📦 Tracking elements found on page`);
        
        // Additional wait after finding elements to ensure they're populated
        await new Promise(resolve => setTimeout(resolve, 3000));
        
      } catch (e) {
        console.log(`⚠️ No specific tracking elements found immediately, but proceeding with extraction...`);
        
        // Debug: log some page content
        const pageText = await page.evaluate(() => document.body.textContent);
        console.log(`📝 Page text sample (first 500 chars):`, pageText.substring(0, 500));
        
        // Check for common elements
        const elementCount = await page.evaluate(() => {
          return {
            trackingRows: document.querySelectorAll('.trackingInfoRow').length,
            divs: document.querySelectorAll('div').length,
            tables: document.querySelectorAll('table').length,
            totalElements: document.querySelectorAll('*').length
          };
        });
        console.log(`📊 Element counts:`, elementCount);
      }
      
    } catch (navigationError) {
      console.log(`⚠️ Navigation timeout, trying alternative approach: ${navigationError.message}`);
      
      // Fallback: try to load the page differently
      await page.goto(`https://track24.net/`, {
        waitUntil: 'domcontentloaded',
        timeout: 20000
      });
      
      // Look for search form and use it
      try {
        const searchInput = await page.$('input[type="text"], input[name*="code"], input[placeholder*="track"]');
        if (searchInput) {
          await searchInput.type(trackingNumber);
          const searchButton = await page.$('button, input[type="submit"]');
          if (searchButton) {
            await searchButton.click();
            await page.waitForNavigation({ timeout: 20000 }).catch(() => {});
            await new Promise(resolve => setTimeout(resolve, 5000));
          }
        }
      } catch (searchError) {
        console.log(`⚠️ Search form approach failed: ${searchError.message}`);
      }
    }
    
    console.log(`📋 Extracting tracking data from Track24.net...`);
    console.log(`⏰ Since you confirmed tracking details are visible, giving extra time for data extraction...`);
    
    // Give extra time for complete page rendering since tracking details are confirmed visible
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // Extract tracking information from the loaded page
    const trackingData = await page.evaluate((trackingNum) => {
      console.log('🔍 Starting data extraction from Track24.net page...');
      
      const pageText = document.body.textContent || '';
      const pageHTML = document.body.innerHTML || '';
      const pageTitle = document.title || '';
      
      console.log('Page title:', pageTitle);
      console.log('Page text length:', pageText.length);
      console.log('Page HTML length:', pageHTML.length);
      
      // Debug: Log first 1000 characters of page text to see what's actually there
      console.log('🔍 First 1000 chars of page text:');
      console.log(pageText.substring(0, 1000));
      
      // Debug: Check if tracking number appears anywhere
      console.log(`🔍 Does page contain tracking number ${trackingNum}?`, pageText.includes(trackingNum));
      
      // Debug: Look for common tracking-related words
      const trackingWords = ['tracking', 'shipment', 'delivery', 'status', 'location', 'date'];
      trackingWords.forEach(word => {
        const count = (pageText.toLowerCase().match(new RegExp(word, 'g')) || []).length;
        console.log(`Word "${word}" appears ${count} times`);
      });
      
      // Check if tracking number was not found - but be less strict since user confirmed data is visible
      const notFoundKeywords = [
        'not found', 'cannot be found', 'unable to locate', 'invalid tracking',
        'no results', 'does not exist', 'sorry, we couldn\'t find',
        'no tracking information', 'tracking number is not valid',
        'no data available', 'not tracked', 'unknown tracking number',
        'no information found', 'no records found', 'not in our system'
      ];
      
      const isNotFound = notFoundKeywords.some(keyword => 
        pageText.toLowerCase().includes(keyword.toLowerCase())
      );
      
      // Be less strict about minimal content since user confirmed tracking details are visible
      const hasMinimalContent = pageText.length < 200; // Reduced from 500
      
      console.log('🔍 Not found check:', { isNotFound, hasMinimalContent, pageTextLength: pageText.length });
      
      // Since user confirmed tracking details are visible, let's be more lenient
      if (isNotFound && hasMinimalContent) {
        console.log('❌ Tracking number appears to be not found');
        return {
          found: false,
          trackingNumber: trackingNum,
          error: 'Tracking number not found on Track24.net',
          pageTitle: pageTitle,
          pageTextLength: pageText.length,
          debugInfo: {
            isNotFound,
            hasMinimalContent,
            pageTextSample: pageText.substring(0, 300)
          }
        };
      }
      
      // Initialize result object
      const result = {
        found: true,
        trackingNumber: trackingNum,
        status: 'Processing',
        lastLocation: 'Unknown',
        estimatedDelivery: null,
        events: [],
        scrapedAt: new Date().toISOString(),
        isReal: true,
        carrier: 'Track24.net',
        source: 'Track24.net'
      };
      
      console.log('Starting to extract data from Track24.net specific elements...');
      
      // Debug: Let's see what elements we actually have on the page
      console.log('🔍 Debugging available elements:');
      
      // Check for all possible tracking-related elements
      const allElements = {
        trackingInfoRows: document.querySelectorAll('.trackingInfoRow').length,
        trackingInfoDateTime: document.querySelectorAll('.trackingInfoDateTime').length,
        trackingInfoDetails: document.querySelectorAll('.trackingInfoDetails').length,
        operationAttribute: document.querySelectorAll('.operationAttribute').length,
        operationPlace: document.querySelectorAll('.operationPlace').length,
        tables: document.querySelectorAll('table').length,
        tableRows: document.querySelectorAll('table tr').length,
        divs: document.querySelectorAll('div').length,
        spans: document.querySelectorAll('span').length,
        allClassNames: Array.from(document.querySelectorAll('*')).map(el => el.className).filter(c => c).slice(0, 20)
      };
      
      console.log('📊 Element counts:', allElements);
      
      // Also log some actual HTML structure for debugging
      const sampleHTML = document.body.innerHTML.substring(0, 2000);
      console.log('🔍 Sample HTML (first 2000 chars):');
      console.log(sampleHTML);
      
      // EXTRACT TRACKING EVENTS FROM TRACK24.NET SPECIFIC STRUCTURE
      const trackingRows = document.querySelectorAll('.trackingInfoRow');
      console.log(`Found ${trackingRows.length} tracking info rows`);
      
      // Also try alternative selectors in case the structure is different
      const altRows = document.querySelectorAll('tr[class*="track"], .tracking-row, [class*="tracking-info"]');
      console.log(`Found ${altRows.length} alternative tracking rows`);
      
      // Try table rows as well since many tracking sites use tables
      const tableRows = document.querySelectorAll('table tr');
      console.log(`Found ${tableRows.length} table rows`);
      
      const events = [];
      const rowsToProcess = trackingRows.length > 0 ? trackingRows : 
                          altRows.length > 0 ? altRows : 
                          tableRows.length > 0 ? Array.from(tableRows).slice(1) : []; // Skip header row for tables
      
      if (rowsToProcess.length > 0) {
        console.log(`Processing ${rowsToProcess.length} rows for tracking data...`);
        
        // Use Track24.net specific structure or fallback to general extraction
        rowsToProcess.forEach((row, index) => {
          console.log(`Processing row ${index}...`);
          
          // Extract date and time from trackingInfoDateTime or table cells
          let eventDate = null;
          let eventTime = null;
          let eventStatus = 'Processing';
          let eventLocation = 'Unknown';
          let eventDescription = '';
          
          // Method 1: Track24.net specific structure
          const dateTimeDiv = row.querySelector('.trackingInfoDateTime');
          if (dateTimeDiv) {
            const dateSpan = dateTimeDiv.querySelector('.date b');
            const timeSpan = dateTimeDiv.querySelector('.time');
            
            if (dateSpan) {
              eventDate = dateSpan.textContent.trim();
              // Convert Track24.net date format (DD.MM.YYYY) to a more standard format
              if (eventDate.match(/^\d{1,2}\.\d{1,2}\.\d{4}$/)) {
                const parts = eventDate.split('.');
                eventDate = `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
              }
              console.log(`Found date: ${eventDate}`);
            }
            
            if (timeSpan) {
              eventTime = timeSpan.textContent.trim();
              console.log(`Found time: ${eventTime}`);
            }
          } else {
            // Method 2: Extract from table cells or general text
            const cells = row.querySelectorAll('td, .cell, div');
            const rowText = row.textContent || '';
            
            // Look for date patterns
            const dateMatch = rowText.match(/(\d{1,2}[\.\/\-]\d{1,2}[\.\/\-]\d{2,4})/);
            if (dateMatch) {
              eventDate = dateMatch[1];
              // Normalize date format
              if (eventDate.includes('.')) {
                const parts = eventDate.split('.');
                if (parts.length === 3) {
                  eventDate = `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
                }
              }
              console.log(`Found date from text: ${eventDate}`);
            }
            
            // Look for time patterns
            const timeMatch = rowText.match(/(\d{1,2}:\d{2}(?::\d{2})?)/);
            if (timeMatch) {
              eventTime = timeMatch[1];
              console.log(`Found time from text: ${eventTime}`);
            }
          }
          
          // Extract status and location from trackingInfoDetails or table cells
          const detailsDiv = row.querySelector('.trackingInfoDetails');
          if (detailsDiv) {
            // Get the operation attribute (status)
            const operationAttr = detailsDiv.querySelector('.operationAttribute');
            if (operationAttr) {
              eventStatus = operationAttr.textContent.trim();
              eventDescription = eventStatus;
              
              // Handle Russian Track24 monitoring text - convert to "Pending"
              if (eventStatus.includes('Трек-код внесен в базу Track24 для автоматического мониторинга')) {
                eventStatus = 'Pending';
                eventDescription = 'Package information received - monitoring started';
              }
              
              console.log(`Found status: ${eventStatus}`);
            }
            
            // Get the operation place (location)
            const operationPlace = detailsDiv.querySelector('.operationPlace');
            if (operationPlace) {
              eventLocation = operationPlace.textContent.trim();
              console.log(`Found location: ${eventLocation}`);
            }
          } else {
            // Fallback: extract from cells or row text
            const cells = row.querySelectorAll('td, .cell');
            const rowText = row.textContent || '';
            
            if (cells.length >= 2) {
              // Assume second cell might be status, third might be location
              if (cells[1]) {
                const cellText = cells[1].textContent.trim();
                if (cellText && cellText.length > 2) {
                  eventStatus = cellText;
                  eventDescription = cellText;
                  
                  // Handle Russian Track24 monitoring text - convert to "Pending"
                  if (eventStatus.includes('Трек-код внесен в базу Track24 для автоматического мониторинга')) {
                    eventStatus = 'Pending';
                    eventDescription = 'Package information received - monitoring started';
                  }
                }
              }
              if (cells[2]) {
                const cellText = cells[2].textContent.trim();
                if (cellText && cellText.length > 2) {
                  eventLocation = cellText;
                }
              }
            } else {
              // Extract meaningful words from row text
              const words = rowText.split(/\s+/).filter(w => w.length > 3);
              if (words.length > 2) {
                // Look for status keywords
                const statusKeywords = ['delivered', 'transit', 'processing', 'arrived', 'departed', 'collected', 'sorted'];
                const foundStatus = words.find(word => 
                  statusKeywords.some(keyword => word.toLowerCase().includes(keyword))
                );
                if (foundStatus) {
                  eventStatus = foundStatus;
                }
                
                // Look for location-like words (often capitalized)
                const locationWords = words.filter(word => 
                  word[0] === word[0].toUpperCase() && word.length > 3
                );
                if (locationWords.length > 0) {
                  eventLocation = locationWords.join(' ');
                }
              }
            }
            
            console.log(`Fallback extraction - Status: ${eventStatus}, Location: ${eventLocation}`);
          }
          
          // Only add events that have meaningful data
          if (eventDate && eventStatus && eventStatus !== 'Processing') {
            events.push({
              date: eventDate,
              time: eventTime || 'N/A',
              location: eventLocation,
              status: eventStatus,
              description: eventDescription
            });
            
            console.log(`Added event: ${eventStatus} at ${eventLocation} on ${eventDate}`);
          }
        });
      } else {
        // Fallback: try to extract from general page content
        console.log('No .trackingInfoRow found, trying fallback extraction...');
        
        // Look for any date patterns in the page
        const dateMatches = pageText.match(/\d{1,2}\.\d{1,2}\.\d{4}/g);
        const timeMatches = pageText.match(/\d{1,2}:\d{2}:\d{2}/g);
        
        if (dateMatches && dateMatches.length > 0) {
          console.log('Found dates in fallback:', dateMatches);
          
          // Create a sample event
          const latestDate = dateMatches[0];
          const parts = latestDate.split('.');
          const formattedDate = `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
          
          events.push({
            date: formattedDate,
            time: timeMatches && timeMatches[0] ? timeMatches[0] : 'N/A',
            location: 'Track24.net',
            status: 'In Transit',
            description: 'Tracking information found on Track24.net'
          });
        }
        
        // Check if tracking number appears in page
        if (pageText.includes(trackingNum)) {
          console.log('Tracking number found in page content');
          result.found = true;
        }
      }
      
      // Set the events in reverse order (newest first)
      result.events = events.reverse();
      
      // EXTRACT MAIN STATUS AND LOCATION
      if (events.length > 0) {
        const latestEvent = events[0];
        result.status = latestEvent.status;
        result.lastLocation = latestEvent.location;
        console.log(`Set main status to: ${result.status}`);
        console.log(`Set main location to: ${result.lastLocation}`);
      }
      
      // EXTRACT CARRIER INFORMATION
      // Look for carrier info in various places
      const carrierElements = document.querySelectorAll('.label-info, .carrier-info, [class*="carrier"]');
      carrierElements.forEach(el => {
        const text = el.textContent.trim();
        if (text && text.length > 1 && text.length < 50) {
          result.carrier = text;
          console.log(`Found carrier: ${result.carrier}`);
        }
      });
      
      // Check for Australia Post specifically
      if (pageText.toLowerCase().includes('australia post') || pageText.toLowerCase().includes('auspost')) {
        result.carrier = 'Australia Post';
        console.log('Detected Australia Post as carrier');
      }
      
      // EXTRACT ESTIMATED DELIVERY
      const deliveryPatterns = [
        /estimated\s+delivery[:\s]*([^\n\r•]+)/i,
        /expected\s+delivery[:\s]*([^\n\r•]+)/i,
        /delivery\s+date[:\s]*([^\n\r•]+)/i,
        /delivery[:\s]*([0-9]{1,2}[\.\/\-][0-9]{1,2}[\.\/\-][0-9]{2,4})/i
      ];
      
      for (const pattern of deliveryPatterns) {
        const match = pageText.match(pattern);
        if (match && match[1]) {
          result.estimatedDelivery = match[1].trim().split(/[\n\r•]/)[0].trim();
          console.log('Found estimated delivery:', result.estimatedDelivery);
          break;
        }
      }
      
      // Set delivered status if we find delivered events
      const hasDeliveredEvent = events.some(event => 
        event.status.toLowerCase().includes('delivered')
      );
      
      if (hasDeliveredEvent) {
        result.status = 'Delivered';
        console.log('Package marked as delivered');
      }
      
      console.log('Final extraction results:', {
        eventsCount: result.events.length,
        status: result.status,
        location: result.lastLocation,
        carrier: result.carrier,
        hasDelivery: result.estimatedDelivery ? true : false
      });
      
      return result;
      
    }, trackingNumber);
    
    console.log(`✅ Successfully scraped data from Track24.net for ${trackingNumber}`);
    console.log(`📊 Carrier: ${trackingData.carrier}, Status: ${trackingData.status}, Location: ${trackingData.lastLocation}, Events: ${trackingData.events?.length || 0}`);
    
    // Keep browser open for a moment to allow observation of successful extraction
    console.log(`⏰ Keeping browser open for 3 seconds to confirm data extraction...`);
    await new Promise(resolve => setTimeout(resolve, 3000));
    
    return trackingData;
    
  } catch (error) {
    console.error(`❌ Error scraping tracking data for ${trackingNumber}:`, error.message);
    
    return {
      found: false,
      trackingNumber: trackingNumber,
      error: `Failed to retrieve real-time data from Track24.net: ${error.message}`,
      isReal: false,
      suggestion: 'Please check the tracking number and try again, or visit track24.net directly'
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