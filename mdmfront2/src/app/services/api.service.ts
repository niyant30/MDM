import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, BehaviorSubject } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../environments/environment';

// --- Interfaces ---
export interface TableData {
  id: string;
  remarks: string;        
  tableDescription: string;         // description
  tableName: string;          // table name
  sourceApp: string;
  ServerName: string;
  targetDb: string;
  sourceLastUpdated: string;  
  mdmUpdates: {
    [key: string]: string;    // system -> last sync date-time
  };
  MDMLastUpdated: string;
  BatchDate: string;
  StartDate: string;
  
  // Admin fields
  database: string;
  schema: string;
  syncstatus: 'Synced' | 'Not Synced';
  timesync: string;
  synced: string;     
   data: any[];
  totalCount: number;       
}

export interface SystemDto { id: string; name: string; }
export interface EnvironmentDto { id: string; name: string; }
export interface ServerDto { id: string; name: string; }

// 1. Add this interface at the top with your other interfaces
export interface SpLogData {
  ServerName: string;  
  DBName: string;      
  SchemaName: string;  
  TableName: string;   
  BatchDate: string;   
  LogTime: string;     
  Message: string; 
}

export interface MdmJob {
  JobID: number;
  JobName: string;
  Environment: string;
  CronExpression: string;
  IsActive: boolean;
  LastRun: string;
}




@Injectable({ providedIn: 'root' })
export class MdmService {
  
   private baseUrl = environment.apiBaseUrl; 

  // Point to local Node server
  //private baseUrl = 'http://localhost:3000/api/mdm';
  // private baseUrl = 'https://ecomapplication.lthed.com/MDMAPI/api/mdm';
  //private baseUrl = 'https://apphedqa.lthed.com/portal/mdmapi/api/mdm';
  //private baseUrl = 'https://heintra.lthed.com/Applications/mdmapi/api/mdm';



  constructor(private http: HttpClient) {}

  // =========================================================
  // 1. Dynamic Dropdowns (Direct API Calls)
  // =========================================================

  /**
   * Fetch Systems
   * Calls: GET /api/mdm/systems
   */
  getSystems(): Observable<SystemDto[]> {
    return this.http.get<SystemDto[]>(`${this.baseUrl}/systems`);
  }

  getSystemNames(): Observable<string[]> {
    return this.getSystems().pipe(map(systems => systems.map(s => s.name)));
  }

  /**
   * Fetch Environments for a System
   * Calls: GET /api/mdm/environments?systemId=...
   */
  getEnvironments(systemId: string): Observable<EnvironmentDto[]> {
    const params = new HttpParams().set('systemId', systemId);
    return this.http.get<EnvironmentDto[]>(`${this.baseUrl}/environments`, { params });
  }

  getEnvironmentNames(systemId: string): Observable<string[]> {
    return this.getEnvironments(systemId).pipe(map(envs => envs.map(e => e.name)));
  }

  /**
   * Fetch Servers for System + Environment
   * Calls: GET /api/mdm/servers?systemId=...&environmentId=...
   */
  getServers(systemId: string, environmentId: string): Observable<ServerDto[]> {
    const params = new HttpParams()
      .set('systemId', systemId)
      .set('environmentId', environmentId);
    return this.http.get<ServerDto[]>(`${this.baseUrl}/servers`, { params });
  }

  getServerNames(systemId: string, environmentId: string): Observable<string[]> {
    return this.getServers(systemId, environmentId).pipe(map(srvs => srvs.map(s => s.name)));
  }

  // =========================================================
  // 2. Table Details
  // =========================================================

  /**
   * Fetch Table Details
   * Calls: GET /api/mdm/table-details?primitiveId=...&serverId=...&environmentId=...
   */
  getTableDetails(
    serverId: string,
    environmentId: string,
    primitiveId: string
  ): Observable<TableData[]> {
    
    const params = new HttpParams()
      .set('primitiveId', primitiveId)
      .set('environmentId', environmentId)
      .set('serverId', serverId);

    return this.http.get<TableData[]>(`${this.baseUrl}/table-details`, { params }).pipe(
      map((data: any[]) => {
        // Map any string dates to JS Date objects if necessary
        return data.map(row => ({
          ...row,
          MDMLastUpdated: row.MDMLastUpdated ? new Date(row.MDMLastUpdated) : null
        }));
      })
    );
  }

