import { Component, OnInit, ChangeDetectorRef, Input } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { MdmService, SystemDto, EnvironmentDto, ServerDto, SpLogData } from 'src/app/services/api.service';

@Component({
  selector: 'app-admin-panel',
  templateUrl: './admin-panel.component.html',
  styleUrls: ['./admin-panel.component.scss']
})
export class AdminPanelComponent implements OnInit {

  activeTab: 'system' | 'logs' | 'table' | 'porting' | 'scheduler' | 'add-column' = 'system';
  
  @Input() currentEnv: string = '';
  @Input() currentServer: string = '';

  // Forms
  systemForm!: FormGroup;
  dbForm!: FormGroup;
  tableForm!: FormGroup;
  addColumnForm!: FormGroup;
  jobForm!: FormGroup;

  // Data Sources
  systemsList: SystemDto[] = [];
  environments: EnvironmentDto[] = [];
  servers: ServerDto[] = [];
  databases: string[] = []; 
  tablesList: any[] = []; 
  logsList: SpLogData[] = [];
  jobsList: any[] = [];

  // UI States
  isLoading = false;
  isFetchingDropdowns = false;
  isLoadingLogs = false;

  // Porting State
  portSourceServer: string = '';
  portTargetServer: string = '';
  portDatabaseName: string = 'MDM_Data';
  portingServers: ServerDto[] = [];
  isSingleTablePort: boolean = false;
  portSchemaName: string = 'dbo';
  portTableName: string = '';
  isPorting = false;

  tablePage: number = 1;
  tableTotalPages: number = 1;
  tableSearchTerm: string = '';
  tableSearchTimer: any;

  dataTypes: string[] = ['INT', 'VARCHAR', 'NVARCHAR', 'CHAR', 'BIT', 'DATE', 'DATETIME', 'DECIMAL'];

