import { Configuration } from '@azure/msal-browser';
import { environment } from '../../environments/environment.qa';

export const msalConfig: Configuration = {
  auth: {
    clientId: environment.ssoConfig.clientId,
    authority: `https://login.microsoftonline.com/${environment.ssoConfig.tenantId}`,
    redirectUri: environment.ssoConfig.redirectUri,
  },
  cache: {
    cacheLocation: 'localStorage',
    // storeAuthStateInCookie: false
  }
};

export const loginRequest = {
  scopes: ['User.Read']
};