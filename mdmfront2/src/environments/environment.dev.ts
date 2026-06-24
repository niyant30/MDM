export const environment = {
  production: false,
  envName: 'dev',
   baseUrl: 'https://ecomapplication.lthed.com/mdmapp',
  apiBaseUrl: 'https://ecomapplication.lthed.com/MDMAPI/api/mdm',
  authBaseUrl: 'https://ecomapplication.lthed.com/MDMAPI/api',
  socketUrl: 'https://ecomapplication.lthed.com',
  socketPath: '/MDMAPI/socket.io',
  ssoConfig: {
     clientId: ' 74432dd9-6195-4b86-bc87-84eb6e639378', // DEV ID
     tenantId: '4852d0fc-f87a-462b-ad09-773f986ccc04',
     //redirectUri: 'http://localhost:4200/mdmapp', 
     redirectUri: 'https://ecomapplication.lthed.com/mdmapp',
    
//   }
  //msalRedirectUri: 'https://ecomapplication.lthed.com/mdmapp'
}
};

//export const environment = {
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