# Chrome Extension Testing Guide

## Quick Start Testing

### Prerequisites
1. Make sure your backend server is running on `http://localhost:5000`
2. Ensure your frontend is accessible at `http://localhost:3000`
3. Have a test user account ready

### Step 1: Generate Icons
1. Open `generate-icons.html` in Chrome browser
2. Download all 4 icon files (icon16.png, icon32.png, icon48.png, icon128.png)
3. Save them in the `src/icons/` folder

### Step 2: Load Extension
1. Open Chrome and navigate to `chrome://extensions/`
2. Enable "Developer mode" toggle (top right)
3. Click "Load unpacked" button
4. Select the entire `chrome-extension` folder
5. The extension should appear with your icons

### Step 3: Test Authentication
1. Click the extension icon in your Chrome toolbar
2. You should see the login/register interface
3. Try logging in with your existing credentials
4. Or register a new account through the extension
5. Verify you see the main contact form after successful login

### Step 4: Test Manual Entry
1. Fill out a contact manually:
   - Contact Name: "John Doe" 
   - Company: "Test Company"
   - Activity Type: "Networking Outreach"
   - Date: (should default to today)
2. Add some optional fields like job title and notes
3. Click "Save Contact"
4. Check for success message and verify in your main app

### Step 5: Test Page Extraction

#### LinkedIn Profile Test
1. Go to any LinkedIn profile page
2. Notice the extension icon should show a green badge
3. Click the extension icon
4. Click "📋 Extract from Page" button
5. Verify form fields populate with profile data
6. Save the contact

#### Job Board Test
1. Go to Indeed.com or Glassdoor and find a job posting
2. Click the extension icon
3. Use "Extract from Page" to grab job information
4. Verify company and job title fields populate
5. Complete and save the entry

#### Generic Website Test
1. Go to any company website (e.g., google.com)
2. Click extension icon
3. Try extraction - should at least get company name
4. Fill remaining fields manually
5. Save the contact

## Testing Checklist

### ✅ Authentication Tests
- [ ] Login with existing account works
- [ ] Registration creates new account
- [ ] Invalid credentials show error
- [ ] Logout clears session
- [ ] Token persistence across browser sessions

### ✅ Form Functionality
- [ ] All required fields validated
- [ ] Optional fields work correctly
- [ ] Date picker defaults to today
- [ ] Email validation works
- [ ] URL validation for LinkedIn field
- [ ] Tags input accepts comma-separated values
- [ ] Activity purpose checkboxes work
- [ ] Clear form button resets all fields

### ✅ Data Extraction
- [ ] LinkedIn profiles extract name, title, company
- [ ] LinkedIn job posts extract job title, company
- [ ] Indeed job posts extract basic info
- [ ] Glassdoor extraction works
- [ ] Generic websites extract company name
- [ ] Email addresses detected when present
- [ ] LinkedIn URLs extracted correctly

### ✅ API Integration
- [ ] Contacts save to backend successfully
- [ ] Error messages display for API failures
- [ ] Loading states show during API calls
- [ ] Network errors handled gracefully
- [ ] Success messages appear after save
- [ ] Dashboard link opens main application

### ✅ UI/UX
- [ ] Extension popup opens correctly
- [ ] Interface is responsive and readable
- [ ] Icons display properly
- [ ] Form scrolls within popup constraints
- [ ] Messages display clearly
- [ ] Loading spinner shows during operations

## Common Issues & Solutions

### Extension Won't Load
**Problem**: "Failed to load extension" error
**Solution**: 
- Check all files are present
- Ensure icons exist in src/icons/
- Verify manifest.json syntax
- Check browser console for detailed errors

### Authentication Fails
**Problem**: Can't login through extension
**Solutions**:
- Verify backend server is running
- Check API_BASE_URL in popup.js
- Test login through main web app first
- Check browser network tab for API errors
- Verify CORS settings allow extension origin

### Data Extraction Not Working
**Problem**: "Extract from Page" returns empty
**Solutions**:
- Check browser console for content script errors
- Verify the website allows content script injection
- Try on different supported sites (LinkedIn, Indeed)
- Some sites may have changed their HTML structure

### Form Validation Issues
**Problem**: Form submits with invalid data
**Solutions**:
- Check JavaScript console for validation errors
- Verify all required fields are marked
- Test email and URL validation specifically
- Ensure date field accepts proper format

### Storage/Session Problems
**Problem**: Extension forgets login
**Solutions**:
- Check Chrome extension storage permissions
- Verify token storage logic in popup.js
- Clear extension storage: chrome://settings/content/cookies
- Check for storage quota issues

## Debug Tools

### Chrome Extension DevTools
1. Right-click extension icon → "Inspect popup"
2. Check Console tab for JavaScript errors
3. Use Network tab to monitor API requests
4. Check Application tab for storage data

### Content Script Debugging
1. Open any webpage
2. Press F12 to open DevTools
3. Check Console for content script messages
4. Look for "Job Outreach Tracker" log entries

### Background Script Debugging
1. Go to chrome://extensions/
2. Click "Details" under your extension
3. Click "Inspect views: background page"
4. Check console for background script activity

## Performance Testing

### Load Testing
- Try extension on pages with heavy JavaScript
- Test on single-page applications (SPAs)
- Verify performance on slow connections
- Check memory usage over time

### Extraction Accuracy
- Test on 10+ LinkedIn profiles
- Try various job board formats
- Test on company career pages
- Verify extraction on international sites

## Browser Compatibility

### Chrome Versions
- Test on Chrome 88+ (Manifest V3 requirement)
- Verify on latest Chrome stable
- Check Chrome Beta if available

### Similar Browsers
- Test on Microsoft Edge (Chromium-based)
- Note any differences in behavior

## Production Readiness Checklist

Before deploying to production:

- [ ] Update API_BASE_URL to production domain
- [ ] Add production domain to manifest host_permissions
- [ ] Replace placeholder icons with professional designs
- [ ] Test with production API environment
- [ ] Verify SSL certificate compatibility
- [ ] Test authentication with production user accounts
- [ ] Confirm data persistence in production database
- [ ] Review and test all error scenarios
- [ ] Performance test with production data
- [ ] Security review of API communications

## Reporting Issues

When reporting bugs, please include:
1. Chrome version
2. Extension version
3. Steps to reproduce
4. Expected vs actual behavior
5. Browser console errors
6. Network tab details for API calls
7. Screenshots if UI-related

## Test Data Cleanup

After testing, you may want to:
1. Delete test contacts from your database
2. Clear extension storage: chrome://settings/content/cookies
3. Remove test user accounts
4. Clear browser cache and cookies

---

Happy testing! The extension should provide a smooth experience for quickly adding contacts from any webpage to your Job Outreach Tracker system.
