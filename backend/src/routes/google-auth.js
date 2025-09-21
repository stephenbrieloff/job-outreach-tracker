const express = require('express');
const { body, validationResult } = require('express-validator');
const axios = require('axios');

const { query } = require('../config/database');
const { generateToken, generateRefreshToken } = require('../middleware/auth');
const { asyncHandler, AppError } = require('../middleware/errorHandler');
const logger = require('../utils/logger');

const router = express.Router();

/**
 * @route   POST /api/auth/google
 * @desc    Authenticate user with Google OAuth token
 * @access  Public
 */
router.post('/google', [
  body('token')
    .notEmpty()
    .withMessage('Google OAuth token is required'),
], asyncHandler(async (req, res) => {
  // Check for validation errors
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      error: 'Validation failed',
      details: errors.array()
    });
  }

  const { token } = req.body;

  try {
    // Verify Google token and get user info
    const googleResponse = await axios.get(
      `https://www.googleapis.com/oauth2/v2/userinfo?access_token=${token}`
    );

    const googleUser = googleResponse.data;

    if (!googleUser.id || !googleUser.email) {
      throw new AppError('Invalid Google token', 401, 'INVALID_GOOGLE_TOKEN');
    }

    // Check if user already exists by Google ID
    let userResult = await query(
      'SELECT id, email, first_name, last_name, is_active, google_id, profile_picture_url FROM users WHERE google_id = $1',
      [googleUser.id]
    );

    let user = userResult.rows[0];
    let isNewUser = false;

    if (!user) {
      // Check if user exists by email
      userResult = await query(
        'SELECT id, email, first_name, last_name, is_active, auth_provider FROM users WHERE email = $1',
        [googleUser.email]
      );

      user = userResult.rows[0];

      if (user && user.auth_provider === 'email') {
        // Link existing email account to Google
        await query(
          `UPDATE users 
           SET google_id = $1, 
               profile_picture_url = $2, 
               auth_provider = 'google',
               email_verified = true,
               email_verified_at = NOW(),
               updated_at = NOW()
           WHERE id = $3`,
          [googleUser.id, googleUser.picture, user.id]
        );

        logger.info(`Linked existing account to Google: ${user.email}`);
        
        // Track analytics
        await query(
          `INSERT INTO user_analytics (user_id, event_type, event_data) 
           VALUES ($1, $2, $3)`,
          [user.id, 'account_linked_google', { 
            email: user.email, 
            google_id: googleUser.id 
          }]
        );
      } else if (!user) {
        // Create new user
        userResult = await query(
          `INSERT INTO users (
            email, 
            first_name, 
            last_name, 
            google_id, 
            profile_picture_url, 
            auth_provider,
            email_verified,
            email_verified_at
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, NOW()) 
          RETURNING id, email, first_name, last_name, created_at`,
          [
            googleUser.email,
            googleUser.given_name || '',
            googleUser.family_name || '',
            googleUser.id,
            googleUser.picture,
            'google',
            true
          ]
        );

        user = userResult.rows[0];
        isNewUser = true;

        // Create default user preferences
        await query(
          `INSERT INTO user_preferences (user_id) VALUES ($1)`,
          [user.id]
        );

        logger.info(`New Google user created: ${user.email}`);
        
        // Track analytics
        await query(
          `INSERT INTO user_analytics (user_id, event_type, event_data) 
           VALUES ($1, $2, $3)`,
          [user.id, 'user_registered', { 
            email: user.email, 
            registration_method: 'google',
            google_id: googleUser.id
          }]
        );
      }
    }

    // Refresh user data after potential updates
    if (!isNewUser || user.auth_provider === 'email') {
      userResult = await query(
        'SELECT id, email, first_name, last_name, is_active, profile_picture_url FROM users WHERE id = $1',
        [user.id]
      );
      user = userResult.rows[0];
    }

    // Check if user is active
    if (!user.is_active) {
      throw new AppError('Account is deactivated. Please contact support.', 401, 'ACCOUNT_DEACTIVATED');
    }

    // Update last login
    await query(
      'UPDATE users SET last_login = NOW() WHERE id = $1',
      [user.id]
    );

    // Generate tokens
    const jwtToken = generateToken(user);
    const refreshToken = generateRefreshToken(user);

    // Log successful login
    logger.info(`Google user logged in: ${user.email}`);

    // Track analytics
    await query(
      `INSERT INTO user_analytics (user_id, event_type, event_data) 
       VALUES ($1, $2, $3)`,
      [user.id, 'user_login', { 
        email: user.email, 
        login_method: 'google',
        google_id: googleUser.id
      }]
    );

    res.json({
      message: isNewUser ? 'Account created and logged in successfully' : 'Login successful',
      user: {
        id: user.id,
        email: user.email,
        firstName: user.first_name,
        lastName: user.last_name,
        profilePicture: user.profile_picture_url,
        createdAt: user.created_at
      },
      token: jwtToken,
      refreshToken,
      isNewUser
    });

  } catch (error) {
    // Handle Google API errors
    if (error.response?.status === 401 || error.response?.status === 400) {
      throw new AppError('Invalid or expired Google token', 401, 'INVALID_GOOGLE_TOKEN');
    }
    
    // Re-throw AppErrors
    if (error.statusCode) {
      throw error;
    }

    // Log unexpected errors
    logger.error('Google OAuth error:', error);
    throw new AppError('Google authentication failed', 500, 'GOOGLE_AUTH_ERROR');
  }
}));

/**
 * @route   POST /api/auth/google/verify
 * @desc    Verify Google OAuth token (for debugging)
 * @access  Public
 */
router.post('/google/verify', [
  body('token')
    .notEmpty()
    .withMessage('Google OAuth token is required'),
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      error: 'Validation failed',
      details: errors.array()
    });
  }

  const { token } = req.body;

  try {
    const googleResponse = await axios.get(
      `https://www.googleapis.com/oauth2/v2/userinfo?access_token=${token}`
    );

    res.json({
      valid: true,
      user: googleResponse.data
    });
  } catch (error) {
    res.status(401).json({
      valid: false,
      error: 'Invalid Google token'
    });
  }
}));

module.exports = router;
