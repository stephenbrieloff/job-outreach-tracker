const express = require('express');
const { body, query: queryValidator, validationResult } = require('express-validator');

const { query } = require('../config/database');
const { asyncHandler, AppError } = require('../middleware/errorHandler');
const logger = require('../utils/logger');

const router = express.Router();

/**
 * @route   GET /api/outreach
 * @desc    Get all outreach entries for the authenticated user
 * @access  Private
 */
router.get('/', asyncHandler(async (req, res) => {
  const { page = 1, limit = 10, search, status, company } = req.query;
  const offset = (page - 1) * limit;

  // Build dynamic query based on filters
  let baseQuery = `
    SELECT oe.*, 
           fu.follow_up_date, 
           fu.completed as follow_up_completed_status
    FROM outreach_entries oe
    LEFT JOIN follow_ups fu ON oe.id = fu.outreach_entry_id AND fu.completed = false
    WHERE oe.user_id = $1
  `;
  
  const queryParams = [req.user.id];
  let paramCount = 1;

  // Add search filter
  if (search) {
    paramCount++;
    baseQuery += ` AND (oe.company ILIKE $${paramCount} OR oe.name ILIKE $${paramCount} OR oe.job_title ILIKE $${paramCount})`;
    queryParams.push(`%${search}%`);
  }

  // Add status filter
  if (status) {
    paramCount++;
    baseQuery += ` AND oe.status = $${paramCount}`;
    queryParams.push(status);
  }

  // Add company filter
  if (company) {
    paramCount++;
    baseQuery += ` AND oe.company ILIKE $${paramCount}`;
    queryParams.push(`%${company}%`);
  }

  // Add pagination
  baseQuery += ` ORDER BY oe.created_at DESC LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}`;
  queryParams.push(limit, offset);

  const result = await query(baseQuery, queryParams);

  // Get total count for pagination
  let countQuery = `SELECT COUNT(*) FROM outreach_entries WHERE user_id = $1`;
  let countParams = [req.user.id];
  
  const countResult = await query(countQuery, countParams);
  const total = parseInt(countResult.rows[0].count);

  res.json({
    entries: result.rows,
    pagination: {
      page: parseInt(page),
      limit: parseInt(limit),
      total,
      pages: Math.ceil(total / limit)
    }
  });
}));

/**
 * @route   POST /api/outreach
 * @desc    Create a new outreach entry
 * @access  Private
 */
router.post('/', [
  body('name').notEmpty().withMessage('Name is required'),
  body('activity_type').notEmpty().withMessage('Activity type is required'),
  body('company').notEmpty().withMessage('Company is required'),
  body('date').isDate().withMessage('Valid date is required'),
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      error: 'Validation failed',
      details: errors.array()
    });
  }

  const {
    name,
    activity_type,
    company,
    date,
    did_they_respond = false,
    activity_purpose = [],
    communication_medium,
    is_response_required = 'No',
    last_message_sent,
    next_message_to_send,
    next_follow_up_date,
    job_title,
    contact_person,
    contact_email,
    contact_linkedin,
    notes,
    tags = []
  } = req.body;

  const result = await query(`
    INSERT INTO outreach_entries (
      user_id, name, activity_type, company, date, did_they_respond,
      activity_purpose, communication_medium, is_response_required,
      last_message_sent, next_message_to_send, next_follow_up_date,
      job_title, contact_person, contact_email, contact_linkedin,
      notes, tags
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18)
    RETURNING *
  `, [
    req.user.id, name, activity_type, company, date, did_they_respond,
    activity_purpose, communication_medium, is_response_required,
    last_message_sent, next_message_to_send, next_follow_up_date,
    job_title, contact_person, contact_email, contact_linkedin,
    notes, tags
  ]);

  // Create follow-up if next_follow_up_date is provided
  if (next_follow_up_date) {
    await query(`
      INSERT INTO follow_ups (outreach_entry_id, user_id, follow_up_date)
      VALUES ($1, $2, $3)
    `, [result.rows[0].id, req.user.id, next_follow_up_date]);
  }

  // Track analytics
  await query(`
    INSERT INTO user_analytics (user_id, event_type, event_data)
    VALUES ($1, $2, $3)
  `, [req.user.id, 'entry_created', { company, activity_type }]);

  logger.info(`New outreach entry created by user ${req.user.email}: ${company}`);

  res.status(201).json({
    message: 'Outreach entry created successfully',
    entry: result.rows[0]
  });
}));

/**
 * @route   PUT /api/outreach/:id
 * @desc    Update an outreach entry
 * @access  Private
 */
router.put('/:id', asyncHandler(async (req, res) => {
  // Implementation coming next
  res.json({ message: 'Update outreach entry - Implementation coming soon' });
}));

/**
 * @route   DELETE /api/outreach/:id
 * @desc    Delete an outreach entry
 * @access  Private
 */
router.delete('/:id', asyncHandler(async (req, res) => {
  // Implementation coming next
  res.json({ message: 'Delete outreach entry - Implementation coming soon' });
}));

/**
 * @route   GET /api/outreach/dashboard
 * @desc    Get dashboard summary data
 * @access  Private
 */
router.get('/dashboard', asyncHandler(async (req, res) => {
  const summaryResult = await query(`
    SELECT * FROM user_dashboard_summary WHERE user_id = $1
  `, [req.user.id]);

  res.json({
    summary: summaryResult.rows[0] || {
      user_id: req.user.id,
      total_outreach_entries: 0,
      responses_received: 0,
      pending_entries: 0,
      overdue_follow_ups: 0,
      todays_follow_ups: 0
    }
  });
}));

module.exports = router;
