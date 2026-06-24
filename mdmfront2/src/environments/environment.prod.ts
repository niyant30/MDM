// export const environment = {
//   production: true,
//   envName: 'prod', // 🟢 ADD THIS: When deployed, it automatically uses 'prod'
//     baseUrl: 'http://localhost:4200/mdmapp',
//   ssoConfig: {
//     clientId: 'ff4f35ce-1203-4fe1-be1f-db915ae55e87', // QA ID
//     tenantId: '4852d0fc-f87a-462b-ad09-773f986ccc04',
//     redirectUri: 'http://localhost:4200/mdmapp', 
//   }
//   socketUrl: 'https://heintra.lthed.com',
//   socketPath: '/Applications/mdmapi/socket.io',

// };

export const environment = {
  production: true,
  //baseUrl: 'http://localhost:4200/mdmapp',
  baseUrl: 'https://heintra.lthed.com/Applications/mdmapp',
  envName: 'prod',
  ssoConfig: {
    clientId: 'b00020bd-f496-459c-a981-e70b437e1dcc', // PROD ID
    tenantId: '4852d0fc-f87a-462b-ad09-773f986ccc04',
    //redirectUri: 'http://localhost:4200/mdmapp', 
    redirectUri: 'https://heintra.lthed.com/Applications/mdmapp',
  },
  apiBaseUrl: 'https://heintra.lthed.com/Applications/mdmapi/api/mdm',
  authBaseUrl: 'https://heintra.lthed.com/Applications/mdmapi/api/mdm',
  socketUrl: 'https://heintra.lthed.com',
  socketPath: '/Applications/mdmapi/socket.io',
  //msalRedirectUri: 'https://heintra.lthed.com/Applications/mdmapp'
};