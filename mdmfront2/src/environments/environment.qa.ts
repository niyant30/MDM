// export const environment = {
//   production: true,
//   baseUrl: 'http://localhost:4200/mdmapp',
//   envName: 'prod',
//   ssoConfig: {
//     clientId: 'ff4f35ce-1203-4fe1-be1f-db915ae55e87', // QA ID
//     tenantId: '4852d0fc-f87a-462b-ad09-773f986ccc04',
//     redirectUri: 'http://localhost:4200/mdmapp', 
//   }
// };


// export const environment = {
//   production: true,
//   //baseUrl: 'http://localhost:4200/mdmapp',
//   baseUrl: 'https://heintra.lthed.com/Applications/mdmapp',
//   envName: 'prod',
//   ssoConfig: {
//     clientId: 'b00020bd-f496-459c-a981-e70b437e1dcc', // PROD ID
//     tenantId: '4852d0fc-f87a-462b-ad09-773f986ccc04',
//     //redirectUri: 'http://localhost:4200/mdmapp', 
//     redirectUri: 'https://heintra.lthed.com/Applications/mdmapp',
//   }
// };

export const environment = {
  production: true,
  //baseUrl: 'http://localhost:4200/mdmapp',
  baseUrl: 'https://apphedqa.lthed.com/portal/mdmapp/',
  envName: 'qa',
  ssoConfig: {
    clientId: 'ff4f35ce-1203-4fe1-be1f-db915ae55e87', // QA ID
    tenantId: '4852d0fc-f87a-462b-ad09-773f986ccc04',
    //redirectUri: 'http://localhost:4200/mdmapp', 
    redirectUri: 'https://apphedqa.lthed.com/portal/mdmapp',
  },
  apiBaseUrl: 'https://apphedqa.lthed.com/portal/mdmapi/api/mdm',
  authBaseUrl: 'https://apphedqa.lthed.com/portal/mdmapi/api/mdm',
  socketUrl: 'https://apphedqa.lthed.com',
  socketPath: '/portal/mdmapi/socket.io',
  //msalRedirectUri: 'https://apphedqa.lthed.com/portal/mdmapp'
};

// export const environment = {
//   production: true,
//   //baseUrl: 'http://localhost:4200/mdmapp',
//   baseUrl: 'https://ecomapplication.lthed.com/mdmapp',
//   envName: 'dev',
//   ssoConfig: {
//     clientId: ' 74432dd9-6195-4b86-bc87-84eb6e639378', // DEV ID
//     tenantId: '4852d0fc-f87a-462b-ad09-773f986ccc04',
//     //redirectUri: 'http://localhost:4200/mdmapp', 
//     redirectUri: 'https://ecomapplication.lthed.com/mdmapp',
    
//   }
// };