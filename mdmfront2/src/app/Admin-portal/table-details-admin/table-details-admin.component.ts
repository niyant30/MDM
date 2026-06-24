import { Component, OnDestroy, OnInit } from '@angular/core';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { ActivatedRoute } from '@angular/router';
import { Subject,timer } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { io, Socket } from 'socket.io-client';
import { ViewChild, ElementRef } from '@angular/core';
import { SocketService } from 'src/app/services/socket.service';
import { MdmService, TableData } from '../../services/api.service';
import { PopComponent } from '../pop-table/pop.component';
import { TableActionPopupComponent } from '../table-action-popup/table-action-popup.component';
import { AdminPanelComponent } from '../admin-panel/admin-panel.component';
import { AuthService } from 'src/app/services/auth.service';
import { AlertService } from 'src/app/services/alert.service';

@Component({
  selector: 'app-table-details-admin',
  standalone: false,
  templateUrl: './table-details-admin.component.html',
  styleUrl: './table-details-admin.component.scss'
})
export class TableDetailsadminComponent implements OnInit, OnDestroy {

  tableData: TableData[] = [];
  searchTerm: string = '';
  selectedSyncFilter: 'all' | 'synced' | 'notSynced' = 'all';
  selectedApp: string = 'all';

  currentPrimitive: string = '';
  platformLabel: string = '';
  environmentLabel: string = '';
  sourceApps: string[] = [];
  viewMode: 'grid' | 'card' = 'grid';

  private destroy$ = new Subject<void>();
  loading = false;
  loadError: string | null = null;

  constructor(
    private modalService: NgbModal,
    private mdmService: MdmService,
    private route: ActivatedRoute,
    private authService: AuthService,
    private socketService: SocketService,
    private alertService :AlertService
  ) {}

  // Fix for the 1/1/1970 date issue
  isValidDate(date: any): boolean {
    if (!date) return false;
    const d = new Date(date);
    return d instanceof Date && !isNaN(d.getTime()) && d.getFullYear() > 1970;
  }

  get isAdmin(): boolean {
    return this.authService.getRole() === 'ADMIN';
  }
  ngOnInit() {
    this.route.queryParams
      .pipe(takeUntil(this.destroy$))
      .subscribe((params: any) => {
        const serverId = params['serverId'] || '';
        const environmentId = params['environmentId'] || '';
        const primitiveId = params['primitiveId'] || '';

        this.platformLabel = params['primitive'] || primitiveId;
        this.environmentLabel = params['environment'] || environmentId;
        
        if (serverId && environmentId && primitiveId) {
          this.currentPrimitive = primitiveId;
          
          // 1. Initial load (Shows loading spinner)
          this.fetchTableData(serverId, environmentId, primitiveId, false);

          // 2. 🟢 AUTO REFRESH LOGIC (Every 60 seconds = 60000 ms)
          timer(60000, 60000).pipe(
            takeUntil(this.destroy$) // Automatically stops when you leave the page
          ).subscribe(() => {
            // Background load (isSilent = true, no loading spinner)
            this.fetchTableData(serverId, environmentId, primitiveId, true);
          });

        }
      });
      this.mdmService.syncFilter$
      .pipe(takeUntil(this.destroy$))
      .subscribe(filter => {
        this.selectedSyncFilter = filter;
      });
      this.setupLiveTerminal(); // 🟢 Start listening to backend
  }
  
  // ngOnInit() {
  //   this.route.queryParams
  //     .pipe(takeUntil(this.destroy$))
  //     .subscribe((params: any) => {
  //       // These are the IDs needed for the API call logic in api.js
  //       const serverId = params['serverId'] || '';
  //       const environmentId = params['environmentId'] || '';
  //       const primitiveId = params['primitiveId'] || '';

  //       // Labels for the UI badges
  //       this.platformLabel = params['primitive'] || primitiveId;
  //       this.environmentLabel = params['environment'] || environmentId;

  //       if (serverId && environmentId && primitiveId) {
  //         this.currentPrimitive = primitiveId;
  //         this.fetchTableData(serverId, environmentId, primitiveId);
  //       }
        
