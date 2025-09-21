# Job Outreach Tracker - Chrome Extension

A Chrome extension that allows you to quickly add contacts and job outreach entries to your Job Outreach Tracker directly from any webpage, especially LinkedIn profiles and job postings.

## 🎯 Features

### MVP Features (Current)
- **Quick Contact Entry**: Add contacts with a single click from your browser
- **Page Data Extraction**: Automatically extract information from LinkedIn profiles, job boards, and company websites
- **Secure Authentication**: Login using your existing Job Outreach Tracker account
- **Smart Form Pre-filling**: Auto-populate form fields based on the current page content
- **Direct Dashboard Access**: Quick link to your main application dashboard

### Supported Sites
- **LinkedIn**: Profiles and job postings
- **Job Boards**: Indeed, Glassdoor, Monster, Stack Overflow Jobs, and more
- **Company Websites**: Career pages and general company sites
- **Any Website**: Manual entry with smart suggestions

## 🚀 Installation

### For Development

1. **Clone or Download** the chrome-extension folder from your job-outreach-tracker repository

2. **Add Icons** (Required before testing):
   - Open `generate-icons.html` in your browser
   - Download the generated icon files
   - Place them in `src/icons/` directory

3. **Load the Extension in Chrome**:
   - Open Chrome and go to `chrome://extensions/`
   - Enable "Developer mode" (toggle in top right)
   - Click "Load unpacked"
   - Select the `chrome-extension` folder
   - The extension should now appear in your extensions list

4. **Configure API Endpoint**:
   - Make sure your backend server is running on `http://localhost:5000`
   - Or update the `API_BASE_URL` in `src/popup/popup.js` to match your server

### For Production

1. **Update Configuration**:
   - Change `API_BASE_URL` in popup.js to your production API URL
   - Update `host_permissions` in manifest.json to include your domain
   - Replace placeholder icons with professional designs

2. **Package for Chrome Web Store**:
   - Zip the entire chrome-extension folder
   - Upload to Chrome Web Store Developer Dashboard
   - Follow Chrome Web Store publishing guidelines

## 🎮 Usage

### First Time Setup
1. Click the extension icon in your Chrome toolbar
2. Login with your Job Outreach Tracker credentials (or register if new)
3. You're ready to start adding contacts!

### Adding Contacts

