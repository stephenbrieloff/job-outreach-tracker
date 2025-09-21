// Content script for extracting contact and job information from web pages
(() => {
    'use strict';

    // Listen for messages from popup
    chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
        if (request.action === 'extractData') {
            const extractedData = extractDataFromPage();
            sendResponse({ data: extractedData });
        }
        return true; // Keep message channel open for async response
    });

    function extractDataFromPage() {
        const url = window.location.href;
        const hostname = window.location.hostname;
        
        let data = {
            url: url,
            isLinkedIn: hostname.includes('linkedin.com'),
            isJobPosting: false,
            isProfile: false
        };

        // LinkedIn specific extraction
        if (data.isLinkedIn) {
            data = { ...data, ...extractLinkedInData() };
        }
        
        // General job board extraction
        else if (isJobBoard(hostname)) {
            data = { ...data, ...extractJobBoardData() };
        }
        
        // Company website extraction
        else {
            data = { ...data, ...extractCompanyWebsiteData() };
        }

        // Clean up data
        return cleanExtractedData(data);
    }

    function extractLinkedInData() {
        const data = {};
        
        // Check if it's a profile page
        if (window.location.pathname.includes('/in/')) {
            data.isProfile = true;
            
            // Extract profile information
            const nameElement = document.querySelector('h1.text-heading-xlarge');
            if (nameElement) {
                data.name = nameElement.textContent.trim();
            }
            
            const headlineElement = document.querySelector('.text-body-medium.break-words');
            if (headlineElement) {
                data.jobTitle = headlineElement.textContent.trim();
            }
            
            // Extract company from experience section
            const companyElement = document.querySelector('[data-field="experience_company_name"]') ||
                                 document.querySelector('.pv-entity__secondary-title') ||
                                 document.querySelector('[data-test="experience-item"] .t-16');
            
            if (companyElement) {
                data.company = companyElement.textContent.trim();
            }
            
            // Set the current URL as LinkedIn profile
            data.linkedin = window.location.href;
        }
        
        // Check if it's a job posting
        else if (window.location.pathname.includes('/jobs/view/')) {
            data.isJobPosting = true;
            
            // Extract job information
            const jobTitleElement = document.querySelector('.top-card-layout__title') ||
                                  document.querySelector('h1.t-24');
            if (jobTitleElement) {
                data.jobTitle = jobTitleElement.textContent.trim();
            }
            
            const companyElement = document.querySelector('.top-card-layout__card .topcard__org-name-link') ||
                                 document.querySelector('.topcard__org-name-link');
            if (companyElement) {
                data.company = companyElement.textContent.trim();
            }
            
            // Try to find hiring manager or recruiter name
            const posterElement = document.querySelector('.job-poster-profile-card__name');
            if (posterElement) {
                data.name = posterElement.textContent.trim();
            }
        }
        
        return data;
    }

    function extractJobBoardData() {
        const data = { isJobPosting: true };
        
        // Common selectors for job boards
        const jobTitleSelectors = [
            'h1[data-testid="jobTitle"]', // Indeed
            '.jobTitle h1', // Indeed alternative
            'h1.jobsearch-SerpJobCard-title', // Indeed
            '.job-title', // Generic
            'h1.job-title',
            '[data-cy="job-title"]', // Glassdoor
            '.job-header-title'
        ];
        
        const companySelectors = [
            '[data-testid="companyName"]', // Indeed
            '.companyName',
            '.company',
            '.employer-name',
            '[data-cy="employer-name"]', // Glassdoor
            '.company-name'
        ];
        
        // Extract job title
        for (const selector of jobTitleSelectors) {
            const element = document.querySelector(selector);
            if (element) {
                data.jobTitle = element.textContent.trim();
                break;
            }
        }
        
        // Extract company name
        for (const selector of companySelectors) {
            const element = document.querySelector(selector);
            if (element) {
                data.company = element.textContent.trim();
                break;
            }
        }
        
        return data;
    }

    function extractCompanyWebsiteData() {
        const data = {};
        
        // Try to extract company name from various sources
        const companyName = extractCompanyName();
        if (companyName) {
            data.company = companyName;
        }
        
        // Look for contact information
        const contactInfo = extractContactInfo();
        data = { ...data, ...contactInfo };
        
        // Check if it's a careers/jobs page
        if (isCareersPage()) {
            data.isJobPosting = true;
            
            // Try to extract job title
            const jobTitle = extractJobTitle();
            if (jobTitle) {
                data.jobTitle = jobTitle;
            }
        }
        
        return data;
    }

    function extractCompanyName() {
        // Try multiple methods to get company name
        
        // From page title
        const title = document.title;
        const titlePatterns = [
            /^([^|]+)\s*\|/,
            /^([^-]+)\s*-/,
            /^([^:]+)\s*:/
        ];
        
        for (const pattern of titlePatterns) {
            const match = title.match(pattern);
            if (match && match[1].trim().length > 2) {
                return match[1].trim();
            }
        }
        
        // From meta tags
        const ogSiteName = document.querySelector('meta[property="og:site_name"]');
        if (ogSiteName) {
            return ogSiteName.getAttribute('content');
        }
        
        // From hostname
        const hostname = window.location.hostname;
        const domain = hostname.replace('www.', '').split('.')[0];
        return domain.charAt(0).toUpperCase() + domain.slice(1);
    }

    function extractContactInfo() {
        const data = {};
        
        // Look for email addresses
        const emailRegex = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g;
        const bodyText = document.body.textContent;
        const emails = bodyText.match(emailRegex);
        
        if (emails && emails.length > 0) {
            // Filter out common generic emails
            const genericEmails = ['info@', 'contact@', 'support@', 'hello@', 'admin@'];
            const personalEmails = emails.filter(email => 
                !genericEmails.some(generic => email.toLowerCase().includes(generic))
            );
            
            if (personalEmails.length > 0) {
                data.email = personalEmails[0];
            } else if (emails.length > 0) {
                data.email = emails[0];
            }
        }
        
        // Look for LinkedIn profiles
        const linkedinLinks = document.querySelectorAll('a[href*="linkedin.com/in/"]');
        if (linkedinLinks.length > 0) {
            data.linkedin = linkedinLinks[0].href;
        }
        
        return data;
    }

    function extractJobTitle() {
        const jobTitleSelectors = [
            'h1',
            '.job-title',
            '.position-title',
            '.title',
            '[class*="title"]'
        ];
        
        for (const selector of jobTitleSelectors) {
            const element = document.querySelector(selector);
            if (element && element.textContent.trim().length > 5) {
                const text = element.textContent.trim();
                // Check if it looks like a job title
                if (isLikelyJobTitle(text)) {
                    return text;
                }
            }
        }
        
        return null;
    }

    function isLikelyJobTitle(text) {
        const jobKeywords = [
            'engineer', 'developer', 'manager', 'director', 'analyst',
            'specialist', 'coordinator', 'assistant', 'associate',
            'senior', 'junior', 'lead', 'principal', 'staff'
        ];
        
        const lowerText = text.toLowerCase();
        return jobKeywords.some(keyword => lowerText.includes(keyword));
    }

    function isCareersPage() {
        const url = window.location.href.toLowerCase();
        const pathname = window.location.pathname.toLowerCase();
        
        const careersIndicators = [
            'careers', 'jobs', 'job', 'employment', 'opportunities',
            'positions', 'openings', 'hiring', 'join-us', 'work-with-us'
        ];
        
        return careersIndicators.some(indicator => 
            url.includes(indicator) || pathname.includes(indicator)
        );
    }

    function isJobBoard(hostname) {
        const jobBoards = [
            'indeed.com',
            'glassdoor.com',
            'monster.com',
            'careerbuilder.com',
            'ziprecruiter.com',
            'simplyhired.com',
            'jobs.com',
            'dice.com',
            'stackoverflow.com',
            'angel.co',
            'wellfound.com',
            'greenhouse.io',
            'lever.co',
            'workday.com'
        ];
        
        return jobBoards.some(board => hostname.includes(board));
    }

    function cleanExtractedData(data) {
        const cleaned = {};
        
        // Clean and validate each field
        if (data.name && data.name.length > 1 && data.name.length < 100) {
            cleaned.name = data.name.replace(/\s+/g, ' ').trim();
        }
        
        if (data.company && data.company.length > 1 && data.company.length < 100) {
            cleaned.company = data.company.replace(/\s+/g, ' ').trim();
        }
        
        if (data.jobTitle && data.jobTitle.length > 2 && data.jobTitle.length < 200) {
            cleaned.jobTitle = data.jobTitle.replace(/\s+/g, ' ').trim();
        }
        
        if (data.email && isValidEmail(data.email)) {
            cleaned.email = data.email.toLowerCase();
        }
        
        if (data.linkedin && isValidURL(data.linkedin)) {
            cleaned.linkedin = data.linkedin;
        }
        
        // Preserve boolean flags
        cleaned.isLinkedIn = data.isLinkedIn;
        cleaned.isJobPosting = data.isJobPosting;
        cleaned.isProfile = data.isProfile;
        cleaned.url = data.url;
        
        return cleaned;
    }

    function isValidEmail(email) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    }

    function isValidURL(url) {
        try {
            new URL(url);
            return true;
        } catch {
            return false;
        }
    }

    // Utility function to create a visual indicator when data is extracted
    function showExtractionIndicator() {
        const indicator = document.createElement('div');
        indicator.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: #4CAF50;
            color: white;
            padding: 10px 20px;
            border-radius: 4px;
            font-family: Arial, sans-serif;
            font-size: 14px;
            z-index: 10000;
            box-shadow: 0 2px 10px rgba(0,0,0,0.2);
            animation: slideIn 0.3s ease;
        `;
        indicator.textContent = '✓ Data extracted for Job Tracker';
        
        document.body.appendChild(indicator);
        
        setTimeout(() => {
            indicator.style.opacity = '0';
            indicator.style.transition = 'opacity 0.3s ease';
            setTimeout(() => {
                if (indicator.parentNode) {
                    indicator.parentNode.removeChild(indicator);
                }
            }, 300);
        }, 3000);
    }

    // Auto-extract data when the extension detects relevant pages
    function autoDetectAndExtract() {
        const hostname = window.location.hostname;
        
        if (hostname.includes('linkedin.com') || isJobBoard(hostname) || isCareersPage()) {
            const data = extractDataFromPage();
            
            // Only show indicator if we extracted meaningful data
            if (data.name || data.company || data.jobTitle) {
                console.log('Job Outreach Tracker: Data available for extraction', data);
            }
        }
    }

    // Run auto-detection when page loads
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', autoDetectAndExtract);
    } else {
        autoDetectAndExtract();
    }

    // Also run when navigating in SPAs
    let currentUrl = window.location.href;
    const observer = new MutationObserver(() => {
        if (window.location.href !== currentUrl) {
            currentUrl = window.location.href;
            setTimeout(autoDetectAndExtract, 1000); // Wait for content to load
        }
    });
    
    observer.observe(document.body, { 
        childList: true, 
        subtree: true 
    });

})();
