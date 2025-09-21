# Google OAuth Setup Guide

Your Chrome extension now supports Google OAuth authentication! This guide will walk you through setting up Google OAuth for both development and production.

## 🚀 Quick Setup Steps

### 1. Run Database Migration

First, update your database to support Google OAuth users:

```bash
# Connect to your PostgreSQL database and run:
psql -d job_outreach_tracker -f /Users/stephenbrieloff/job-outreach-tracker/database/add-google-oauth.sql
```

### 2. Install Required Dependencies

Add axios to your backend if not already installed:

```bash
cd /Users/stephenbrieloff/job-outreach-tracker/backend
npm install axios
```

### 3. Set up Google Cloud Console

1. **Go to Google Cloud Console**: https://console.cloud.google.com/
2. **Create a new project** or select existing one
3. **Enable Google+ API**:
   - Go to "APIs & Services" > "Library"
   - Search for "Google+ API" and enable it
   - Also enable "Google OAuth2 API"

4. **Create OAuth 2.0 Credentials**:
   - Go to "APIs & Services" > "Credentials"
   - Click "Create Credentials" > "OAuth 2.0 Client IDs"
   - Choose "Web application" type
   - Add authorized origins:
     - `http://localhost:5000` (your backend)
     - `http://localhost:3000` (your frontend)
   - Note down your **Client ID** and **Client Secret**

5. **Create Chrome Extension OAuth Client**:
   - Click "Create Credentials" > "OAuth 2.0 Client IDs" again
   - Choose "Chrome extension" type
   - Add your extension ID (you'll get this after loading the extension)

### 4. Update Extension Manifest

1. **Get Extension ID**:
   - Load your extension in Chrome (chrome://extensions/)
   - Note the Extension ID from the extension card

2. **Update manifest.json**:
   ```json
   {
     "oauth2": {
       "client_id": "YOUR_ACTUAL_GOOGLE_CLIENT_ID.apps.googleusercontent.com",
       "scopes": ["openid", "email", "profile"]
     }
   }
   ```

3. **Remove the placeholder key** from manifest.json (the long "key" field)

### 5. Update Backend Environment

Add to your `backend/.env` file:

```env
# Google OAuth Configuration
GOOGLE_CLIENT_ID=your_google_client_id_here
GOOGLE_CLIENT_SECRET=your_google_client_secret_here
```

## 🧪 Testing the Setup

### Step 1: Start Your Services

```bash
# Terminal 1 - Backend
cd /Users/stephenbrieloff/job-outreach-tracker/backend
npm run dev

# Terminal 2 - Frontend (optional, for dashboard access)
cd /Users/stephenbrieloff/job-outreach-tracker/frontend  
npm run dev
```

### Step 2: Test Database Migration

```sql
-- Run this to verify the migration worked:
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'users' 
AND column_name IN ('google_id', 'profile_picture_url', 'auth_provider');
```

### Step 3: Load Extension

1. Go to `chrome://extensions/`
2. Enable "Developer mode"
3. Click "Load unpacked"
4. Select your `chrome-extension` folder
5. Note the Extension ID that appears

### Step 4: Update Google Cloud Console

1. Go back to Google Cloud Console
2. Edit your Chrome extension OAuth client
3. Add your actual Extension ID

### Step 5: Test Google Sign-In

1. Click your extension icon
2. Click "Sign in with Google"
3. Complete Google OAuth flow
4. Verify you're logged into the extension
5. Try adding a contact to test the full flow

## 🐛 Troubleshooting

### Common Issues

#### "OAuth2 'redirect_uri_mismatch'"
- **Problem**: Redirect URI not configured in Google Cloud Console
- **Solution**: Add `https://YOUR_EXTENSION_ID.chromiumapp.org/` to authorized redirect URIs

#### "Token verification failed"
- **Problem**: Google API quota exceeded or invalid token
- **Solution**: Check Google Cloud Console quotas and ensure APIs are enabled

#### "Extension ID mismatch"
- **Problem**: Extension ID changed after reloading
- **Solution**: Update the OAuth client in Google Cloud Console with new ID

#### "Database error on Google sign-in"
- **Problem**: Migration not applied or missing columns
- **Solution**: Run the migration script again

### Debug Steps

1. **Check Browser Console**:
   ```javascript
   // In extension popup console
   chrome.identity.getAuthToken({interactive: false}, console.log);
   ```

2. **Test Backend Endpoint**:
   ```bash
   # Test Google user info endpoint
   curl -H "Authorization: Bearer YOUR_GOOGLE_TOKEN" \
        https://www.googleapis.com/oauth2/v2/userinfo
   ```

3. **Check Database**:
   ```sql
   SELECT * FROM users WHERE auth_provider = 'google' LIMIT 5;
   ```

4. **Verify Network Requests**:
   - Open Chrome DevTools
   - Go to Network tab
   - Try signing in and check API calls

## 🔒 Security Considerations

### For Development
- Use `localhost` origins only
- Keep credentials in `.env` files (not in code)
- Extension ID will change during development

### For Production
- Use HTTPS domains only
- Set up proper CORS origins
- Generate production OAuth credentials
- Use environment-specific client IDs

## 📈 Advanced Configuration

### Custom Scopes
If you need additional Google data, update scopes in manifest.json:
```json
{
  "oauth2": {
    "scopes": ["openid", "email", "profile", "https://www.googleapis.com/auth/calendar.readonly"]
  }
}
```

### Backend Validation
The backend verifies tokens using Google's API. No additional configuration needed.

### User Profile Pictures
Profile pictures are automatically saved from Google and displayed in the extension.

## 🎯 Next Steps After Setup

1. **Test thoroughly**: Try signing in, signing out, and adding contacts
2. **Verify database**: Check that Google users are created properly  
3. **Test edge cases**: Network failures, token expiration, etc.
4. **Production setup**: Configure production OAuth credentials
5. **User experience**: Test the flow from a user's perspective

## 📋 Verification Checklist

- [ ] Database migration applied successfully
- [ ] Google Cloud Console project created
- [ ] OAuth credentials generated (Web + Chrome Extension)
- [ ] Extension ID added to OAuth client
- [ ] Manifest.json updated with real client ID
- [ ] Backend environment variables set
- [ ] Extension loads without errors
- [ ] Google Sign-In button appears
- [ ] OAuth flow completes successfully
- [ ] User data saved to database
- [ ] Contact creation works after sign-in
- [ ] Sign-out clears tokens properly

## 🆘 Getting Help

If you encounter issues:

1. **Check browser console** for JavaScript errors
2. **Review network requests** in DevTools
3. **Verify Google Cloud Console** configuration
4. **Test database connectivity** and migrations
5. **Ensure all services are running** (backend, frontend)

The Google OAuth integration provides a much smoother user experience compared to traditional email/password authentication, and it's more secure since users don't need to create additional passwords.

---

**Ready to provide your users with seamless Google authentication!** 🚀
