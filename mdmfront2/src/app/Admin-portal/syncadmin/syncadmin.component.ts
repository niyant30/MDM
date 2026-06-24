// import { Component, OnInit } from '@angular/core';
// import { MdmService, TableData } from '../../services/api.service'; // Import your service and interface
// import { ActivatedRoute } from '@angular/router';

// @Component({
//   selector: 'app-syncadmin',
//   standalone: false,
//   // imports: [],
//   templateUrl: './syncadmin.component.html',
//   styleUrl: './syncadmin.component.scss'
// })
// export class SyncAdminComponent implements OnInit {


//   tableData: TableData[] = [];

//   totalTables: number = 0;
//   syncedTables: number = 0;
//   nonSyncedTables: number = 0;
//   syncRate: number = 0;  // percentage

//   // To get current selection context (server, environment, primitive)
//   serverId: string = '';
//   environmentId: string = '';
//   primitiveId: string = '';

//   constructor(private mdmService: MdmService, private route: ActivatedRoute) {}

//   ngOnInit() {
//     this.route.queryParams.subscribe(params => {
//       this.serverId = params['server'] || '';
//       this.environmentId = params['environment'] || '';
//       this.primitiveId = params['primitive'] || '';

//       if (this.serverId && this.environmentId && this.primitiveId) {
//         this.loadSyncData();
//       }
//     });
//   }

//   loadSyncData() {
//     this.mdmService.getTableDetails(this.serverId, this.environmentId, this.primitiveId).subscribe(data => {
//       this.tableData = data;
//       this.updateSyncStats();
//     });
//   }

//   // Calculate counts and rate
// updateSyncStats() {
// this.totalTables = this.tableData.length;

// // Synced = selected primitive's MDM time >= sourceLastUpdated
// this.syncedTables = this.tableData.filter(row => {
// const sourceDate = new Date(row.sourceLastUpdated);
// const mdmDateStr = row.mdmUpdates[this.primitiveId];
// if (!mdmDateStr) {
// return false;
// }
// const mdmDate = new Date(mdmDateStr);
// return mdmDate >= sourceDate;
// }).length;

// this.nonSyncedTables = this.totalTables - this.syncedTables;

// this.syncRate = this.totalTables
// ? Math.round((this.syncedTables / this.totalTables) * 100)
// : 0;
// }
// }



// import { Component, OnInit } from '@angular/core';
// import { MdmService, TableData } from '../../services/api.service';
// import { ActivatedRoute } from '@angular/router';

// @Component({
//   selector: 'app-syncadmin',
//   standalone: false,
//   templateUrl: './syncadmin.component.html',
//   styleUrl: './syncadmin.component.scss'
// })
// export class SyncAdminComponent implements OnInit {

//   tableData: TableData[] = [];


//   totalTables: number = 0;
//   syncedTables: number = 0;
//   nonSyncedTables: number = 0;
//   syncRate: number = 0;  
//   serverId: string = '';
//   environmentId: string = '';
//   primitiveId: string = '';

//   constructor(private mdmService: MdmService, private route: ActivatedRoute) {}

//   ngOnInit() {
//     this.route.queryParams.subscribe(params => {
   
//       this.serverId = params['serverId'] || '';
//       this.environmentId = params['environmentId'] || '';
//       this.primitiveId = params['primitiveId'] || '';

//       if (this.serverId && this.environmentId && this.primitiveId) {
//         this.loadSyncData();
//       }
//     });
//   }

//   loadSyncData() {
//     this.mdmService.getTableDetails(this.serverId, this.environmentId, this.primitiveId).subscribe({
//       next: (data) => {
//         this.tableData = data || [];
//         this.updateSyncStats();
//       },
//       error: (err) => console.error('Failed to load sync stats', err)
//     });
//   }


//   updateSyncStats() {
//     this.totalTables = this.tableData.length;

//     this.syncedTables = this.tableData.filter(row => {
//       const sourceDate = new Date(row.sourceLastUpdated);
      
    
//       const mdmDate = row.MDMLastUpdated ? row.MDMLastUpdated : new Date(0);

