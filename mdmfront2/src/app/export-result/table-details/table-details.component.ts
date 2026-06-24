import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { MdmService, TableData } from '../../services/api.service';
import { ActionPopupComponent } from '../table-action-popup/table-action-popup.component';

@Component({
  selector: 'app-table-details',
  standalone: false,
  templateUrl: './table-details.component.html',
  styleUrl: './table-details.component.scss'
})
export class TableDetailsComponent implements OnInit {

  tableData: TableData[] = [];
  searchTerm: string = '';
  selectedApp: string = 'all';
  selectedSyncFilter: string = 'all';
  
  currentPrimitive: string = '';
  sourceApps: string[] = [];
  platformLabel: string = '';
  environmentLabel: string = '';
  viewMode: 'grid' | 'card' = 'grid';

  constructor(
    private route: ActivatedRoute, 
    private mdmService: MdmService,
    private modalService: NgbModal
  ) {}

  // Helper to prevent 1/1/1970 display
  isValidDate(date: any): boolean {
    if (!date) return false;
    const d = new Date(date);
    return d instanceof Date && !isNaN(d.getTime()) && d.getFullYear() > 1970;
  }

  ngOnInit() {
    this.route.queryParams.subscribe(params => {
      const serverId = params['serverId'] || '';
      const environmentId = params['environmentId'] || '';
      const primitiveId = params['primitiveId'] || '';

      if (serverId && environmentId && primitiveId) {
        this.currentPrimitive = primitiveId;
        this.platformLabel = primitiveId;
        this.environmentLabel = environmentId;
        this.fetchTableData(serverId, environmentId, primitiveId);
      }
    });
  }

  fetchTableData(serverId: string, environmentId: string, primitiveId: string) {
    this.mdmService.getTableDetails(serverId, environmentId, primitiveId).subscribe({
      next: (data: any[]) => {
        // 🟢 FIX: Normalize data so properties like tableDescription are never undefined
        this.tableData = (data || []).map(row => this.normalizeRow(row));

        const appSet = new Set<string>();
        this.tableData.forEach(row => {
          if (row.sourceApp) appSet.add(row.sourceApp);
        });
        this.sourceApps = Array.from(appSet).sort();
      },
      error: (err) => console.error('Error fetching table details:', err)
    });
  }

  private normalizeRow(row: any): TableData {
    return {
      ...row,
      tableName: row.tableName || 'Unknown',
      database: row.database || 'N/A',
      schema: row.schema || 'dbo',
      // Map API fields to your expected HTML properties
      tableDescription: row.tableDescription || row.sourceData || '', 
      remarks: row.remarks || row.data || '',
      MDMLastUpdated: row.MDMLastUpdated ? new Date(row.MDMLastUpdated) : null,
      sourceLastUpdated: row.sourceLastUpdated ? new Date(row.sourceLastUpdated) : null,
      BatchDate: row.BatchDate ? new Date(row.BatchDate) : null,
      StartDate: row.StartDate ? new Date(row.StartDate) : null,
      mdmUpdates: row.mdmUpdates || {}
    };
  }

  get filteredData(): TableData[] {
    const term = this.searchTerm.toLowerCase();
    return this.tableData.filter(row => {
      const matchesSearch = !term || 
        (row.tableName || '').toLowerCase().includes(term) || 
        (row.tableDescription || '').toLowerCase().includes(term) ||
        (row.remarks || '').toLowerCase().includes(term);

      const matchesApp = this.selectedApp === 'all' || row.sourceApp === this.selectedApp;

     const isSynced = this.isSyncedForCurrent(row);
      
      const matchesSync = this.selectedSyncFilter === 'all' || 
        (this.selectedSyncFilter === 'synced' && isSynced) || 
        (this.selectedSyncFilter === 'notSynced' && !isSynced);

      return matchesSearch && matchesApp && matchesSync;
    });
  }

  get totalMasterTables(): number {
    return this.filteredData.length;
  }

  // Handle Remarks Editing
  openActionPopup(row: TableData) {
    const modalRef = this.modalService.open(ActionPopupComponent, { centered: true, backdrop: 'static' });
    
    // Determine Central Host for remarks based on current environment
    const env = this.environmentLabel || 'qa';
    const mdmHosts: any = {
      'qa': 'VHZDLQA\\DWHDBQA2K22',
      'dev': 'povsheicdldev\\dwhdbdev2k22',
      'prod': 'VHZPDDWH.lthed.com\\LNDBWH'
    };

    modalRef.componentInstance.tableName = row.tableName;
    modalRef.componentInstance.schema = row.schema;
    modalRef.componentInstance.database = row.database;
    modalRef.componentInstance.remarks = row.remarks;
    modalRef.componentInstance.mdmHost = mdmHosts[env.toLowerCase()];

    modalRef.result.then((newRemarks) => { 
      if (newRemarks !== undefined) row.remarks = newRemarks; 
    }).catch(() => {});
  }

