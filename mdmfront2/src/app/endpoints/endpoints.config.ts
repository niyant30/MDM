import { environment } from '../../environments/environment';


export const URLCONFIG = {
  BASE_URL: environment.baseUrl || '/api',

  SYSTEMS: {
    getSystems: () => `${environment.baseUrl}/systems`,  // For future real API call
  },

  ENVIRONMENTS: {
    getEnvironments: (primitive: string) => `${environment.baseUrl}/environments/${primitive}`,
  },

  SERVERS: {
    getServers: (primitive: string) => `${environment.baseUrl}/servers/${primitive}/${environment}`,
  },

  MDM: {
    getDetails: `${environment.baseUrl}/mdm-details`,
    getTableDetails: `${environment.baseUrl}/table-details`,
  },

  EXTERNAL: {
    getButtonsData: 'https://apim-inc-nprod-dev-integr-001.azure-api.net/api/v2/resources/employee/2/getEmployeeData?PSNumber=200085&location=He',
  },
};