#### From LinkedIn Profiles
1. Navigate to any LinkedIn profile
2. Click the extension icon (you'll see a green badge on relevant pages)
3. Click "📋 Extract from Page" to auto-fill form fields
4. Review and complete any missing information
5. Click "Save Contact"

#### From Job Postings
1. Visit job postings on LinkedIn, Indeed, or other job boards
2. Click the extension icon
3. Use "📋 Extract from Page" to grab job and company details
4. Fill in contact information if available
5. Save the entry

#### Manual Entry
1. Click the extension icon from any page
2. Fill out the contact form manually
3. Use the various fields to capture all relevant information:
   - Contact name and company (required)
   - Job title and activity type
   - Communication medium and contact details
   - Notes and tags for organization

### Extension Features

#### Smart Data Extraction
The extension can automatically detect and extract:
- **Names**: From LinkedIn profiles and job postings
- **Companies**: From various sources including page titles and content
- **Job Titles**: From LinkedIn headlines and job descriptions
- **Contact Information**: Email addresses and LinkedIn profile URLs
- **Context**: Whether it's a job posting, profile, or company page

#### Form Validation
- Required fields are clearly marked
- Email and URL validation
- Real-time error feedback
- Auto-completion suggestions

#### Quick Actions
- **Extract from Page**: One-click data extraction
- **View Dashboard**: Direct link to your main application
- **Clear Form**: Reset all fields
- **Auto-date**: Today's date is set by default

## 🛠️ Technical Details

### Architecture
```
chrome-extension/
├── manifest.json          # Extension configuration
├── src/
│   ├── popup/             # Main extension popup
│   │   ├── popup.html     # UI interface
│   │   ├── popup.css      # Styling
│   │   └── popup.js       # Main logic & API integration
│   ├── content/           # Page interaction scripts
│   │   └── content.js     # Data extraction from web pages
│   ├── background/        # Background service worker
│   │   └── background.js  # Extension lifecycle management
│   └── icons/             # Extension icons (16, 32, 48, 128px)
```

### API Integration
- **Authentication**: JWT token-based auth with your existing system
- **Storage**: Chrome extension storage for tokens and preferences
- **Endpoints**: Direct integration with your backend API
- **Error Handling**: Comprehensive error handling with user feedback

### Permissions Required
- `activeTab`: Access current tab content for data extraction
- `storage`: Store authentication tokens and user preferences
- `scripting`: Inject content scripts for page interaction
- `host_permissions`: Access to your API domain

### Browser Support
- **Chrome**: Manifest V3 (Chrome 88+)
- **Edge**: Chromium-based Edge
- **Other Browsers**: Can be adapted for Firefox with minor modifications

## 🔧 Development

### File Structure Explained

#### `manifest.json`
- Extension metadata and permissions
- Defines popup, content scripts, and background worker
- Specifies required permissions and host access

#### `src/popup/popup.js`
- Main extension logic
- Authentication handling
- Form management and validation
- API communication
- UI state management

#### `src/content/content.js`
- Page data extraction algorithms
- Site-specific extraction rules (LinkedIn, job boards, etc.)
- Message handling between popup and content script
- Auto-detection of relevant pages

#### `src/background/background.js`
- Extension lifecycle management
- Context menu integration
- Tab management and badge updates
- Periodic cleanup tasks

### Adding New Site Support

To add support for extracting data from a new website:

1. **Add Site Detection** in `content.js`:
```javascript
function isNewSite(hostname) {
    return hostname.includes('newsite.com');
}
```

2. **Add Extraction Logic**:
```javascript
function extractNewSiteData() {
    // Site-specific extraction logic
    return {
        name: extractedName,
        company: extractedCompany,
        // ... other fields
    };
}
```

3. **Integrate in Main Flow**:
```javascript
if (isNewSite(hostname)) {
    data = { ...data, ...extractNewSiteData() };
}
```

### Customization Options

#### Styling
- Modify `popup.css` to match your brand colors
- Update the gradient and color scheme
- Adjust layout and spacing

#### API Configuration
- Change `API_BASE_URL` for different environments
- Modify endpoint paths if your API structure differs
- Add new API methods as needed

#### Data Fields
- Add new form fields by editing `popup.html`
- Update the form handling logic in `popup.js`
- Ensure backend API supports new fields

## 📊 Analytics & Monitoring

The extension includes basic usage tracking:
- **Page Detection**: Tracks when relevant pages are detected
- **Extraction Success**: Monitors data extraction success rates
- **API Errors**: Logs authentication and API failures
- **User Actions**: Tracks form submissions and cancellations

View logs in Chrome Developer Tools:
1. Right-click extension icon → "Inspect popup"
2. Check Console tab for detailed logs
3. Use Chrome's extension debugging tools

## 🔒 Security & Privacy

### Data Handling
- **No Data Storage**: Extension doesn't store sensitive contact data locally
- **Token Security**: Authentication tokens stored in Chrome's secure storage
- **API Only**: All data immediately sent to your secure API
- **No Tracking**: Extension doesn't track user behavior beyond basic error logging

### Permissions Justification
- **activeTab**: Only accesses the current tab when you click "Extract from Page"
- **storage**: Stores only authentication tokens, no personal data
- **scripting**: Required for data extraction functionality
- **host_permissions**: Only accesses your API domain and localhost for development

## 🐛 Troubleshooting

### Common Issues

#### "Failed to load extension"
- Ensure all required files are present
- Check that icon files exist in src/icons/
- Verify manifest.json syntax is correct

#### "Login Failed"
- Check that your backend server is running
- Verify API_BASE_URL is correct
- Check browser console for detailed error messages

#### "Extract from Page not working"
- Extension might not support the current website
- Check browser console for content script errors
- Some sites may block content script execution

#### "Extension popup won't open"
- Try reloading the extension in chrome://extensions/
- Check for JavaScript errors in the popup console
- Ensure popup.html file exists and is valid

### Debug Mode
1. Open Chrome Developer Tools
2. Right-click extension icon → "Inspect popup"
3. Check Console tab for detailed error messages
4. Use Network tab to monitor API requests

### Getting Help
- Check the browser console for error messages
- Verify your backend API is accessible
- Test authentication through your main web application first
- Review Chrome extension documentation for permission issues

## 📋 TODO / Future Enhancements

### Planned Features
- [ ] **Bulk Import**: Select multiple contacts from search results
- [ ] **AI Assistance**: Generate personalized outreach messages
- [ ] **Calendar Integration**: Schedule follow-ups directly from extension
- [ ] **Mobile Sync**: Sync with mobile app when available
- [ ] **Templates**: Pre-defined templates for different outreach types
- [ ] **Analytics**: Track response rates and success metrics

### Technical Improvements
- [ ] **Offline Support**: Cache data when offline
- [ ] **Better Icons**: Professional icon design
- [ ] **Keyboard Shortcuts**: Quick access shortcuts
- [ ] **Right-click Menu**: Context menu integration
- [ ] **Auto-updates**: Seamless extension updates
- [ ] **Multi-language**: Support for multiple languages

## 📄 License

This Chrome extension is part of the Job Outreach Tracker project and follows the same licensing terms as the main application.

---

**Built with ❤️ for job seekers who want to stay organized and efficient in their outreach efforts.**
