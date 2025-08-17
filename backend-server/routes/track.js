const express = require('express');
const { scrapeTrackingData } = require('../utils/scraper');
const router = express.Router();

// Validate tracking number format
const validateTrackingNumber = (trackingNumber) => {
  // Australia Post tracking numbers can be:
  // - Express Post: 7XX 1000 0000 000X (with or without spaces)
  // - Registered Post: RR123456789AU
  // - Country Post: CP123456789AU  
  // - StarTrack: 3S123456789
  // - General: Any mix of letters and numbers, 8-20 characters
  
  // Remove spaces and convert to uppercase for validation
  const cleanNumber = trackingNumber.replace(/\s+/g, '').toUpperCase();
  
  // Allow various Australia Post formats
  const patterns = [
    /^7[A-Z]{2}\d{10}$/,           // Express Post: 7XX1000000000X
    /^[A-Z]{2}\d{9}[A-Z]{2}$/,     // International: RR123456789AU
    /^[A-Z]{1,3}\d{8,12}[A-Z]{0,2}$/, // Various formats
    /^\d{8,15}$/,                  // Simple numeric
    /^[A-Z0-9]{8,20}$/             // General alphanumeric
  ];
  
  return patterns.some(pattern => pattern.test(cleanNumber));
};

// GET /api/track/:trackingNumber
router.get('/track/:trackingNumber', async (req, res) => {
  try {
    const { trackingNumber } = req.params;
    
    // Clean and validate tracking number
    const cleanTrackingNumber = trackingNumber.trim().replace(/\s+/g, '');
    
    if (!cleanTrackingNumber) {
      return res.status(400).json({
        success: false,
        error: 'Missing tracking number',
        message: 'Please provide a valid tracking number'
      });
    }

    if (!validateTrackingNumber(cleanTrackingNumber)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid tracking number format',
        message: 'Tracking number must be 9-13 characters with letters and numbers only'
      });
    }

    console.log(`🔍 Tracking request for: ${cleanTrackingNumber}`);

    // Scrape tracking data
    const trackingData = await scrapeTrackingData(cleanTrackingNumber);

    if (!trackingData.found) {
      return res.status(404).json({
        success: false,
        error: 'Tracking number not found',
        message: 'No tracking information found for this number. Please check and try again.',
        trackingNumber: cleanTrackingNumber
      });
    }

    res.json({
      success: true,
      data: trackingData,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('Tracking API Error:', error);
    
    if (error.code === 'ENOTFOUND' || error.code === 'ECONNREFUSED') {
      return res.status(503).json({
        success: false,
        error: 'Service unavailable',
        message: 'Unable to connect to Australia Post. Please try again later.'
      });
    }

    if (error.response?.status === 404) {
      return res.status(404).json({
        success: false,
        error: 'Tracking number not found',
        message: 'No tracking information found for this number'
      });
    }

    res.status(500).json({
      success: false,
      error: 'Tracking service error',
      message: 'An error occurred while fetching tracking information'
    });
  }
});

// POST /api/track (for bulk tracking)
router.post('/track', async (req, res) => {
  try {
    const { trackingNumbers } = req.body;

    if (!trackingNumbers || !Array.isArray(trackingNumbers)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid request',
        message: 'Please provide an array of tracking numbers'
      });
    }

    if (trackingNumbers.length === 0 || trackingNumbers.length > 10) {
      return res.status(400).json({
        success: false,
        error: 'Invalid number of tracking numbers',
        message: 'Please provide 1-10 tracking numbers'
      });
    }

    console.log(`🔍 Bulk tracking request for ${trackingNumbers.length} items`);

    const results = await Promise.allSettled(
      trackingNumbers.map(async (trackingNumber) => {
        const cleanNumber = trackingNumber.trim().replace(/\s+/g, '');
        if (!validateTrackingNumber(cleanNumber)) {
          throw new Error(`Invalid tracking number: ${cleanNumber}`);
        }
        return await scrapeTrackingData(cleanNumber);
      })
    );

    const trackingResults = results.map((result, index) => {
      if (result.status === 'fulfilled') {
        return {
          trackingNumber: trackingNumbers[index],
          success: true,
          data: result.value
        };
      } else {
        return {
          trackingNumber: trackingNumbers[index],
          success: false,
          error: result.reason.message
        };
      }
    });

    res.json({
      success: true,
      results: trackingResults,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('Bulk tracking error:', error);
    res.status(500).json({
      success: false,
      error: 'Bulk tracking service error',
      message: 'An error occurred while processing tracking requests'
    });
  }
});

module.exports = router;
