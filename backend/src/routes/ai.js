const express = require('express');
const { body, validationResult } = require('express-validator');
const OpenAI = require('openai');

const { query } = require('../config/database');
const { asyncHandler, AppError } = require('../middleware/errorHandler');
const logger = require('../utils/logger');

const router = express.Router();

// Initialize OpenAI client
let openai = null;
if (process.env.OPENAI_API_KEY) {
  openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
  });
}

/**
 * Generate message prompts based on message type and context
 */
const generatePrompt = (messageType, context) => {
  const basePrompts = {
    initial_outreach: {
      system: "You are a professional job search assistant helping to write personalized outreach messages. Write professional, engaging, and concise messages that are likely to get a response.",
      user: `Write a professional ${context.communication_medium || 'email'} message for a job application. Context:
- Company: ${context.company || 'the company'}
- Position: ${context.job_title || 'a position'}
- Contact person: ${context.contact_person || 'hiring manager'}
- My background: ${context.user_background || 'relevant experience'}
- Communication medium: ${context.communication_medium || 'email'}

The message should:
- Be professional and personable
- Express genuine interest in the company and role
- Briefly highlight relevant qualifications
- Include a clear call to action
- Be appropriate for ${context.communication_medium || 'email'}
- Be concise (2-3 paragraphs max)

Do not include placeholder text like [Your Name] or [Date]. Write a complete message ready to send.`
    },
    follow_up: {
      system: "You are a professional job search assistant helping to write follow-up messages. Write polite, professional follow-up messages that show continued interest without being pushy.",
      user: `Write a professional follow-up message for a job application. Context:
- Company: ${context.company || 'the company'}
- Position: ${context.job_title || 'a position'}
- Contact person: ${context.contact_person || 'hiring manager'}
- Previous contact: ${context.previous_contact || 'initial application'}
- Communication medium: ${context.communication_medium || 'email'}
- Time since last contact: ${context.days_since_contact || '1-2 weeks'}

The message should:
- Reference the previous application/contact
- Reiterate interest in the position
- Add any relevant updates or information
- Be polite and professional
- Include a clear but gentle call to action
- Be concise and respectful of their time

Do not include placeholder text. Write a complete message ready to send.`
    },
    thank_you: {
      system: "You are a professional job search assistant helping to write thank you messages after interviews or networking conversations.",
      user: `Write a professional thank you message. Context:
- Company: ${context.company || 'the company'}
- Contact person: ${context.contact_person || 'the person'}
- Occasion: ${context.occasion || 'interview or meeting'}
- Key topics discussed: ${context.topics_discussed || 'the conversation'}
- Communication medium: ${context.communication_medium || 'email'}

The message should:
- Express genuine gratitude for their time
- Reference specific topics discussed
- Reiterate interest and enthusiasm
- Include any promised follow-up items
- Be warm but professional
- Be concise

Do not include placeholder text. Write a complete message ready to send.`
    },
    networking: {
      system: "You are a professional job search assistant helping to write networking messages. Write friendly, professional messages for building professional relationships.",
      user: `Write a professional networking message. Context:
- Contact person: ${context.contact_person || 'professional contact'}
- Company: ${context.company || 'their company'}
- Connection reason: ${context.connection_reason || 'mutual interest'}
- My background: ${context.user_background || 'professional background'}
- Goal: ${context.networking_goal || 'build professional relationship'}
- Communication medium: ${context.communication_medium || 'LinkedIn'}

The message should:
- Be friendly and approachable
- Explain how you found them and why you're reaching out
- Show genuine interest in their work/company
- Suggest a specific next step (coffee, call, etc.)
- Be concise and respectful
- Be appropriate for ${context.communication_medium || 'LinkedIn'}

Do not include placeholder text. Write a complete message ready to send.`
    }
  };

  return basePrompts[messageType] || basePrompts.initial_outreach;
};

/**
 * @route   POST /api/ai/generate-message
 * @desc    Generate AI message for outreach
 * @access  Private
 */