  //     });
  // }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
    this.socketService.disconnect(); 
  }

  setupLiveTerminal() {
    this.socketService.onBackendLog((data: any) => {
      this.terminalLogs.push(data);
      
      // Keep only the last 500 logs so the browser doesn't freeze
      if (this.terminalLogs.length > 500) {
        this.terminalLogs.shift(); 
      }
      
      // Auto-scroll to the bottom of the terminal window
      setTimeout(() => {
        if (this.terminalScroll) {
          this.terminalScroll.nativeElement.scrollTop = this.terminalScroll.nativeElement.scrollHeight;
        }
      }, 50);
    });
  }
   toggleConsole() {
    this.isConsoleOpen = !this.isConsoleOpen;
  }

  clearConsole() {
    this.terminalLogs =[];
  }

  fetchTableData(serverId: string, environmentId: string, primitiveId: string, isSilent: boolean = false) {
    this.loading = true;
    this.mdmService.getTableDetails(serverId, environmentId, primitiveId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (data: TableData[]) => {
          this.tableData = (data || []).map(row => this.normalizeRow(row));

          const appSet = new Set<string>();
          this.tableData.forEach(row => { if (row.sourceApp) appSet.add(row.sourceApp); });
          this.sourceApps = Array.from(appSet).sort();
          this.loading = false;
        },
        error: (err) => {
          this.loadError = 'Failed to load table details.';
          this.loading = false;
        }
      });
  }

  private normalizeRow(row: any): TableData {
    return {
      ...row,
      // Mapping based on the new uvwCheckTablesToProcessCommandMDM logic
      tableName: row.tableName || 'Unknown',
      ServerName: row.ServerName || '',
      database: row.database || 'N/A',
      schema: row.schema || 'dbo',
      data: row.data || '', // Remarks
      targetDb: row.targetDb,
      tableDescription: row.tableDescription || '', // Technical Description
      // Ensure Date objects are created or null (to prevent 1970 bug)
      MDMLastUpdated: row.MDMLastUpdated ? new Date(row.MDMLastUpdated) : null,
      sourceLastUpdated: row.sourceLastUpdated ? new Date(row.sourceLastUpdated) : null,
      BatchDate: row.BatchDate ? new Date(row.BatchDate) : null,
      StartDate: row.StartDate ? new Date(row.StartDate) : null
    };
  }

  get filteredData(): TableData[] {
    const search = (this.searchTerm || '').toLowerCase();
    return this.tableData.filter(row => {
      const matchesSearch = !search || 
        row.tableName.toLowerCase().includes(search) || 
        row.tableDescription.toLowerCase().includes(search) || 
        row.database.toLowerCase().includes(search);
      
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

  // 🟢 Live Console Variables
  isConsoleOpen = false;
  private socket!: Socket;
  terminalLogs: { type: string, message: string, time: Date }[] =[];
  @ViewChild('terminalScroll') private terminalScroll!: ElementRef;
  
  // 4. Update the Row Highlighting
  isRowNotSynced(row: TableData): boolean {
    return !this.isSyncedForCurrent(row);
  }

 // 2. 🟢 THE NEW SYNC LOGIC
  isSyncedForCurrent(row: TableData): boolean {
    if (!row.BatchDate || !row.StartDate) return false;
    
    // Logic: Synced if BatchDate is greater than or equal to StartDate
    return new Date(row.BatchDate).getTime() >= new Date(row.StartDate).getTime();
  }

  /** --- Modals --- */
  //openAdminPanel() { this.modalService.open(AdminPanelComponent, { centered: true, size: 'xl' }); }
  openAdminPanel() { 
    // 1. Create the variable 'modalRef' by opening the modal
    const modalRef = this.modalService.open(AdminPanelComponent, { centered: true, size: 'xl' }); 
    
    // 2. Now you can safely pass the data into it
    modalRef.componentInstance.currentEnv = this.route.snapshot.queryParams['environmentId'] || 'qa';
    modalRef.componentInstance.currentServer = this.route.snapshot.queryParams['serverId'] || '';
  }
  // Inside table-details-admin.component.ts

  openPrimitiveDiv(row: TableData) { 
    const modalRef = this.modalService.open(PopComponent, { 
      centered: true, 
      size: 'xl', 
      scrollable: true 
    }); 
    
    modalRef.componentInstance.serverId = this.route.snapshot.queryParams['serverId'];
    modalRef.componentInstance.database = row.database;
    modalRef.componentInstance.schema = row.schema;
    modalRef.componentInstance.tableName = row.tableName; 
    
     
    
    // 🟢 DYNAMIC ROLE: Fetch the role from AuthService ('ADMIN' or 'USER')
    // The backend will automatically do SELECT * for ADMIN, and SELECT TOP 5 for USER
    modalRef.componentInstance.role = this.authService.getRole(); 
  }

  syncingRows: Set<string> = new Set();
  syncOneTable(row: TableData) {
    const serverId = this.route.snapshot.queryParams['serverId'];
    const envId = this.route.snapshot.queryParams['environmentId'];
    
    // Create a unique key for this row to show loading state
    const syncKey = `${row.database}-${row.schema}-${row.tableName}`;
    
    if (this.syncingRows.has(syncKey)) return; 

    this.syncingRows.add(syncKey); 

    console.log('Sync Payload:', {
      tableName: row.tableName,
      serverId: serverId,
      schema: row.schema,
      database: row.database, // Source DB
      envId: envId,
      targetDb: row.targetDb, // Target DB
      sourceServer: row.ServerName // 🟢 ADDED THIS: The Source Linked Server
    });

    // 🟢 Update the service call to pass the sourceServer
    this.mdmService.syncTable(
      row.tableName, 
      serverId, 
      row.schema,   
      row.database,  
      envId,
      row.targetDb,
      row.ServerName // 🟢 Pass the Source Server
    ).subscribe({
      next: (res) => {
        this.syncingRows.delete(syncKey);
        //alert(res.message);
        // 🟢 BEAUTIFUL SUCCESS POPUP
        this.alertService.showSuccess(
            'Sync Successful', 
            res.message || `Table <b>${row.tableName}</b> synced successfully!`
        );
        this.fetchTableData(serverId, this.environmentLabel, this.currentPrimitive);
      },
      error: (err) => {
        this.syncingRows.delete(syncKey);
        //alert("Sync Failed: " + (err.error?.error || err.message));
         // 🟢 BEAUTIFUL ERROR POPUP
        this.alertService.showError(
            'Sync Failed', 
            err.error?.error || err.message
        );
      }
    });
  }

  /**
   * Helper for the HTML template to check if a row is currently syncing
   */
  isSyncing(row: TableData): boolean {
    return this.syncingRows.has(`${row.database}-${row.schema}-${row.tableName}`);
  }

  openActionPopup(row: TableData) {
    const modalRef = this.modalService.open(TableActionPopupComponent, { 
        centered: true, 
        backdrop: 'static' 
    });
    const sid = this.route.snapshot.queryParams['mdmHost'];
console.log('Sending mdmHost:', sid); // 👈 If this is undefined, your URL is wrong.

    // 1. Pass current data to popup
    modalRef.componentInstance.tableName = row.tableName;
    modalRef.componentInstance.schema = row.schema;
    modalRef.componentInstance.database = row.database;
    modalRef.componentInstance.remarks = row.remarks;
    modalRef.componentInstance.mdmHost = sid;


    // 2. Handle the result when user clicks "Save" in the popup
    modalRef.result.then((newRemarks) => {
      if (newRemarks !== undefined) {
        
        // Prepare the payload for the DB
        const payload = {
          mdmHost: this.route.snapshot.queryParams['mdmHost'],
          environmentId: this.route.snapshot.queryParams['environmentId'],
          database: row.database,
          schema: row.schema,
          tableName: row.tableName,
          remarks: newRemarks
        };

        // 3. Call service to update the Database
        this.mdmService.updateTableRemarks(payload).subscribe({
          next: (res) => {
            // 4. Update the local UI row so the change is visible immediately
            row.remarks = newRemarks;
            alert(res.message);
          },
          error: (err) => {
            alert("Failed to save remarks: " + (err.error?.error || err.message));
          }
        });
      }
    }).catch(() => {
        // Modal dismissed (Cancel clicked)
    });
  }

  setView(mode: 'grid' | 'card') { this.viewMode = mode; }
}