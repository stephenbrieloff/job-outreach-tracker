// Test script for Google OAuth functionality
// Run this in Chrome extension popup console to test OAuth

console.log('🧪 Testing Google OAuth Setup...');

// Test 1: Check if chrome.identity API is available
function testChromeIdentity() {
    console.log('\n1️⃣  Testing Chrome Identity API...');
    
    if (chrome && chrome.identity) {
        console.log('✅ Chrome Identity API is available');
        
        // Test getting token (non-interactive)
        chrome.identity.getAuthToken({ interactive: false }, (token) => {
            if (chrome.runtime.lastError) {
                console.log('ℹ️  No existing token (expected for first time):', chrome.runtime.lastError.message);
            } else {
                console.log('✅ Found existing token:', token ? 'Present' : 'None');
            }
        });
    } else {
        console.log('❌ Chrome Identity API not available - check manifest permissions');
    }
}

// Test 2: Check manifest configuration
function testManifestConfig() {
    console.log('\n2️⃣  Testing Manifest Configuration...');
    
    const manifest = chrome.runtime.getManifest();
    
    if (manifest.permissions && manifest.permissions.includes('identity')) {
        console.log('✅ Identity permission found in manifest');
    } else {
        console.log('❌ Identity permission missing from manifest');
    }
    
    if (manifest.oauth2) {
        console.log('✅ OAuth2 configuration found:');
        console.log('   Client ID:', manifest.oauth2.client_id);
        console.log('   Scopes:', manifest.oauth2.scopes);
        
        if (manifest.oauth2.client_id.includes('YOUR_GOOGLE_CLIENT_ID')) {
            console.log('⚠️  Please update with real Google Client ID');
        }
    } else {
        console.log('❌ OAuth2 configuration missing from manifest');
    }
}

// Test 3: Test backend API availability
async function testBackendAPI() {
    console.log('\n3️⃣  Testing Backend API...');
    
    try {
        const response = await fetch('http://localhost:5000/health');
        if (response.ok) {
            console.log('✅ Backend API is running');
        } else {
            console.log('⚠️  Backend API returned non-200 status:', response.status);
        }
    } catch (error) {
        console.log('❌ Backend API not reachable:', error.message);
        console.log('💡 Make sure to run: cd backend && npm run dev');
    }
}

// Test 4: Test Google OAuth endpoint
async function testGoogleAuthEndpoint() {
    console.log('\n4️⃣  Testing Google OAuth Endpoint...');
    
    try {
        // Test with dummy token (should fail gracefully)
        const response = await fetch('http://localhost:5000/api/auth/google', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ token: 'test-token' })
        });
        
        const result = await response.json();
        
        if (response.status === 401) {
            console.log('✅ Google OAuth endpoint is working (correctly rejected test token)');
        } else {
            console.log('⚠️  Unexpected response from Google OAuth endpoint:', result);
        }
    } catch (error) {
        console.log('❌ Google OAuth endpoint not available:', error.message);
    }
}

// Test 5: Simulate Google Sign-In (requires user interaction)
function testGoogleSignIn() {
    console.log('\n5️⃣  Testing Google Sign-In Flow...');
    console.log('🖱️  This requires clicking the "Sign in with Google" button');
    console.log('💡 Watch the console for sign-in process logs');
}

// Main test function
async function runAllTests() {
    console.log('🚀 Running Google OAuth Tests...\n');
    
    testChromeIdentity();
    testManifestConfig();
    await testBackendAPI();
    await testGoogleAuthEndpoint();
    testGoogleSignIn();
    
    console.log('\n✅ Tests completed!');
    console.log('📝 Review results above and follow setup guide if any tests failed');
}

// Auto-run tests
runAllTests();

// Export functions for manual testing
window.testGoogleOAuth = {
    runAll: runAllTests,
    testChromeIdentity,
    testManifestConfig,
    testBackendAPI,
    testGoogleAuthEndpoint,
    
    // Helper: Get current extension info
    getExtensionInfo: () => {
        const manifest = chrome.runtime.getManifest();
        console.log('Extension ID:', chrome.runtime.id);
        console.log('Extension Name:', manifest.name);
        console.log('Extension Version:', manifest.version);
        console.log('OAuth Client ID:', manifest.oauth2?.client_id);
    },
    
    // Helper: Clear all tokens
    clearTokens: () => {
        chrome.identity.getAuthToken({ interactive: false }, (token) => {
            if (token) {
                chrome.identity.removeCachedAuthToken({ token }, () => {
                    console.log('✅ Cleared Google auth token');
                });
            }
        });
        
        chrome.storage.local.clear(() => {
            console.log('✅ Cleared extension storage');
        });
    }
};

console.log('\n💡 Available manual test functions:');
console.log('- testGoogleOAuth.runAll() - Run all tests');
console.log('- testGoogleOAuth.getExtensionInfo() - Get extension details');  
console.log('- testGoogleOAuth.clearTokens() - Clear all tokens');