  isRowNotSynced(row: TableData): boolean {
    return !this.isSyncedForCurrent(row);
  }

  
  

   // 2. 🟢 THE NEW SYNC LOGIC
  isSyncedForCurrent(row: TableData): boolean {
    if (!row.BatchDate || !row.StartDate) return false;
    
     const bTime = new Date(row.BatchDate).getTime();
    const sTime = new Date(row.StartDate).getTime();
    
    return bTime >= sTime;
  }

  setView(mode: 'grid' | 'card') { this.viewMode = mode; }
}




// import { Component, OnInit } from '@angular/core';
// import { ActivatedRoute } from '@angular/router';
// import { MdmService, TableData } from '../../services/api.service';

// @Component({
//   selector: 'app-table-details',
//   standalone: false,
//   templateUrl: './table-details.component.html',
//   styleUrl: './table-details.component.scss'
// })
// export class TableDetailsComponent implements OnInit {

//   tableData: TableData[] = [];
  
//   // Filters
//   searchTerm: string = '';
//   selectedApp: string = 'all';
//   selectedSyncFilter: string = 'all';
  
//   // State variables
//   currentPrimitive: string = ''; // e.g. "ECOM"
//   sourceApps: string[] = [];
//   platformLabel: string = '';
//   environmentLabel: string = '';
//   viewMode: 'grid' | 'card' = 'grid';

//   constructor(private route: ActivatedRoute, private mdmService: MdmService) {}

//   ngOnInit() {
//     this.route.queryParams.subscribe(params => {
//       // 1. Capture params matching MdmSystemPrototypeComponent
//       const serverId = params['serverId'] || '';
//       const environmentId = params['environmentId'] || '';
//       const primitiveId = params['primitiveId'] || '';

//       if (serverId && environmentId && primitiveId) {
//         this.currentPrimitive = primitiveId;
//         this.platformLabel = primitiveId;
//         this.environmentLabel = environmentId;

//         this.fetchTableData(serverId, environmentId, primitiveId);
//       }
//     });
//   }

//   fetchTableData(serverId: string, environmentId: string, primitiveId: string) {
//     this.mdmService.getTableDetails(serverId, environmentId, primitiveId).subscribe({
//       next: (data) => {
//         this.tableData = data || []; 

//         // 2. Build unique Source App list dynamically
//         const appSet = new Set<string>();
//         this.tableData.forEach(row => {
//           if (row.sourceApp) appSet.add(row.sourceApp);
//         });
//         this.sourceApps = Array.from(appSet).sort();

//         // Reset selectedApp if it's no longer valid
//         if (this.selectedApp !== 'all' && !this.sourceApps.includes(this.selectedApp)) {
//           this.selectedApp = 'all';
//         }
//       },
//       error: (err) => {
//         console.error('Error fetching table details:', err);
//       }
//     });
//   }

//   setView(mode: 'grid' | 'card') {
//     this.viewMode = mode;
//   }

//   get filteredData(): TableData[] {
//     if (!this.tableData) return [];
    
//     return this.tableData.filter(row => {
//       const term = this.searchTerm.toLowerCase();
      
//       // 3. SEARCH LOGIC: Check Description (data) OR Table Name (tableName)
//       const matchesSearch = 
//         (row.tableName || '').toLowerCase().includes(term) || 
//         (row.tableDescription || '').toLowerCase().includes(term) ||
//         (row.remarks || '').toLowerCase().includes(term);

//       const matchesApp = this.selectedApp === 'all' || row.sourceApp === this.selectedApp;

//       // 4. SYNC LOGIC: Compare MDMLastUpdated vs SourceLastUpdated
//       const sourceDate = new Date(row.sourceLastUpdated);
//       // Handle cases where MDM date might be null (never synced)
//       const mdmDate = row.MDMLastUpdated ? new Date(row.MDMLastUpdated) : new Date(0);
      
//       const isSynced = mdmDate >= sourceDate;

//       const matchesSync =
//         this.selectedSyncFilter === 'all' ||
//         (this.selectedSyncFilter === 'synced' && isSynced) ||
//         (this.selectedSyncFilter === 'notSynced' && !isSynced);

//       return matchesSearch && matchesApp && matchesSync;
//     });
//   }

//   get totalMasterTables(): number {
//     return Array.isArray(this.filteredData) ? this.filteredData.length : 0;
//   }

