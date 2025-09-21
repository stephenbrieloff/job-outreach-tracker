// Background script for Job Outreach Tracker Chrome Extension

// Installation and update handlers
chrome.runtime.onInstalled.addListener((details) => {
    console.log('Job Outreach Tracker installed:', details);
    
    if (details.reason === 'install') {
        // First time installation
        chrome.tabs.create({
            url: 'https://github.com/yourusername/job-outreach-tracker#chrome-extension'
        });
    } else if (details.reason === 'update') {
        // Extension updated
        console.log('Extension updated to version:', chrome.runtime.getManifest().version);
    }
});

// Handle extension icon clicks (backup for when popup fails)
chrome.action.onClicked.addListener((tab) => {
    console.log('Extension icon clicked, tab:', tab);
    
    // This should normally open the popup, but can be used as fallback
    chrome.scripting.executeScript({
        target: { tabId: tab.id },
        function: () => {
            console.log('Job Outreach Tracker: Extension activated on this page');
        }
    });
});

// Context menu setup (optional feature for future)
chrome.runtime.onInstalled.addListener(() => {
    chrome.contextMenus.create({
        id: 'addToJobTracker',
        title: 'Add to Job Outreach Tracker',
        contexts: ['selection', 'link'],
        documentUrlPatterns: ['*://*/*']
    });
});

// Handle context menu clicks
chrome.contextMenus.onClicked.addListener((info, tab) => {
    if (info.menuItemId === 'addToJobTracker') {
        // Get selected text or link
        const selectedText = info.selectionText || info.linkUrl || '';
        
        // Send message to content script to extract additional context
        chrome.tabs.sendMessage(tab.id, {
            action: 'extractWithContext',
            selectedText: selectedText
        }, (response) => {
            if (chrome.runtime.lastError) {
                console.log('Could not send message to content script');
                return;
            }
            
            // Store the extracted data for popup to use
            chrome.storage.local.set({
                'pendingExtraction': {
                    data: response?.data || {},
                    selectedText: selectedText,
                    timestamp: Date.now()
                }
            });
            
            // Open the popup (by clicking the action)
            chrome.action.openPopup();
        });
    }
});

// Message handling for communication between scripts
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    console.log('Background received message:', request);
    
    if (request.action === 'openTab') {
        chrome.tabs.create({ url: request.url });
        sendResponse({ success: true });
    } else if (request.action === 'getActiveTab') {
        chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
            sendResponse({ tab: tabs[0] });
        });
        return true; // Keep message channel open
    } else if (request.action === 'checkPermissions') {
        // Check if we have necessary permissions
        chrome.permissions.contains({
            permissions: ['activeTab', 'storage'],
            origins: ['*://*/*']
        }, (result) => {
            sendResponse({ hasPermissions: result });
        });
        return true;
    }
    
    return false;
});

// Storage management
chrome.storage.onChanged.addListener((changes, namespace) => {
    console.log('Storage changed:', changes, 'in namespace:', namespace);
    
    // Clean up old pending extractions (older than 1 hour)
    if (changes.pendingExtraction) {
        const oneHourAgo = Date.now() - (60 * 60 * 1000);
        
        chrome.storage.local.get(['pendingExtraction'], (result) => {
            if (result.pendingExtraction && result.pendingExtraction.timestamp < oneHourAgo) {
                chrome.storage.local.remove(['pendingExtraction']);
                console.log('Cleaned up old pending extraction');
            }
        });
    }
});

// Badge management
function updateBadge(text = '', color = '#667eea') {
    chrome.action.setBadgeText({ text: text });
    chrome.action.setBadgeBackgroundColor({ color: color });
}

// Tab update listener to detect relevant pages
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
    if (changeInfo.status === 'complete' && tab.url) {
        const url = new URL(tab.url);
        
        // Check if it's a relevant site (LinkedIn, job boards, etc.)
        const relevantSites = [
            'linkedin.com',
            'indeed.com',
            'glassdoor.com',
            'monster.com',
            'stackoverflow.com'
        ];
        
        const isRelevant = relevantSites.some(site => url.hostname.includes(site));
        
        if (isRelevant) {
            // Update badge to indicate extension is active on this page
            updateBadge('!', '#4CAF50');
            
            // Set title to indicate functionality
            chrome.action.setTitle({
                tabId: tabId,
                title: 'Job Outreach Tracker - Click to add contact from this page'
            });
        } else {
            // Clear badge for non-relevant pages
            updateBadge('');
            
            // Reset title
            chrome.action.setTitle({
                tabId: tabId,
                title: 'Job Outreach Tracker'
            });
        }
    }
});

// Alarm for periodic cleanup (run every hour)
chrome.alarms.onAlarm.addListener((alarm) => {
    if (alarm.name === 'cleanup') {
        // Clean up old storage data
        chrome.storage.local.get(null, (items) => {
            const keysToRemove = [];
            const oneHourAgo = Date.now() - (60 * 60 * 1000);
            
            Object.keys(items).forEach(key => {
                if (key.startsWith('temp_') || key.startsWith('pending_')) {
                    const item = items[key];
                    if (item && item.timestamp && item.timestamp < oneHourAgo) {
                        keysToRemove.push(key);
                    }
                }
            });
            
            if (keysToRemove.length > 0) {
                chrome.storage.local.remove(keysToRemove);
                console.log('Cleaned up old storage items:', keysToRemove);
            }
        });
    }
});

// Create cleanup alarm
chrome.alarms.create('cleanup', { periodInMinutes: 60 });

// Error handling
chrome.runtime.onSuspend.addListener(() => {
    console.log('Extension suspended');
});

// Keep service worker alive if needed (for MV3)
const keepAlive = () => setInterval(chrome.runtime.getPlatformInfo, 20e3);
chrome.runtime.onStartup.addListener(keepAlive);
keepAlive();
