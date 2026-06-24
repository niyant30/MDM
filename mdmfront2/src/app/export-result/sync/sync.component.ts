// import { Component, OnInit } from '@angular/core';
// import { MdmService, TableData } from '../../services/api.service'; // Import your service and interface
// import { ActivatedRoute } from '@angular/router';

// @Component({
//   selector: 'app-sync',
//   standalone: false,
//   templateUrl: './sync.component.html',
//   styleUrl: './sync.component.scss'
// })
// export class SyncComponent implements OnInit {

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
//  updateSyncStats() {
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



import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
// Import Service and Interface
import { MdmService, TableData } from '../../services/api.service';

@Component({
  selector: 'app-sync',
  standalone: false,
  templateUrl: './sync.component.html',
  styleUrl: './sync.component.scss'
})
export class SyncComponent implements OnInit {

  tableData: TableData[] = [];

  // Stats
  totalTables: number = 0;
  syncedTables: number = 0;
  nonSyncedTables: number = 0;
  syncRate: number = 0; 

  // URL Params
  serverId: string = '';
  environmentId: string = '';
  primitiveId: string = '';

  constructor(private mdmService: MdmService, private route: ActivatedRoute) {}

  ngOnInit() {
    this.route.queryParams.subscribe(params => {
      // 1. FIXED: Match the new parameter names sent by the Prototype Component
      this.serverId = params['serverId'] || '';
      this.environmentId = params['environmentId'] || '';
      this.primitiveId = params['primitiveId'] || '';

      if (this.serverId && this.environmentId && this.primitiveId) {
        this.loadSyncData();
      }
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
}