//   // Helper for HTML Classes
//   isRowNotSynced(row: TableData): boolean {
//     const sourceDate = new Date(row.sourceLastUpdated);
//     const mdmDate = row.MDMLastUpdated ? new Date(row.MDMLastUpdated) : new Date(0);
//     return mdmDate < sourceDate; // True if Source is newer than MDM
//   }

//   isSyncedForCurrent(row: TableData): boolean {
//     const sourceDate = new Date(row.sourceLastUpdated);
//     const mdmDate = row.MDMLastUpdated ? new Date(row.MDMLastUpdated) : new Date(0);
//     return mdmDate >= sourceDate; // True if MDM is up to date
//   }
// }





// import { Component, OnInit } from '@angular/core';
// import { ActivatedRoute } from '@angular/router';
// // 1. Import TableData from service so types always match
// import { MdmService, TableData } from '../../services/api.service';

// @Component({
//   selector: 'app-table-details',
//   standalone: false,
//   templateUrl: './table-details.component.html',
//   styleUrl: './table-details.component.scss'
// })
// export class TableDetailsComponent implements OnInit {

//   tableData: TableData[] = [];
//   searchTerm: string = '';
//   selectedApp: string = 'all';
//   selectedSyncFilter: string = 'all';
  
//   // State variables
//   currentPrimitive: string = '';
//   sourceApps: string[] = [];
//   platformLabel: string = '';
//   environmentLabel: string = '';
//   viewMode: 'grid' | 'card' = 'grid';

//   constructor(private route: ActivatedRoute, private mdmService: MdmService) {}

//   ngOnInit() {
//     this.route.queryParams.subscribe(params => {
//       // 2. FIXED: Parameter names must match what MdmSystemPrototypeComponent sends
//       const serverId = params['serverId'] || '';
//       const environmentId = params['environmentId'] || '';
//       const primitiveId = params['primitiveId'] || '';

//       if (serverId && environmentId && primitiveId) {
//         this.currentPrimitive = primitiveId;
//         this.platformLabel = primitiveId;
//         this.environmentLabel = environmentId;

//         // 3. FIXED: Removed duplicate call. You had this called twice in your original code.
//         this.fetchTableData(serverId, environmentId, primitiveId);
//       }
//     });
//   }

//   fetchTableData(serverId: string, environmentId: string, primitiveId: string) {
//     this.mdmService.getTableDetails(serverId, environmentId, primitiveId).subscribe({
//       next: (data) => {
//         this.tableData = data || []; // Safety check

//         // build unique sourceApp list dynamically
//         const appSet = new Set<string>();
//         // Safety check: ensure row and sourceApp exist
//         this.tableData.forEach(row => {
//           if (row.sourceApp) appSet.add(row.sourceApp);
//         });
//         this.sourceApps = Array.from(appSet).sort();

//         // reset selectedApp if current value is no longer valid
//         if (this.selectedApp !== 'all' && !this.sourceApps.includes(this.selectedApp)) {
//           this.selectedApp = 'all';
//         }
//       },
//       error: (err) => {
//         console.error('Error fetching table details:', err);
//       }
//     });
//   }

//   setView(mode: 'grid' | 'card') {
//     this.viewMode = mode;
//   }

//   get filteredData(): TableData[] {
//     if (!this.tableData) return [];
    
//     return this.tableData.filter(row => {
//       // Safety checks for undefined fields
//       const dataStr = (row.data || '').toLowerCase();
//       const searchStr = this.searchTerm.toLowerCase();
      
//       const matchesSearch = dataStr.includes(searchStr);
//       const matchesApp = this.selectedApp === 'all' || row.sourceApp === this.selectedApp;

//       // Sync Logic
//       const sourceDate = new Date(row.sourceLastUpdated);
//       const updates = row.mdmUpdates || {}; // Handle null updates
      
//       // "Synced" here means ALL downstream systems are newer than source. 
//       // Adjust logic if you only care about specific systems.
//       const isSynced = Object.values(updates).length > 0 && 
//                        Object.values(updates).every(mdmDate => new Date(mdmDate) >= sourceDate);

//       const matchesSync =
//         this.selectedSyncFilter === 'all' ||
//         (this.selectedSyncFilter === 'synced' && isSynced) ||
//         (this.selectedSyncFilter === 'notSynced' && !isSynced);

//       return matchesSearch && matchesApp && matchesSync;
//     });
//   }

//   get totalMasterTables(): number {
//     return Array.isArray(this.filteredData) ? this.filteredData.length : 0;
//   }

//   isRowNotSynced(row: TableData): boolean {
//     if (!row.mdmUpdates) return true;
    
//     const sourceDate = new Date(row.sourceLastUpdated);
//     const mdmDateStr = row.mdmUpdates[this.currentPrimitive];

