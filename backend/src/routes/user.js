const express = require('express');
const { body, validationResult } = require('express-validator');

const { query } = require('../config/database');
const { asyncHandler } = require('../middleware/errorHandler');

const router = express.Router();

/**
 * @route   GET /api/user/preferences
 * @desc    Get user preferences
 * @access  Private
 */
router.get('/preferences', asyncHandler(async (req, res) => {
  const result = await query(`
    SELECT * FROM user_preferences WHERE user_id = $1
  `, [req.user.id]);

  res.json({
    preferences: result.rows[0] || {}
  });
}));

/**
 * @route   PUT /api/user/preferences
 * @desc    Update user preferences
 * @access  Private
 */
router.put('/preferences', asyncHandler(async (req, res) => {
  // TODO: Implement user preferences update
  res.json({
    message: 'Update user preferences - Implementation coming soon'
  });
}));

module.exports = router;
