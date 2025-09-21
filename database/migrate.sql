-- Database Migration Script for Job Outreach Tracker
-- Run this script to set up the initial database schema

\echo 'Starting database migration for Job Outreach Tracker...'

-- Create the database (uncomment if creating from scratch)
-- CREATE DATABASE job_outreach_tracker;

-- Connect to the database
\c job_outreach_tracker;

-- Run the main schema
\i schema.sql;

-- Insert default user preferences template
INSERT INTO user_preferences (user_id, email_notifications, reminder_frequency, default_follow_up_days, timezone) 
SELECT id, true, 'daily', 7, 'UTC' FROM users WHERE NOT EXISTS (
    SELECT 1 FROM user_preferences WHERE user_id = users.id
);

\echo 'Database migration completed successfully!'
\echo 'Tables created:'
\echo '  - users'
\echo '  - outreach_entries'
\echo '  - follow_ups'
\echo '  - ai_messages'
\echo '  - user_preferences'
\echo '  - user_analytics'
\echo 'Views created:'
\echo '  - outreach_with_follow_ups'
\echo '  - user_dashboard_summary'