  // =========================================================
  // 3. Management (Create/Delete)
  // =========================================================

  createSystem(payload: any): Observable<SystemDto> {
    return this.http.post<SystemDto>(`${this.baseUrl}/systems`, payload);
  }

  deleteSystems(ids: string[]): Observable<any> {
    // Note: 'body' property is valid in Generic DELETE requests in newer Angular versions,
    // otherwise use .request('DELETE', ...)
    return this.http.request('DELETE', `${this.baseUrl}/systems`, { body: { ids } });
  }

  // =========================================================
  // 4. Legacy Support (Admin Portal)
  // =========================================================

  /**
   * Used by AdTable / AddTable components.
   * Calls: GET /api/mdm (Returns full server list)
   */
  getButtonsData(): Observable<any[]> {
    return this.http.get<any[]>(`${this.baseUrl}`);
  }

  

// Inside MdmService class:
getJobs(): Observable<MdmJob[]> {
  return this.http.get<MdmJob[]>(`${this.baseUrl}/jobs`);
}

createJob(payload: any): Observable<any> {
  return this.http.post(`${this.baseUrl}/jobs`, payload);
}

toggleJob(jobId: number, isActive: boolean, cronExpression: string, environment: string): Observable<any> {
  return this.http.post(`${this.baseUrl}/jobs/toggle`, { jobId, isActive, cronExpression, environment });
}

deleteJob(jobId: number): Observable<any> {
  return this.http.delete(`${this.baseUrl}/jobs/${jobId}`);
}

// =========================================================
  // GET LOGS (With Cache Buster)
  // =========================================================
  // getSpLogs(): Observable<SpLogData[]> {
  //   // Add a unique timestamp so the browser NEVER caches this request
  //   const params = new HttpParams().set('t', new Date().getTime().toString());
    
  //   return this.http.get<SpLogData[]>(`${this.baseUrl}/logs`, { params });
  // }

  // src/app/services/api.service.ts

  getSpLogs(environmentId: string, serverId: string): Observable<SpLogData[]> {
    const params = new HttpParams()
      .set('t', new Date().getTime().toString()) // Cache buster
      .set('environmentId', environmentId || '')
      .set('serverId', serverId || '');
    
    return this.http.get<SpLogData[]>(`${this.baseUrl}/logs`, { params });
  }

  // Fetch tables for the dropdown
  // getTablesForDatabase(serverId: string, database: string): Observable<any[]> {
  //   const params = new HttpParams().set('serverId', serverId).set('database', database);
  //   return this.http.get<any[]>(`${this.baseUrl}/tables-list`, { params });
  // }
  // In src/app/services/api.service.ts
  
  getTablesForDatabase(serverId: string, database: string, search: string = '', page: number = 1): Observable<any[]> {
    let params = new HttpParams()
      .set('serverId', serverId)
      .set('database', database)
       .set('page', page.toString())
      .set('limit', '100'); 
      
    // 🟢 Append search term if provided
    if (search) {
      params = params.set('search', search);
    }

    return this.http.get<any[]>(`${this.baseUrl}/tables-list`, { params });
  }

  // Add the column
  addColumnToTable(payload: any): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}/add-column`, payload);
  }
  // =========================================================
  // Table & Database Management
  // =========================================================

  /**
   * Get a list of databases for a given server context
   */
  getDatabasesForServer(serverId: string, environmentId: string, systemId: string): Observable<string[]> {
    const params = new HttpParams()
      .set('serverId', serverId)
      .set('environmentId', environmentId)
      .set('systemId', systemId);
    // Assumes future route is /api/mdm/databases
    return this.http.get<string[]>(`${this.baseUrl}/databases`, { params });
  }

  // /**
  //  * Create a new Table
  //  * Payload: { database, schema, tableName, description, columns }
  //  */
  // createTable(payload: any): Observable<any> {
  //   // Assumes future route is /api/mdm/tables
  //   return this.http.post<any>(`${this.baseUrl}/tables`, payload);
  // }
  /** 
   * Automated Table Creation and Sync 
   * Calls: [dbo].[usp_SpecificTableCreateAndSyncTables] via Node
   */
  createTableAutomated(payload: any): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}/create-table-automated`, payload);
  }

  // =========================================================
  // Database Management (For AddDatabaseComponent)
  // =========================================================

  /**
   * Create a new Database
   * Payload: { databaseName, serverId, environmentId, systemId }
   */
  createDatabase(payload: any): Observable<any> {
    // We assume the future route will be /api/mdm/databases
    return this.http.post<any>(`${this.baseUrl}/databases`, payload);
  }

  // ... inside MdmService ...

 updateTableRemarks(payload: any): Observable<any> {
  return this.http.post<any>(`${this.baseUrl}/update-table-remarks`, payload);
}