//       return mdmDate.getTime() >= sourceDate.getTime();
//     }).length;

//     this.nonSyncedTables = this.totalTables - this.syncedTables;

//     this.syncRate = this.totalTables > 0
//       ? Math.round((this.syncedTables / this.totalTables) * 100)
//       : 0;
//   }
// }


import { Component, OnInit } from '@angular/core';
import { MdmService, TableData } from '../../services/api.service';
import { ActivatedRoute } from '@angular/router';
import { AuthService } from 'src/app/services/auth.service'; 
import { AlertService } from 'src/app/services/alert.service';

@Component({
  selector: 'app-syncadmin',
  standalone: false,
  templateUrl: './syncadmin.component.html',
  styleUrl: './syncadmin.component.scss'
})
export class SyncAdminComponent implements OnInit {

  tableData: TableData[] = [];

  // Statistics
  totalTables: number = 0;
  syncedTables: number = 0;
  nonSyncedTables: number = 0;
  syncRate: number = 0;  // percentage

  // Context Variables
  serverId: string = '';
  environmentId: string = '';
  primitiveId: string = '';

  // UI State
  loading: boolean = false; // To show spinner on button
  
  
  // Track the active filter for UI highlighting
  activeFilter: 'all' | 'synced' | 'notSynced' = 'all';

  constructor(private mdmService: MdmService, private route: ActivatedRoute, private authService: AuthService, private alertService: AlertService ) {}

  ngOnInit() {
    this.route.queryParams.subscribe(params => {
      this.serverId = params['serverId'] || '';
      this.environmentId = params['environmentId'] || '';
      this.primitiveId = params['primitiveId'] || '';

      if (this.serverId && this.environmentId && this.primitiveId) {
        this.loadSyncData();
      }
    });
     this.mdmService.syncFilter$.subscribe(filter => {
      this.activeFilter = filter;
    });
  }

  loadSyncData() {
    this.mdmService.getTableDetails(this.serverId, this.environmentId, this.primitiveId).subscribe({
      next: (data) => {
        this.tableData = data || [];
        this.updateSyncStats();
      },
      error: (err) => console.error('Failed to load sync stats', err)
    });
  }

  // Calculate counts and rate based on SQL Data
    updateSyncStats() {
    this.totalTables = this.tableData.length;

    // 🟢 NEW LOGIC: Synced if BatchDate >= StartDate
    this.syncedTables = this.tableData.filter(row => {
      if (!row.BatchDate || !row.StartDate) return false;

      // Convert strings to absolute time numbers to ignore local offsets
      const bTime = new Date(row.BatchDate).getTime();
      const sTime = new Date(row.StartDate).getTime();
      
      return bTime >= sTime;
    }).length;

    this.nonSyncedTables = this.totalTables - this.syncedTables;

    this.syncRate = this.totalTables > 0
      ? Math.round((this.syncedTables / this.totalTables) * 100)
      : 0;
  }

  /**
   * Triggers the batch sync for all tables
   */
  triggerSyncAll() {
    // Safety check: Don't trigger if variables are missing
    if (!this.serverId || !this.environmentId) {
        alert("Server or Environment context missing. Cannot sync.");
        return;
    }
    
    if (!confirm('Are you sure you want to sync ALL tables?')) return;

    this.loading = true;
    this.mdmService.syncAllTables(this.serverId, this.environmentId).subscribe({
      next: (res) => {
        //alert(res.message);
        this.alertService.showSuccess('Batch Sync Complete', res.message);
        this.loadSyncData(); 
        this.loading = false;
      },
      error: (err) => {
        //alert('Failed to sync: ' + (err.error?.error || err.message));
        this.alertService.showError('Batch Sync Failed', err.error?.error || err.message);
        this.loading = false;
      }
    });
  }
  get isAdmin(): boolean {
    return this.authService.getRole() === 'ADMIN';
  }

   // Method to handle box clicks
  applyFilter(filterType: 'all' | 'synced' | 'notSynced') {
    this.mdmService.setSyncFilter(filterType);
  }
}