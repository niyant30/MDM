export const environment = {
   envName: 'local',  
  baseUrl: 'http://localhost:4200/login',
  production: false,

  // Base URLs for Admin and User APIs
  adminApiBaseUrl: 'http://localhost:3000/MDMAPI/api/mdm',
  userApiBaseUrl: 'http://localhost:3000/MDMAPI/api/mdm',
  
  // Authentication API URL
  authApiUrl: 'http://localhost:3000/MDMAPI/api/auth',
  apiBaseUrl: 'http://localhost:3000/MDMAPI/api/mdm',
  authBaseUrl: 'http://localhost:3000/api',
  ssoConfig: {
    clientId: 'ff4f35ce-1203-4fe1-be1f-db915ae55e87', // QA ID
    tenantId: '4852d0fc-f87a-462b-ad09-773f986ccc04',
    redirectUri: 'http://localhost:4200/mdmapp', 
  },
  // Various service URLs
  documentViewerUrl: '',
  powerBiReportUrl: '',
  socketUrl: 'http://localhost:3000',
  socketPath: '/socket.io',
  // Session related configs
  sessionTimeoutMinutes: 120,
 // msalRedirectUri: 'http://localhost:4200/mdmapp'
  // Add other environment-specific configurations below as needed
  
};