//     if (!mdmDateStr) {
//       // no sync for current primitive → treat as not synced
//       return true;
//     }
//     const mdmDate = new Date(mdmDateStr);
//     return mdmDate < sourceDate;
//   }

//   isSyncedForCurrent(row: TableData): boolean {
//     if (!row.mdmUpdates) return false;

//     const sourceDate = new Date(row.sourceLastUpdated);
//     const mdmDateStr = row.mdmUpdates[this.currentPrimitive];

//     if (!mdmDateStr) {
//       return false;
//     }
//     const mdmDate = new Date(mdmDateStr);
//     return mdmDate >= sourceDate;
//   }
// }




// import { Component, OnInit } from '@angular/core';
// import { ActivatedRoute } from '@angular/router';
// import { MdmService } from '../../services/api.service';

// interface TableData {
//   id: string;  // Industrial level unique ID
//   data: string;
//   sourceApp: string;
//   sourceLastUpdated: string;
//   mdmUpdates: Record<string, string>;

// }

// @Component({
//   selector: 'app-table-details',
//   standalone: false,
//   templateUrl: './table-details.component.html',
//   styleUrl: './table-details.component.scss'
// })
// export class TableDetailsComponent implements OnInit {

//   tableData: TableData[] = [];
//   searchTerm: string = '';
//   selectedApp: string = 'all';
//   selectedSyncFilter: string = 'all';
//   currentPrimitive: string = '';
//   sourceApps: string[] = [];
//    platformLabel: string = '';
//   environmentLabel: string = '';
//   viewMode: 'grid' | 'card' = 'grid';

//   constructor(private route: ActivatedRoute, private mdmService: MdmService) {}

// ngOnInit() {
//   this.route.queryParams.subscribe(params => {
//     const server = params['server'] || '';
//     const environment = params['environment'] || '';
//     const primitive = params['primitive'] || '';

//     if (server && environment && primitive) {
//       this.currentPrimitive = primitive;  // Track selected primitive
//       this.fetchTableData(server, environment, primitive);
//        this.platformLabel = primitive;          // Platform = selected system
//         this.environmentLabel = environment;     // Environment = selected env

//         this.fetchTableData(server, environment, primitive);
//     }
//   });
// }


//   fetchTableData(serverId: string, environmentId: string, primitiveId: string) {
//     this.mdmService.getTableDetails(serverId, environmentId, primitiveId).subscribe(data => {
//       this.tableData = data;

//       // build unique sourceApp list dynamically
//       const appSet = new Set<string>();
//       this.tableData.forEach(row => appSet.add(row.sourceApp));
//       this.sourceApps = Array.from(appSet).sort();

//       // reset selectedApp if current value is no longer valid
//       if (this.selectedApp !== 'all' && !this.sourceApps.includes(this.selectedApp)) {
//         this.selectedApp = 'all';
//       }
//     });
//   }

//     setView(mode: 'grid' | 'card') {
//     this.viewMode = mode;
//   }

//   get filteredData(): TableData[] {
//     return this.tableData.filter(row => {
//       const matchesSearch = row.data.toLowerCase().includes(this.searchTerm.toLowerCase());
//       const matchesApp = this.selectedApp === 'all' || row.sourceApp === this.selectedApp;
//       const sourceDate = new Date(row.sourceLastUpdated);
//       const isSynced = Object.values(row.mdmUpdates).every(mdmDate => new Date(mdmDate) >= sourceDate);
//       const matchesSync =
//         this.selectedSyncFilter === 'all' ||
//         (this.selectedSyncFilter === 'synced' && isSynced) ||
//         (this.selectedSyncFilter === 'notSynced' && !isSynced);
//       return matchesSearch && matchesApp && matchesSync;
//     });
//   }


//   /** Dynamic count for stat box */
//   get totalMasterTables(): number {
//     return Array.isArray(this.filteredData) ? this.filteredData.length : 0;
//   }



//  isRowNotSynced(row: TableData): boolean {
// const sourceDate = new Date(row.sourceLastUpdated);
// const mdmDateStr = row.mdmUpdates[this.currentPrimitive];
// if (!mdmDateStr) {
// // no sync for current primitive → treat as not synced
// return true;
// }
// const mdmDate = new Date(mdmDateStr);
// return mdmDate < sourceDate;
// }
//   isSyncedForCurrent(row: TableData): boolean {
// const sourceDate = new Date(row.sourceLastUpdated);
// const mdmDateStr = row.mdmUpdates[this.currentPrimitive];
// if (!mdmDateStr) {
// return false;
// }
// const mdmDate = new Date(mdmDateStr);
// return mdmDate >= sourceDate;
// }
// }