  constructor(
    public activeModal: NgbActiveModal,
    private fb: FormBuilder,
    private mdmService: MdmService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit() {
    this.initForms();
    this.loadSystemsList();
    
    // Load all servers initially for the Porting tab
    this.mdmService.getServers('', '').subscribe(data => {
      this.portingServers = data;
      this.cdr.markForCheck(); 
    }); 
  }

  initForms() {
    this.systemForm = this.fb.group({
      name: ['', Validators.required],
      environmentName: [null, Validators.required],
      serverName: ['', Validators.required]
    });

    this.dbForm = this.fb.group({
      systemId: [null, Validators.required],
      environmentId: [null, Validators.required],
      serverId: [null, Validators.required],
      databaseName: ['', [Validators.required, Validators.minLength(3)]]
    });

    this.tableForm = this.fb.group({
      systemId: [null, Validators.required],
      environmentId: [null, Validators.required],
      serverId: [null, Validators.required],
      //database: [null, Validators.required],
      tableName: ['', Validators.required],
      schema: ['dbo', Validators.required],
      description: [''],
      // targetSystemId: [null, Validators.required],
      // targetEnvironmentId: [null, Validators.required],
      // targetServerId: [null, Validators.required],
      targetDatabase: [null, Validators.required],

      // SOURCE: Where the data is coming from (Linked Server context)
      sourceServerId: [null, Validators.required], // Maps to @SourceLinkedServer
      sourceDatabase: [null, Validators.required], // Maps to @SourceDB
    });

    this.jobForm = this.fb.group({
      jobName: ['', Validators.required],
      environment: ['qa', Validators.required],
      cronExpression: ['0 * * * *', Validators.required]
    });

    this.addColumnForm = this.fb.group({
      systemId: [null, Validators.required],
      environmentId: [null, Validators.required],
      serverId: [null, Validators.required],
      database: [null, Validators.required],
      schema: ['dbo', Validators.required],
      tableName: ['', Validators.required],
      columnName: ['', Validators.required],
      dataType: ['VARCHAR', Validators.required],
      length: ['50'],
      defaultValue: [''],
      isNullable: [true],
      isPk: [false]
    });
  }

  switchTab(tab: any) {
    this.activeTab = tab;
    
    // 🟢 Reset dropdowns when switching tabs so old data doesn't show
    this.environments = [];
    this.servers = [];
    this.databases = [];
    this.tablesList = [];

    if (tab === 'logs') this.loadLogs();
    if (tab === 'scheduler') this.loadJobs();
  }

  loadSystemsList() {
    this.mdmService.getSystems().subscribe(data => {
      this.systemsList = data;
      this.cdr.markForCheck();
    });
  }


  /* =========================================
     CASCADING DROPDOWN LOGIC (FIXED)
     ========================================= */

  onSystemSelect(form: FormGroup) {
    // 🟢 FIX: Check both possible names depending on which tab is active
    const sysId = form.get('systemId')?.value 
    //|| form.get('targetSystemId')?.value;
    
    this.environments = [];
    this.servers = [];
    this.databases =[];
    
    // Clear dependent fields safely
    if(form.contains('environmentId')) form.get('environmentId')?.reset();
    //if(form.contains('targetEnvironmentId')) form.get('targetEnvironmentId')?.reset();
    if(form.contains('serverId')) form.get('serverId')?.reset();
    //if(form.contains('targetServerId')) form.get('targetServerId')?.reset();

    if (sysId) {
      this.isFetchingDropdowns = true;
      this.mdmService.getEnvironments(sysId).subscribe(data => {
        this.environments = data;
        this.isFetchingDropdowns = false;
        this.cdr.markForCheck();
      });
    }
  }

  onEnvSelect(form: FormGroup) {
    // 🟢 FIX: Check both possible names
    const sysId = form.get('systemId')?.value || form.get('targetSystemId')?.value;
    const envId = form.get('environmentId')?.value || form.get('targetEnvironmentId')?.value;
    
    this.servers =[];
    this.databases =[];
    
    if(form.contains('serverId')) form.get('serverId')?.reset();
    if(form.contains('targetServerId')) form.get('targetServerId')?.reset();

    if (sysId && envId) {
      this.isFetchingDropdowns = true;
      this.mdmService.getServers(sysId, envId).subscribe(data => {
        this.servers = data;
        this.isFetchingDropdowns = false;
        this.cdr.markForCheck();
      });
    }
  }

  onServerSelectForAddColumn(form: FormGroup) {
    // 🟢 FIX: Check both possible names
    const serverId = form.get('serverId')?.value || form.get('targetServerId')?.value;
    
    this.databases =[];
    
    //if(form.contains('database')) form.get('database')?.reset('');
    if(form.contains('targetDatabase')) form.get('targetDatabase')?.reset('');
    
    this.tablesList =[];
    if(form.contains('tableName')) form.get('tableName')?.reset('');

    if (serverId) {
      console.log("Fetching databases for server:", serverId);
      this.isFetchingDropdowns = true;
      
      this.mdmService.getDatabasesForServer(serverId, '', '').subscribe({
        next: (data: any[]) => {
          console.log("Databases received:", data);
          this.databases = data.map(d => d.name || d); 
          this.isFetchingDropdowns = false;
          this.cdr.markForCheck();
        },
        error: (err) => {
          console.error('Error fetching databases:', err);
          this.isFetchingDropdowns = false;
          this.cdr.markForCheck();
        }
      });
    }
  }

  // 🟢 Fetch logic
  fetchPaginatedTables() {
    const serverId = this.addColumnForm.get('serverId')?.value;
    const database = this.addColumnForm.get('database')?.value;
    if (!serverId || !database) return;

    this.isFetchingDropdowns = true;
    
    this.mdmService.getTablesForDatabase(serverId, database, this.tableSearchTerm, this.tablePage).subscribe({
      next: (res: any) => {
        this.tablesList = res.data; // The 100 tables
        this.tableTotalPages = res.totalPages; // Total pages available
        this.isFetchingDropdowns = false;
        this.cdr.markForCheck();
      },
      error: (err) => {
        console.error('Failed to load tables', err);
        this.isFetchingDropdowns = false;
        this.cdr.markForCheck();
      }
    });
  }

  // 🟢 Handle User Typing (Search)
  onTableSearch(event: any) {
    this.tableSearchTerm = event.target.value;
    this.tablePage = 1; // Reset to page 1 on new search
    
    clearTimeout(this.tableSearchTimer);
    this.tableSearchTimer = setTimeout(() => {
      this.fetchPaginatedTables();
    }, 300); // 300ms debounce
  }

  // 🟢 NEW: Auto-fill schema when a table is selected
  onTableChange(event: any) {
    const selectedTableName = event.target.value;
    
    // Find the selected table in our loaded list
    const matchedTable = this.tablesList.find(t => t.tableName === selectedTableName);
    
    if (matchedTable) {
      // Automatically update the schema input box!
      this.addColumnForm.patchValue({
        schema: matchedTable.schemaName
      });
    }
  }

  // 🟢 Handle Next Page
  nextTablePage() {
    if (this.tablePage < this.tableTotalPages) {
      this.tablePage++;
      this.fetchPaginatedTables();
    }
  }

  // 🟢 Handle Previous Page
  prevTablePage() {
    if (this.tablePage > 1) {
      this.tablePage--;
      this.fetchPaginatedTables();
    }
  }
  
  onDatabaseSelectForAddColumn(form: FormGroup) {
    const serverId = form.get('serverId')?.value;
    const database = form.get('database')?.value;
    this.tablesList = [];
    form.get('tableName')?.reset('');
     this.tablePage = 1;
    this.tableSearchTerm = '';
    if (serverId && database) {
      this.fetchPaginatedTables();
    }
    // if (serverId && database) {
    //   this.isFetchingDropdowns = true;
    //   this.mdmService.getTablesForDatabase(serverId, database).subscribe({
    //     next: (data: any[]) => {
    //       this.tablesList = data;
    //       this.isFetchingDropdowns = false;
    //       this.cdr.markForCheck();
    //     },
    //     error: (err) => {
    //       console.error('Failed to load tables', err);
    //       this.isFetchingDropdowns = false;
    //       this.cdr.markForCheck();
    //     }
    //   });
    // }
  }

  /* =========================================
     ACTION HANDLERS
     ========================================= */

  createSystem() {
    if (this.systemForm.invalid) return;
    this.isLoading = true;
    this.mdmService.createSystem(this.systemForm.value).subscribe({
      next: (res) => {
        this.isLoading = false;
        alert(`System '${res.name}' created successfully.`);
        this.loadSystemsList();
        this.systemForm.reset();
        this.cdr.markForCheck();
      },
      error: () => { this.isLoading = false; alert('Failed to create system.'); }
    });
  }

  deleteSystem(id: string) {
    if (!confirm('Are you sure you want to delete this system?')) return;
    this.mdmService.deleteSystems([id]).subscribe({
      next: () => {
        this.systemsList = this.systemsList.filter(s => s.id !== id);
        this.cdr.markForCheck();
      },
      error: () => alert('Failed to delete system.')
    });
  }

  submitAddColumn() {
    if (this.addColumnForm.invalid) return;
    this.isLoading = true;
    this.mdmService.addColumnToTable(this.addColumnForm.value).subscribe({
      next: (res) => {
        this.isLoading = false;
        alert(res.message);
        this.addColumnForm.patchValue({ columnName: '', defaultValue: '', isPk: false });
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.isLoading = false;
        alert('Failed to add column: ' + (err.error?.error || err.message));
        this.cdr.markForCheck();
      }
    });
  }

  loadLogs() {
    this.isLoadingLogs = true;
    this.mdmService.getSpLogs(this.currentEnv, this.currentServer).subscribe({
      next: (data) => {
        this.logsList = data || [];
        this.isLoadingLogs = false;
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.isLoadingLogs = false;
        this.cdr.markForCheck();
      }
    });
  }

  // TAB 3: Create Table
  createTable() {
    if (this.tableForm.invalid) {
      alert("Please fill all required fields.");
      return;
    }
    this.isLoading = true;

    const val = this.tableForm.value;

    // Prepare payload to match your Node.js API logic
    const payload = {
      // 🟢 FIX: Use 'serverId' from the form
      serverId: val.serverId, 
      
      // SP Parameters
      SourceLinkedServer: val.sourceServerId, 
      SourceDB: val.sourceDatabase,
      TargetDB: val.targetDatabase,
      SourceSchema: val.schema,
      TableName: val.tableName,
      TableDescription: val.description
    };

    console.log('Sending payload:', payload);

    this.mdmService.createTableAutomated(payload).subscribe({
      next: (res) => {
        this.isLoading = false;
        alert(res.message);
        this.tableForm.patchValue({ tableName: '', description: '' });
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.isLoading = false;
        alert('Error: ' + (err.error?.error || err.message));
        this.cdr.markForCheck();
      }
    });
  }

  runStructurePorting() {
    if (!this.portSourceServer || !this.portTargetServer) {
      alert("Please select both Source and Target servers.");
      return;
    }
    if (this.portSourceServer === this.portTargetServer) {
      alert("Source and Target servers cannot be the same.");
      return;
    }
    this.isPorting = true;
    const payload = {
      sourceServer: this.portSourceServer,
      targetServer: this.portTargetServer,
      databaseName: this.portDatabaseName,
      tableName: this.isSingleTablePort ? this.portTableName : null,
      schema: this.isSingleTablePort ? this.portSchemaName : null
    };
    this.mdmService.portStructure(payload).subscribe({
      next: (res) => { this.isPorting = false; alert(res.message); },
      error: (err) => { this.isPorting = false; alert("Porting Failed"); }
    });
  }

  loadJobs() {
    this.mdmService.getJobs().subscribe(data => {
      this.jobsList = data;
      this.cdr.markForCheck();
    });
  }

  createJob() {
    if (this.jobForm.invalid) return;
    this.mdmService.createJob(this.jobForm.value).subscribe(() => {
      this.loadJobs();
      this.jobForm.reset({ environment: 'qa', cronExpression: '0 * * * *' });
      alert('Job Scheduled!');
    });
  }

  toggleJob(job: any) {
    const newStatus = !job.IsActive;
    this.mdmService.toggleJob(job.JobID, newStatus, job.CronExpression, job.Environment).subscribe(() => {
      job.IsActive = newStatus;
      this.cdr.markForCheck();
    });
  }

  deleteJob(id: number) {
    if(confirm('Delete this scheduled job?')) {
      this.mdmService.deleteJob(id).subscribe(() => this.loadJobs());
    }
  }

  close() {
    this.activeModal.dismiss();
  }
}