// Inside MdmService class
  getTableData(serverId: string, database: string, schema: string, tableName: string, role: string | null): Observable<TableData> {
    const params = new HttpParams()
      .set('serverId', serverId)
      .set('database', database)
      .set('schema', schema)
      .set('tableName', tableName)
      .set('role', role || 'USER'); // Default to USER if role is null
      
    // 🟢 FIX: Changed <any[]> to <TableDataResponse>
    return this.http.get<TableData>(`${this.baseUrl}/table-data`, { params });
  }

  // ... inside MdmService class ...

  /** Sync a Single Table */
  syncTable(tableName: string, serverId: string, schema: string, database: string, environmentId: string, targetDb: string,sourceServer: string): Observable<any> {
    const payload = { tableName, serverId };
    return this.http.post<any>(`${this.baseUrl}/sync-table`, {
  tableName: tableName,
    serverId: serverId,
    schema: schema,      // Key matches Node destructuring
    database: database,
    environmentId: environmentId,
    targetDb: targetDb,
    sourceServer: sourceServer
  });
  }

  /** Sync All Tables */
  // services/api.service.ts
syncAllTables(serverId: string, environmentId: string): Observable<any> {
  return this.http.post(`${this.baseUrl}/sync-all`, {
    serverId: serverId,
    environmentId: environmentId
  });
}

/**
   * Enterprise Structural Porting (DACPAC Replacement)
   * Handles both Full DB and Single Table schema migrations.
   */
  portStructure(payload: {
    sourceServer: string;
    targetServer: string;
    databaseName: string;
    tableName?: string | null;
    schema?: string | null;
  }): Observable<any> {
    
    // IMPORTANT: Make sure the URL string perfectly matches your backend routing.
    // If your this.apiUrl already contains '/api/mdm', use '/port-structure'.
    // If this.apiUrl is just 'http://localhost:3000', use '/api/mdm/port-structure'.
    
    return this.http.post<any>(`${this.baseUrl}/port-structure`, payload);
  }
  private syncFilterSubject = new BehaviorSubject<'all' | 'synced' | 'notSynced'>('all');
  syncFilter$ = this.syncFilterSubject.asObservable();

  setSyncFilter(filter: 'all' | 'synced' | 'notSynced') {
    this.syncFilterSubject.next(filter);
  }
}



// import { Injectable } from '@angular/core';
// import { HttpClient } from '@angular/common/http';
// import { of, Observable } from 'rxjs';

// export interface TableData {
//   id: string;

//   // Common fields (user + admin)
//   data: string;                 // description
//   tablename: string;            // table name
//   sourceApp: string;
//   sourceLastUpdated: string;    // 'YYYY-MM-DD HH:mm:ss'
//   mdmUpdates: {
//     [key: string]: string;      // system -> last sync date-time
//   };

//   // Admin fields (used only in admin UI)
//   database: string;
//   schema: string;
//   syncstatus: 'Synced' | 'Not Synced';
//   timesync: string;
//   synced: string;               // button label, e.g. "Sync Now"
// }

// @Injectable({ providedIn: 'root' })
// export class MdmService {
//   private baseUrl = '/api';

//   // Systems (primitives)
//   private systems: string[] = ['ERPLN', 'ECOM', 'IEMQS'];

//   // Environments per primitive
//   private environmentsByPrimitive: Record<string, string[]> = {
//     ERPLN: ['PROD'],
//     ECOM: ['PROD'],
//     IEMQS: ['PROD']
//   };

