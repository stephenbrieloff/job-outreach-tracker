-- Job Outreach Tracker Database Schema
-- PostgreSQL implementation

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Users table for authentication and user management
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    is_active BOOLEAN DEFAULT true,
    email_verified BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    last_login TIMESTAMP WITH TIME ZONE
);

-- Activity types enum
CREATE TYPE activity_type AS ENUM (
    'Job Application',
    'Phone Screen',
    'Hiring Manager Interview',
    'Loop Interview',
    'Job Offer',
    'Networking Chat',
    'Networking Outreach',
    'Follow-up 1',
    'Follow-up 2',
    'Follow-up 3'
);

-- Activity purpose enum (supporting multi-select via array)
CREATE TYPE activity_purpose AS ENUM (
    'Posted Role',
    'Personal Network',
    'Target Company',
    'Cold Outreach',
    'Future Networking'
);

-- Communication medium enum
CREATE TYPE communication_medium AS ENUM (
    'LinkedIn Message',
    'LinkedIn Connection Request',
    'Email',
    'Video Chat'
);

-- Response required enum
CREATE TYPE response_required AS ENUM (
    'Yes',
    'No'
);

-- Main outreach entries table
CREATE TABLE outreach_entries (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    activity_type activity_type NOT NULL,
    company VARCHAR(255) NOT NULL,
    date DATE NOT NULL,
    did_they_respond BOOLEAN DEFAULT false,
    activity_purpose activity_purpose[] DEFAULT '{}', -- Array for multi-select
    communication_medium communication_medium,
    is_response_required response_required DEFAULT 'No',
    last_message_sent TEXT,
    follow_up_completed BOOLEAN DEFAULT false,
    next_message_to_send TEXT,
    next_follow_up_date DATE,
    
    -- Additional fields for enhanced functionality
    job_title VARCHAR(255),
    contact_person VARCHAR(255),
    contact_email VARCHAR(255),
    contact_linkedin VARCHAR(255),
    notes TEXT,
    status VARCHAR(50) DEFAULT 'pending', -- pending, responded, rejected, accepted, in-process
    tags TEXT[], -- Array of user-defined tags
    
    -- Audit fields
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Follow-up reminders table
CREATE TABLE follow_ups (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    outreach_entry_id UUID NOT NULL REFERENCES outreach_entries(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    follow_up_date DATE NOT NULL,
    follow_up_type VARCHAR(100) DEFAULT 'general',
    message TEXT,
    completed BOOLEAN DEFAULT false,
    completed_at TIMESTAMP WITH TIME ZONE,
    reminder_sent BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- AI generated messages table for history and templates
CREATE TABLE ai_messages (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    outreach_entry_id UUID REFERENCES outreach_entries(id) ON DELETE SET NULL,
    message_type VARCHAR(100) NOT NULL, -- initial_outreach, follow_up, thank_you, etc.
    context_data JSONB, -- Store context used for generation
    generated_message TEXT NOT NULL,
    is_template BOOLEAN DEFAULT false,
    template_name VARCHAR(255),
    usage_count INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- User preferences and settings
CREATE TABLE user_preferences (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    email_notifications BOOLEAN DEFAULT true,
    reminder_frequency VARCHAR(50) DEFAULT 'daily', -- daily, weekly, custom
    default_follow_up_days INTEGER DEFAULT 7,
    timezone VARCHAR(100) DEFAULT 'UTC',
    preferred_communication_medium communication_medium DEFAULT 'Email',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Analytics and tracking table
CREATE TABLE user_analytics (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    event_type VARCHAR(100) NOT NULL, -- entry_created, follow_up_completed, message_generated, etc.
    event_data JSONB,
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX idx_outreach_entries_user_id ON outreach_entries(user_id);
CREATE INDEX idx_outreach_entries_date ON outreach_entries(date);
CREATE INDEX idx_outreach_entries_company ON outreach_entries(company);
CREATE INDEX idx_outreach_entries_status ON outreach_entries(status);
CREATE INDEX idx_outreach_entries_next_follow_up ON outreach_entries(next_follow_up_date);
CREATE INDEX idx_follow_ups_user_id ON follow_ups(user_id);
CREATE INDEX idx_follow_ups_date ON follow_ups(follow_up_date);
CREATE INDEX idx_follow_ups_completed ON follow_ups(completed);
CREATE INDEX idx_ai_messages_user_id ON ai_messages(user_id);
CREATE INDEX idx_user_analytics_user_id ON user_analytics(user_id);
CREATE INDEX idx_user_analytics_event_type ON user_analytics(event_type);

-- Update timestamp triggers
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_outreach_entries_updated_at BEFORE UPDATE ON outreach_entries
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_follow_ups_updated_at BEFORE UPDATE ON follow_ups
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_user_preferences_updated_at BEFORE UPDATE ON user_preferences
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Views for common queries
CREATE VIEW outreach_with_follow_ups AS
SELECT 
    oe.*,
    fu.follow_up_date,
    fu.completed as follow_up_completed_status,
    fu.reminder_sent
FROM outreach_entries oe
LEFT JOIN follow_ups fu ON oe.id = fu.outreach_entry_id
ORDER BY oe.created_at DESC;

CREATE VIEW user_dashboard_summary AS
SELECT 
    u.id as user_id,
    COUNT(oe.id) as total_outreach_entries,
    COUNT(CASE WHEN oe.did_they_respond = true THEN 1 END) as responses_received,
    COUNT(CASE WHEN oe.status = 'pending' THEN 1 END) as pending_entries,
    COUNT(CASE WHEN fu.completed = false AND fu.follow_up_date <= CURRENT_DATE THEN 1 END) as overdue_follow_ups,
    COUNT(CASE WHEN fu.follow_up_date = CURRENT_DATE AND fu.completed = false THEN 1 END) as todays_follow_ups
FROM users u
LEFT JOIN outreach_entries oe ON u.id = oe.user_id
LEFT JOIN follow_ups fu ON oe.id = fu.outreach_entry_id
GROUP BY u.id;

-- Sample data for development (optional)
-- This will be useful for testing and development
/*
INSERT INTO users (email, password_hash, first_name, last_name, email_verified) VALUES 
('demo@example.com', '$2b$10$demohashedpassword', 'Demo', 'User', true);

INSERT INTO outreach_entries (
    user_id, name, activity_type, company, date, 
    activity_purpose, communication_medium, is_response_required,
    job_title, status
) VALUES (
    (SELECT id FROM users WHERE email = 'demo@example.com'),
    'Senior Software Engineer Application',
    'Job Application',
    'Tech Corp Inc',
    CURRENT_DATE - INTERVAL '3 days',
    ARRAY['Posted Role'],
    'Email',
    'Yes',
    'Senior Software Engineer',
    'pending'
);
*/
