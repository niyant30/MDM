const { HttpsProxyAgent } = require('https-proxy-agent');

// 🔴 IMPORTANT: Replace this with your actual Company Proxy URL.
// If you don't know it, run "netsh winhttp show proxy" in CMD.
// It usually looks like: 'http://username:password@proxy.yourcompany.com:8080'
const PROXY_CONFIG_URL = 'http://10.80.2.34:8080'; 

const agent = new HttpsProxyAgent(PROXY_CONFIG_URL);

module.exports = {
  "/api": {
    // 🟢 CORRECTION: Target is domain ONLY. No folders.
    target: "https://apim-inc-nprod-sit-integr-001.azure-api.net",
    
    secure: false, 
    changeOrigin: true,
    logLevel: "debug",
    agent: agent,
    
    // This fixes the double path issue if it persists
    pathRewrite: {
      "^/api": "/api"
    }
  }
};