//   // Servers per primitive + environment (key = SYSTEM_ENV)
//   private serversByPrimitiveEnv: Record<string, string[]> = {
//     'ERPLN_PROD': ['LNSQLAGL'],
//     'ECOM_PROD': ['LS2K16'],
//     'IEMQS_PROD': ['AGIEMQS']
//   };

//   constructor(private http: HttpClient) {}

//   // ========== Dashboard dropdowns ==========

//   getSystems(): Observable<string[]> {
//     return of(this.systems);
//   }

//   getEnvironments(primitive: string): Observable<string[]> {
//     const envs = this.environmentsByPrimitive[primitive] || [];
//     return of(envs);
//   }

//   getServers(primitive: string, environment: string): Observable<string[]> {
//     const key = `${primitive}_${environment}`;
//     const servers = this.serversByPrimitiveEnv[key] || [];
//     return of(servers);
//   }

//   // ========== MDM header/details ==========

//   getMdmDetails(system: string, environment: string, server: string): Observable<any> {
//     return this.http.get<any>(`${this.baseUrl}/mdm-details`, {
//       params: { system, env: environment, server }
//     });
//   }

//   // Example external API
//   getButtonsData(): Observable<any[]> {
//     return this.http.get<any[]>(
//       'https://apim-inc-nprod-dev-integr-001.azure-api.net/api/v2/resources/employee/2/getEmployeeData?PSNumber=200085&location=He'
//     );
//   }

//   // ========== Table details (shared user + admin) ==========

//   getTableDetails(
//     serverId: string,
//     environmentId: string,
//     primitiveId: string
//   ): Observable<TableData[]> {
//     // MOCK DATA with admin fields filled
//     const allMockData: TableData[] = [
//       {
//         id: 'tbl001',
//         data: 'Employee details',
//         tablename: 'tbl_Employee',
//         sourceApp: 'ERPLN',
//         sourceLastUpdated: '2025-01-01 14:30:00',
//         mdmUpdates: {
//           ERPLN: '2025-01-01 03:00:00',
//           IEMQS: '2025-01-01 02:00:00',
//           ECOM: '2025-01-01 04:00:00'
//         },
//         database: 'ERPLN_HR_DB',
//         schema: 'dbo',
//         syncstatus: 'Not Synced',
//         timesync: '2025-01-01 03:00:00',
//         synced: 'Sync Now'
//       },
//       {
//         id: 'tbl002',
//         data: 'Project details',
//         tablename: 'tbl_Projects',
//         sourceApp: 'ECOM',
//         sourceLastUpdated: '2025-01-12 12:00:00',
//         mdmUpdates: {
//           ERPLN: '2025-01-13 05:00:00',
//           IEMQS: '2025-01-11 06:00:00',
//           ECOM: '2025-01-12 07:00:00'
//         },
//         database: 'ECOM_Projects_DB',
//         schema: 'dbo',
//         syncstatus: 'Synced',
//         timesync: '2025-01-13 05:00:00',
//         synced: 'Sync Now'
//       },
//       {
//         id: 'tbl003',
//         data: 'Department',
//         tablename: 'tbl_Department',
//         sourceApp: 'IEMQS',
//         sourceLastUpdated: '2025-02-01 08:00:00',
//         mdmUpdates: {
//           ERPLN: '2025-02-02 09:00:00',
//           IEMQS: '2025-02-01 08:00:00',
//           ECOM: '2025-02-02 10:00:00'
//         },
//         database: 'IEMQS_Org_DB',
//         schema: 'dbo',
//         syncstatus: 'Synced',
//         timesync: '2025-02-02 09:00:00',
//         synced: 'Sync Now'
//       }
//     ];

//     // For now serverId/environmentId are not used in mock.
//     // IMPORTANT: remove rows where sourceApp === current primitive (no self-source rows).
//     const filtered = allMockData.filter(row => row.sourceApp !== primitiveId);

//     return of(filtered);

//     // Later, replace with real API:
//     /*
//     return this.http.get<TableData[]>(`${this.baseUrl}/table-details`, {
//       params: { primitiveId, environmentId, serverId }
//     });
//     */
//   }
// }