router.post('/generate-message', [
  body('message_type').notEmpty().withMessage('Message type is required'),
  body('context').isObject().withMessage('Context must be an object'),
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      error: 'Validation failed',
      details: errors.array()
    });
  }

  const { message_type, context } = req.body;

  // Check if OpenAI is configured
  if (!openai) {
    return res.status(503).json({
      error: 'AI service not configured',
      message: 'OpenAI API key not found. Please configure OPENAI_API_KEY in environment variables.',
      generated_message: `Sample ${message_type} message for ${context.company || 'the company'}:\n\nThis is a placeholder message. To enable AI generation, please configure the OpenAI API key.`,
      message_type,
      context
    });
  }

  try {
    // Generate the prompt based on message type and context
    const prompt = generatePrompt(message_type, context);

    // Call OpenAI API
    const completion = await openai.chat.completions.create({
      model: process.env.OPENAI_MODEL || 'gpt-3.5-turbo',
      messages: [
        { role: 'system', content: prompt.system },
        { role: 'user', content: prompt.user }
      ],
      max_tokens: parseInt(process.env.OPENAI_MAX_TOKENS) || 500,
      temperature: 0.7,
    });

    const generatedMessage = completion.choices[0]?.message?.content?.trim();

    if (!generatedMessage) {
      throw new AppError('Failed to generate message', 500, 'AI_GENERATION_FAILED');
    }

    // Store the generated message in database for history
    await query(
      `INSERT INTO ai_messages (user_id, message_type, context_data, generated_message)
       VALUES ($1, $2, $3, $4)`,
      [req.user.id, message_type, JSON.stringify(context), generatedMessage]
    );

    // Track analytics
    await query(
      `INSERT INTO user_analytics (user_id, event_type, event_data)
       VALUES ($1, $2, $3)`,
      [req.user.id, 'ai_message_generated', { message_type, context }]
    );

    logger.info(`AI message generated for user ${req.user.email}: ${message_type}`);

    res.json({
      generated_message: generatedMessage,
      message_type,
      context
    });
  } catch (error) {
    logger.error('OpenAI API error:', error);
    
    // Handle OpenAI-specific errors
    if (error.status === 401) {
      throw new AppError('Invalid OpenAI API key', 503, 'INVALID_AI_KEY');
    } else if (error.status === 429) {
      throw new AppError('AI service rate limit exceeded. Please try again later.', 429, 'AI_RATE_LIMIT');
    } else if (error.status >= 500) {
      throw new AppError('AI service temporarily unavailable', 503, 'AI_SERVICE_ERROR');
    }
    
    // Fallback to placeholder message
    const fallbackMessage = `Sample ${message_type} message for ${context.company || 'the company'}:\n\nI hope this message finds you well. I am writing to express my interest in opportunities at your organization.\n\n[This is a fallback message - AI service is currently unavailable]`;
    
    res.status(503).json({
      error: 'AI generation failed',
      message: 'Using fallback message due to AI service error',
      generated_message: fallbackMessage,
      message_type,
      context
    });
  }
}));

/**
 * @route   GET /api/ai/message-history
 * @desc    Get user's AI message generation history
 * @access  Private
 */
router.get('/message-history', asyncHandler(async (req, res) => {
  const { page = 1, limit = 10 } = req.query;
  const offset = (page - 1) * limit;

  const result = await query(
    `SELECT id, message_type, context_data, generated_message, created_at
     FROM ai_messages 
     WHERE user_id = $1 
     ORDER BY created_at DESC 
     LIMIT $2 OFFSET $3`,
    [req.user.id, limit, offset]
  );

  const countResult = await query(
    'SELECT COUNT(*) FROM ai_messages WHERE user_id = $1',
    [req.user.id]
  );

  res.json({
    messages: result.rows,
    pagination: {
      page: parseInt(page),
      limit: parseInt(limit),
      total: parseInt(countResult.rows[0].count),
      pages: Math.ceil(countResult.rows[0].count / limit)
    }
  });
}));

module.exports = router;
