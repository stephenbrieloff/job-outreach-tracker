-- Migration: Add Google OAuth support to users table
-- Run this migration to support Google authentication

-- Add new columns for Google OAuth
ALTER TABLE users 
ADD COLUMN google_id VARCHAR(255) UNIQUE,
ADD COLUMN profile_picture_url TEXT,
ADD COLUMN auth_provider VARCHAR(50) DEFAULT 'email',
ADD COLUMN email_verified_at TIMESTAMP WITH TIME ZONE;

-- Make password_hash nullable for Google users
ALTER TABLE users 
ALTER COLUMN password_hash DROP NOT NULL;

-- Add constraint to ensure either password or google_id is present
ALTER TABLE users 
ADD CONSTRAINT check_auth_method 
CHECK (
  (password_hash IS NOT NULL AND auth_provider = 'email') OR 
  (google_id IS NOT NULL AND auth_provider = 'google')
);

-- Create index for Google ID lookups
CREATE INDEX idx_users_google_id ON users(google_id);
CREATE INDEX idx_users_auth_provider ON users(auth_provider);

-- Update existing users to have auth_provider = 'email'
UPDATE users 
SET auth_provider = 'email' 
WHERE auth_provider IS NULL;

-- Add analytics event for Google sign-ins
-- (This will be used in the auth route)

COMMENT ON COLUMN users.google_id IS 'Google OAuth user ID';
COMMENT ON COLUMN users.profile_picture_url IS 'URL to user profile picture from OAuth provider';
COMMENT ON COLUMN users.auth_provider IS 'Authentication provider: email, google';
COMMENT ON COLUMN users.email_verified_at IS 'When email was verified (automatically set for OAuth)';

-- Optional: Create view for easy user queries
CREATE OR REPLACE VIEW user_profiles AS
SELECT 
    id,
    email,
    first_name,
    last_name,
    profile_picture_url,
    auth_provider,
    email_verified,
    email_verified_at,
    is_active,
    created_at,
    updated_at,
    last_login,
    CASE 
        WHEN auth_provider = 'google' THEN true 
        ELSE email_verified 
    END as is_email_verified
FROM users;

COMMENT ON VIEW user_profiles IS 'Enhanced user view with OAuth support';
