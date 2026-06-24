// import { ChangeDetectionStrategy, Component, OnInit } from "@angular/core";
// import { FormBuilder, FormGroup, Validators } from '@angular/forms';
// import { Router, ActivatedRoute } from '@angular/router';
// import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
// import { SystemPopupComponent } from "../../system-popup/system-popup.component";
// import { SelectionService } from "src/app/services/selection.service";
// import { MdmService } from "src/app/services/api.service";

// interface Primitive {
//   name: string;
//   status: 'active' | 'soon';
// }

// @Component({
//   selector: 'app-dashboard',
//   templateUrl: './dashboard.component.html',
//   styleUrls: ['./dashboard.component.scss'],
//   changeDetection: ChangeDetectionStrategy.OnPush,
//   standalone: false
// })
// export class DashboardComponent implements OnInit {

//   mdmForm!: FormGroup;

//   // Active primitive button (e.g., 'ERPLN' or 'IEMQS')
//   activePrimitive: string = '';

//   // Selected environment
//   selectedEnvironment: string = '';

//   // Dynamic server list (for selected primitive + environment)
//   servers: string[] = [];

//   // Selected server (from form)
//   selectedServer: string = '';

//   // For adding and deleting servers (for current primitive+env)
//   selectedServersToDelete: string[] = [];
//   newServerName: string = '';

//   // Systems (primitives) and environments
//   systems: string[] = [];
//   environments: string[] = [];

//   loadingSystems = false;
//   loadingEnvironments = false;
//   loadingServers = false;

//   constructor(
//     public router: Router,
//     private modalService: NgbModal,
//     private fb: FormBuilder,
//     private route: ActivatedRoute,
//     private selectionService: SelectionService,
//     private mdmService: MdmService
//   ) {
//     this.mdmForm = this.fb.group({
//       environment: [{ value: '', disabled: true }, Validators.required],
//       server: [{ value: '', disabled: true }, Validators.required],
//       newServername: [''],
//     });
//   }

//   ngOnInit() {
//     // Load systems (primitives) from service
//     this.loadingSystems = true;
//     this.mdmService.getSystems().subscribe({
//       next: (data) => this.systems = data,
//       error: () => console.error('Failed to load systems'),
//       complete: () => this.loadingSystems = false
//     });

//     // Read query params from navigation
//     this.route.queryParams.subscribe(params => {
//       this.selectedEnvironment = params['environment'] || '';
//       this.selectedServer = params['server'] || '';
//       this.activePrimitive = params['primitive'] || '';

//       // Pre-fill form if params exist
//       this.mdmForm.patchValue({
//         environment: this.selectedEnvironment,
//         server: this.selectedServer
//       });

//       // If primitive + environment came from URL, load environments and servers
//       if (this.activePrimitive) {
//         this.loadEnvironmentsForPrimitive(this.activePrimitive, !!this.selectedEnvironment);
//       }
//       if (this.selectedEnvironment && this.activePrimitive) {
//         this.loadServersForSelection();
//       }
//     });
//   }

//   openaddSystem() {
//     this.modalService.open(SystemPopupComponent, {
//       centered: true,
//       size: 'xl'
//     });
//   }

//   /** =========================
//    *  SERVER MANAGEMENT METHODS
//    *  ========================= */

//   // Add new server dynamically to current list
//   addServer() {
//     this.newServerName = this.mdmForm.get('newServername')?.value;
//     if (this.newServerName && this.newServerName.trim() && !this.servers.includes(this.newServerName.trim())) {
//       this.servers.push(this.newServerName.trim());
//       this.newServerName = '';
//     }
//   }

//   // Primitive button click
//   setActivePrimitive(primitive: string) {
//     this.activePrimitive = primitive;

//     // Reset form controls dependent on primitive
//     this.mdmForm.get('environment')?.reset();
//     this.mdmForm.get('server')?.reset();
//     this.mdmForm.get('environment')?.disable();
//     this.mdmForm.get('server')?.disable();

//     this.selectedEnvironment = '';
//     this.selectedServer = '';
//     this.environments = [];
//     this.servers = [];

//     // Load environments for selected primitive
//     this.loadEnvironmentsForPrimitive(this.activePrimitive, false);
//   }

//   private loadEnvironmentsForPrimitive(primitive: string, keepSelectedEnv: boolean) {
//     this.loadingEnvironments = true;
//     this.mdmService.getEnvironments(primitive).subscribe({
//       next: (data) => {
//         this.environments = data;
//         this.mdmForm.get('environment')?.enable();

//         // If there was an environment from URL, keep it if present in list
//         if (keepSelectedEnv && this.selectedEnvironment && this.environments.includes(this.selectedEnvironment)) {
//           this.mdmForm.get('environment')?.setValue(this.selectedEnvironment);
//         }
//       },
//       error: () => console.error('Failed to load environments'),
//       complete: () => this.loadingEnvironments = false
//     });
//   }

//   // Toggle server selection for deletion
//   toggleServerSelection(server: string) {
//     if (this.selectedServersToDelete.includes(server)) {
//       this.selectedServersToDelete = this.selectedServersToDelete.filter(s => s !== server);
//     } else {
//       this.selectedServersToDelete.push(server);
//     }
//   }

//   // Confirm and delete servers (client-side only)
//   confirmDelete() {
//     if (this.selectedServersToDelete.length === 0) {
//       alert('Please select at least one server to delete.');
//       return;
//     }

//     if (confirm(`Are you sure you want to delete: ${this.selectedServersToDelete.join(', ')}?`)) {
//       this.servers = this.servers.filter(s => !this.selectedServersToDelete.includes(s));
//       this.selectedServersToDelete = [];
//     }
//   }

//   /** =========================
//    *  FORM HANDLERS
//    *  ========================= */

//   // Handle environment selection
//   onEnvironmentChange() {
//     this.selectedEnvironment = this.mdmForm.get('environment')?.value;

//     if (this.selectedEnvironment && this.activePrimitive) {
//       this.loadServersForSelection();
//     } else {
//       this.servers = [];
//       this.mdmForm.get('server')?.disable();
//       this.mdmForm.get('server')?.reset();
//       this.selectedServer = '';
//     }
//   }

//   private loadServersForSelection() {
//     this.loadingServers = true;
//     this.mdmService.getServers(this.activePrimitive, this.selectedEnvironment).subscribe({
//       next: (data) => {
//         this.servers = data;
//         this.mdmForm.get('server')?.enable();

//         // If server came from URL and still exists, keep it
//         if (this.selectedServer && this.servers.includes(this.selectedServer)) {
//           this.mdmForm.get('server')?.setValue(this.selectedServer);
//         }
//       },
//       error: () => console.error('Failed to load servers'),
//       complete: () => this.loadingServers = false
//     });
//   }

//   // Handle server selection
//   onServerChange() {
//     this.selectedServer = this.mdmForm.get('server')?.value;
//   }

//   // Check if "Get MDM Details" should be enabled
//   isGetDetailsEnabled(): boolean {
//     return this.mdmForm.valid && !!this.activePrimitive;
//   }

//   // Action for "Get MDM Details" button
//   getMdmDetails() {
//     const { environment, server } = this.mdmForm.value;
//     console.log(
//       'Getting MDM Details for - Primitive:',
//       this.activePrimitive,
//       'Environment:',
//       environment,
//       'Server:',
//       server
//     );

//     this.selectionService.updateSelection(this.activePrimitive, environment, server);

//     this.router.navigate(['/admin/app-details'], {
//       queryParams: {
//         environment,
//         server,
//         primitive: this.activePrimitive
//       }
//     });
//   }
// }






// import { ChangeDetectionStrategy, Component, OnInit } from "@angular/core";
// import { FormBuilder, FormGroup, Validators } from '@angular/forms';
// import { Router, ActivatedRoute } from '@angular/router';
// import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
// import { SystemPopupComponent } from "../../system-popup/system-popup.component";
// import { SelectionService } from "src/app/services/selection.service";
// import { MdmService } from "src/app/services/api.service";

// @Component({
//   selector: 'app-dashboard',
//   templateUrl: './dashboard.component.html',
//   styleUrls: ['./dashboard.component.scss'],
//   changeDetection: ChangeDetectionStrategy.OnPush,
//   standalone: false
// })
// export class DashboardComponent implements OnInit {

//   // Reactive form
//   mdmForm!: FormGroup;

//   // Active primitive/system
//   activePrimitive: string = '';

//   // Selected environment & server
//   selectedEnvironment: string = '';
//   selectedServer: string = '';

//   // Dynamic data from service
//   systems: string[] = [];
//   environments: string[] = [];
//   servers: string[] = [];

//   // Admin-only fields for server management
//   selectedServersToDelete: string[] = [];
//   newServerName: string = '';

//   // Loaders
//   loadingSystems = false;
//   loadingEnvironments = false;
//   loadingServers = false;

//   constructor(
//     public router: Router,
//     private modalService: NgbModal,
//     private fb: FormBuilder,
//     private route: ActivatedRoute,
//     private selectionService: SelectionService,
//     private mdmService: MdmService
//   ) {}

//   ngOnInit() {
//     // Read query params (primitive/environment/server) for deep link or back-nav
//     this.route.queryParams.subscribe(params => {
//       this.selectedEnvironment = params['environment'] || '';
//       this.selectedServer = params['server'] || '';
//       this.activePrimitive = params['primitive'] || '';

//       // Build form based on params
//       this.createAndManageForm();

//       // Load primitives/systems
//       this.loadSystems();

//       // If primitive is present from URL, load environments
//       if (this.activePrimitive) {
//         this.loadEnvironmentsForPrimitive(this.activePrimitive, !!this.selectedEnvironment);
//       }

//       // If env + primitive from URL, load servers
//       if (this.activePrimitive && this.selectedEnvironment) {
//         this.loadServersForSelection();
//       }
//     });
//   }

//   /** =========================
//    *  FORM INITIALIZATION
//    *  ========================= */
//   private createAndManageForm() {
//     this.mdmForm = this.fb.group({
//       environment: [{ value: this.selectedEnvironment, disabled: !this.activePrimitive }, Validators.required],
//       server: [{ value: this.selectedServer, disabled: !this.selectedEnvironment }, Validators.required],
//       // Keep admin-only field untouched
//       newServername: [''],
//     });
//   }

//   /** =========================
//    *  DATA LOADERS
//    *  ========================= */
//   private loadSystems() {
//     this.loadingSystems = true;
//     this.mdmService.getSystems().subscribe({
//       next: (data) => {
//         this.systems = data;
//         // If active primitive is no longer available, clear it
//         if (this.activePrimitive && !this.systems.includes(this.activePrimitive)) {
//           this.activePrimitive = '';

//         }
        
//       if (!this.activePrimitive && this.systems.length > 0) {
//         const defaultPrimitive = this.systems[0];
//         this.setActivePrimitive(defaultPrimitive); // will reset env/server and load environments

//           // Disable dependent controls
//           this.mdmForm.get('environment')?.disable();
//           this.mdmForm.get('server')?.disable();
//         }
//       },
//       error: () => console.error('Failed to load systems'),
//       complete: () => this.loadingSystems = false
//     });
//   }

//   private loadEnvironmentsForPrimitive(primitive: string, keepSelectedEnv: boolean) {
//     this.loadingEnvironments = true;

//     // Reset dependent state & disable while loading
//     this.mdmForm.get('environment')?.disable();
//     this.mdmForm.get('server')?.disable();
//     this.environments = [];
//     this.servers = [];

//     this.mdmService.getEnvironments(primitive).subscribe({
//       next: (data) => {
//         this.environments = data;
//         this.mdmForm.get('environment')?.enable();

//         // Preserve environment from URL if it exists in fetched list
//         if (keepSelectedEnv && this.selectedEnvironment && this.environments.includes(this.selectedEnvironment)) {
//           this.mdmForm.get('environment')?.setValue(this.selectedEnvironment);
//         } else {
//           this.selectedEnvironment = '';
//           this.mdmForm.get('environment')?.setValue('');
//         }
//       },
//       error: () => console.error('Failed to load environments'),
//       complete: () => this.loadingEnvironments = false
//     });
//   }

//   private loadServersForSelection() {
//     this.loadingServers = true;

//     // Reset & disable while loading
//     this.mdmForm.get('server')?.disable();
//     this.servers = [];

//     this.mdmService.getServers(this.activePrimitive, this.selectedEnvironment).subscribe({
//       next: (data) => {
//         this.servers = data;
//         this.mdmForm.get('server')?.enable();

//         // Preserve server from URL if it exists
//         if (this.selectedServer && this.servers.includes(this.selectedServer)) {
//           this.mdmForm.get('server')?.setValue(this.selectedServer);
//         } else {
//           this.selectedServer = '';
//           this.mdmForm.get('server')?.setValue('');
//         }
//       },
//       error: () => console.error('Failed to load servers'),
//       complete: () => this.loadingServers = false
//     });
//   }

//   /** =========================
//    *  ADMIN-ONLY POPUP
//    *  ========================= */
//   openaddSystem() {
//     this.modalService.open(SystemPopupComponent, {
//       centered: true,
//       size: 'xl'
//     });
//   }

//   /** =========================
//    *  SERVER MANAGEMENT (ADMIN-ONLY)
//    *  ========================= */
//   addServer() {
//     // Keep using existing admin form field name `newServername`
//     this.newServerName = this.mdmForm.get('newServername')?.value;
//     if (this.newServerName && this.newServerName.trim() && !this.servers.includes(this.newServerName.trim())) {
//       this.servers.push(this.newServerName.trim());
//       this.newServerName = '';
//       // (Optional) Clear text box on UI
//       this.mdmForm.get('newServername')?.setValue('');
//     }
//   }

//   toggleServerSelection(server: string) {
//     if (this.selectedServersToDelete.includes(server)) {
//       this.selectedServersToDelete = this.selectedServersToDelete.filter(s => s !== server);
//     } else {
//       this.selectedServersToDelete.push(server);
//     }
//   }

//   confirmDelete() {
//     if (this.selectedServersToDelete.length === 0) {
//       alert('Please select at least one server to delete.');
//       return;
//     }

//     if (confirm(`Are you sure you want to delete: ${this.selectedServersToDelete.join(', ')}?`)) {
//       this.servers = this.servers.filter(s => !this.selectedServersToDelete.includes(s));
//       this.selectedServersToDelete = [];
//     }
//   }

//   /** =========================
//    *  FORM HANDLERS
//    *  ========================= */
//   setActivePrimitive(primitive: string) {
//     this.activePrimitive = primitive;

//     // Reset dependent selections
//     this.selectedEnvironment = '';
//     this.selectedServer = '';
//     this.mdmForm.get('environment')?.reset('');
//     this.mdmForm.get('server')?.reset('');
//     this.mdmForm.get('server')?.disable();

//     // Load environments for selected primitive
//     this.loadEnvironmentsForPrimitive(this.activePrimitive, false);
//   }

//   onEnvironmentChange() {
//     this.selectedEnvironment = this.mdmForm.get('environment')?.value;

//     if (this.selectedEnvironment && this.activePrimitive) {
//       this.loadServersForSelection();
//     } else {
//       this.servers = [];
//       this.selectedServer = '';
//       this.mdmForm.get('server')?.disable();
//       this.mdmForm.get('server')?.reset('');
//     }
//   }

//   onServerChange() {
//     this.selectedServer = this.mdmForm.get('server')?.value;
//   }

//   // Enable only when primitive + environment + server are valid
//   isGetDetailsEnabled(): boolean {
//     return !!this.activePrimitive && !!this.selectedEnvironment && !!this.selectedServer && this.mdmForm.valid;
//   }
  
//   // Navigate to admin details & publish selection
//   getMdmDetails() {
//     const { environment, server } = this.mdmForm.value;

//     // Keep admin-only selection propagation
//     this.selectionService.updateSelection(this.activePrimitive, environment, server);

//     this.router.navigate(['/admin/app-details'], {
//       queryParams: {
//         environment,
//         server,
//         primitive: this.activePrimitive
//       }
//     });
//   }
// }




// import { ChangeDetectionStrategy,ChangeDetectorRef, Component, OnInit } from "@angular/core";
// import { FormBuilder, FormGroup, Validators } from '@angular/forms';
// import { Router, ActivatedRoute } from '@angular/router';
// import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
// import { SystemPopupComponent } from "../system-popup/system-popup.component";
// import { DeleteSystemsPopupComponent } from "../delete-systems-popup/delete-systems-popup.component";
// import { SelectionService } from "src/app/services/selection.service";
// import { MdmService, SystemDto, EnvironmentDto, ServerDto } from "src/app/services/api.service";

// @Component({
//   selector: 'app-dashboard',
//   templateUrl: './dashboard.component.html',
//   styleUrls: ['./dashboard.component.scss'],
//   changeDetection: ChangeDetectionStrategy.OnPush,
//   standalone: false
// })
// export class DashboardComponent implements OnInit {

//   mdmForm!: FormGroup;

//   // Active selections (IDs)
//   activePrimitiveId: string = '';
//   selectedEnvironmentId: string = '';
//   selectedServerId: string = '';

//   // Dynamic data from API
//   systems: SystemDto[] = [];
//   environments: EnvironmentDto[] = [];
//   servers: ServerDto[] = [];
//   trackById(_: number, item: { id: string }) { return item.id; }

//   // Admin-only fields
//   selectedServersToDelete: string[] = [];
//   newServerName: string = '';

//   // Loaders
//   loadingSystems = false;
//   loadingEnvironments = false;
//   loadingServers = false;

//   // Backward compatibility for query params
//   private _primNameFromQuery = '';
//   private _envNameFromQuery = '';
//   private _srvNameFromQuery = '';

//   constructor(
//     public router: Router,
//     private modalService: NgbModal,
//     private fb: FormBuilder,
//     private route: ActivatedRoute,
//     private selectionService: SelectionService,
//     private mdmService: MdmService,
//     private cdr: ChangeDetectorRef
//   ) {}

//   ngOnInit() {
//     this.route.queryParams.subscribe(params => {
//       this.activePrimitiveId = params['primitiveId'] || '';
//       this.selectedEnvironmentId = params['environmentId'] || '';
//       this.selectedServerId = params['serverId'] || '';

//       this._primNameFromQuery = params['primitive'] || '';
//       this._envNameFromQuery = params['environment'] || '';
//       this._srvNameFromQuery = params['server'] || '';

//       this.createForm();
//       this.loadSystems();
//     });
//   }

//   private createForm() {
//     this.mdmForm = this.fb.group({
//       environment: [{ value: this.selectedEnvironmentId, disabled: !this.activePrimitiveId }, Validators.required],
//       server: [{ value: this.selectedServerId, disabled: !this.selectedEnvironmentId }, Validators.required],
//       newServername: [''],
//     });
//   }

//   /** =========================
//    *  DATA LOADERS
//    *  ========================= */
//   private loadSystems() {
//     this.loadingSystems = true;
//     this.mdmService.getSystems().subscribe({
//       next: (data) => {
//         this.systems = data;

//         if (!this.activePrimitiveId && this._primNameFromQuery) {
//           const sys = this.systems.find(s => s.name === this._primNameFromQuery);
//           if (sys) this.activePrimitiveId = sys.id;
//         }

//         if (this.activePrimitiveId && !this.systems.some(s => s.id === this.activePrimitiveId)) {
//           this.activePrimitiveId = '';
//         }

//         if (!this.activePrimitiveId && this.systems.length > 0) {
//           this.setActivePrimitive(this.systems[0].id);
//         } else if (this.activePrimitiveId) {
//           this.loadEnvironmentsForPrimitive(this.activePrimitiveId, !!(this.selectedEnvironmentId || this._envNameFromQuery));
//         }
//       },
//       error: () => console.error('Failed to load systems'),
//       complete: () => this.loadingSystems = false
//     });
//   }

//   private loadEnvironmentsForPrimitive(systemId: string, keepSelectedEnv: boolean) {
//     this.loadingEnvironments = true;
//     this.mdmForm.get('environment')?.disable();
//     this.mdmForm.get('server')?.disable();
//     this.environments = [];
//     this.servers = [];
//     this.selectedServersToDelete = [];

//     this.mdmService.getEnvironments(systemId).subscribe({
//       next: (data) => {
//         this.environments = data;
//         this.mdmForm.get('environment')?.enable();

//         if (!this.selectedEnvironmentId && this._envNameFromQuery) {
//           const env = this.environments.find(e => e.name === this._envNameFromQuery);
//           if (env) this.selectedEnvironmentId = env.id;
//         }

//         if (keepSelectedEnv && this.selectedEnvironmentId && this.environments.some(e => e.id === this.selectedEnvironmentId)) {
//           this.mdmForm.get('environment')?.setValue(this.selectedEnvironmentId);
//           this.loadServersForSelection();
//         } else {
//           this.selectedEnvironmentId = '';
//           this.mdmForm.get('environment')?.setValue('');
//         }
//       },
//       error: () => console.error('Failed to load environments'),
//       complete: () => this.loadingEnvironments = false
//     });
//   }

//   private loadServersForSelection() {
//     this.loadingServers = true;
//     this.mdmForm.get('server')?.disable();
//     this.servers = [];

//     this.mdmService.getServers(this.activePrimitiveId, this.selectedEnvironmentId).subscribe({
//       next: (data) => {
//         this.servers = data;
//         this.mdmForm.get('server')?.enable();

//         if (!this.selectedServerId && this._srvNameFromQuery) {
//           const srv = this.servers.find(s => s.name === this._srvNameFromQuery);
//           if (srv) this.selectedServerId = srv.id;
//         }

//         if (this.selectedServerId && this.servers.some(s => s.id === this.selectedServerId)) {
//           this.mdmForm.get('server')?.setValue(this.selectedServerId);
//         } else {
//           this.selectedServerId = '';
//           this.mdmForm.get('server')?.setValue('');
//         }
//       },
//       error: () => console.error('Failed to load servers'),
//       complete: () => this.loadingServers = false
//     });
//   }

//   /** =========================
//    *  ADMIN-ONLY POPUP
//    *  ========================= */
//   openaddSystem() {
    
// const modalRef = this.modalService.open(SystemPopupComponent, {
//     centered: true,
//     size: 'lg'

//     });

  
// modalRef.result.then((created) => {
//     // If dismissed, created will be undefined
//     if (!created) return;

//     // Append to systems immutably
//     this.systems = [...this.systems, created];

//     // Focus the newly created system tab
//     this.setActivePrimitive(created.id);

//     // Mark for check if using OnPush
//     this.cdr.markForCheck();
//   }).catch(() => {
//     // modal dismissed
//   });
// }



// openDeleteSystems() {
//   const ref = this.modalService.open(DeleteSystemsPopupComponent, {
//     centered: true,
//     size: 'lg',
//     backdrop: 'static'
//   });

//   ref.componentInstance.systems = this.systems ?? [];

//   ref.result
//     .then((ids: string[] | undefined) => {
//       if (!ids?.length) return;

//       this.mdmService.deleteSystems(ids).subscribe({
//         next: (res) => {
//           const deleted = new Set(res?.deleted ?? ids);
//           this.systems = this.systems.filter(s => !deleted.has(s.id));

//           // Adjust active tab if the current one got deleted
//           if (this.activePrimitiveId && deleted.has(this.activePrimitiveId)) {
//             const first = this.systems[0]?.id ?? '';
//             if (first) this.setActivePrimitive(first);
//             else {
//               this.activePrimitiveId = '';
//               this.selectedEnvironmentId = '';
//               this.selectedServerId = '';
//               this.mdmForm.get('environment')?.disable();
//               this.mdmForm.get('server')?.disable();
//             }
//           }
//         },
//         error: () => alert('Failed to delete systems. Please try again.')
//       });
//     })
//     .catch(() => {});
// }




//   /** =========================
//    *  SERVER MANAGEMENT
//    *  ========================= */
//   addServer() {
//     this.newServerName = this.mdmForm.get('newServername')?.value;
//     const name = (this.newServerName || '').trim();

//     if (name && !this.servers.some(s => s.name === name)) {
//       this.servers.push({ id: `local:${name}`, name });
//       this.newServerName = '';
//       this.mdmForm.get('newServername')?.setValue('');
//     }
//   }

//   toggleServerSelection(serverName: string) {
//     if (this.selectedServersToDelete.includes(serverName)) {
//       this.selectedServersToDelete = this.selectedServersToDelete.filter(s => s !== serverName);
//     } else {
//       this.selectedServersToDelete.push(serverName);
//     }
//   }

//   confirmDelete() {
//     if (this.selectedServersToDelete.length === 0) {
//       alert('Please select at least one server to delete.');
//       return;
//     }

//     if (confirm(`Are you sure you want to delete: ${this.selectedServersToDelete.join(', ')}?`)) {
//       this.servers = this.servers.filter(s => !this.selectedServersToDelete.includes(s.name));

//       if (this.selectedServerId && !this.servers.some(s => s.id === this.selectedServerId)) {
//         this.mdmForm.get('server')?.reset('');
//         this.selectedServerId = '';
//       }

//       this.selectedServersToDelete = [];
//     }
//   }

//   /** =========================
//    *  FORM HANDLERS
//    *  ========================= */
//   setActivePrimitive(systemId: string) {
//     this.activePrimitiveId = systemId;
//     this.selectedEnvironmentId = '';
//     this.selectedServerId = '';
//     this.mdmForm.get('environment')?.reset('');
//     this.mdmForm.get('server')?.reset('');
//     this.mdmForm.get('server')?.disable();
//     this.loadEnvironmentsForPrimitive(this.activePrimitiveId, false);
//   }

//   onEnvironmentChange() {
//     this.selectedEnvironmentId = this.mdmForm.get('environment')?.value;

//     if (this.selectedEnvironmentId && this.activePrimitiveId) {
//       this.loadServersForSelection();
//     } else {
//       this.servers = [];
//       this.selectedServerId = '';
//       this.mdmForm.get('server')?.disable();
//       this.mdmForm.get('server')?.reset('');
//     }
//   }

//   onServerChange() {
//     this.selectedServerId = this.mdmForm.get('server')?.value;
//   }

//   isGetDetailsEnabled(): boolean {
//     return !!this.activePrimitiveId && !!this.selectedEnvironmentId && !!this.selectedServerId && this.mdmForm.valid;
//   }

//   private getSystemNameById(id: string): string {
//     return this.systems.find(s => s.id === id)?.name || id || '';
//   }
//   private getEnvironmentNameById(id: string): string {
//     return this.environments.find(e => e.id === id)?.name || id || '';
//   }
//   private getServerNameById(id: string): string {
//     return this.servers.find(s => s.id === id)?.name || id || '';
//   }

//   getMdmDetails() {
//     const environmentId = this.mdmForm.value.environment;
//     const serverId = this.mdmForm.value.server;

//     const primitiveName = this.getSystemNameById(this.activePrimitiveId);
//     const environmentName = this.getEnvironmentNameById(environmentId);
//     const serverName = this.getServerNameById(serverId);

//     this.selectionService.updateSelection(primitiveName, environmentName, serverName);

//     this.router.navigate(['/admin/app-details'], {
//       queryParams: {
//         primitiveId: this.activePrimitiveId,
//         environmentId,
//         serverId,
//         primitive: primitiveName,
//         environment: environmentName,
//         server: serverName
//       }
//     });
//   }
// }





import { ChangeDetectionStrategy, ChangeDetectorRef, Component, OnInit } from "@angular/core";
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
// Ensure paths to your popups are correct
import { SystemPopupComponent } from "../system-popup/system-popup.component"; 
import { DeleteSystemsPopupComponent } from "../delete-systems-popup/delete-systems-popup.component"; 
import { SelectionService } from "src/app/services/selection.service";
import { MdmService, SystemDto, EnvironmentDto, ServerDto } from "src/app/services/api.service";
import { ThemeService } from 'src/app/services/theme.service';
import { AuthService } from 'src/app/services/auth.service'; 
import { SwPush } from "@angular/service-worker";
import { HttpClient } from "@angular/common/http";
import { environment } from "src/environments/environment";
import { ChartConfiguration, ChartOptions } from 'chart.js';

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false
})
export class DashboardComponent implements OnInit {
  
  mdmForm!: FormGroup;
  readonly VAPID_PUBLIC_KEY = "BDwX6uft9DY5D7PrZ6V9wFJp2IJSGc99FvsV25EE83flxu3WDFkXZE6EwB2zg5Pc-C5xDDS7wg7UzCSkOCB7aPY";
  // Active selections (IDs)
  activePrimitiveId: string = '';
  selectedEnvironmentId: string = '';
  selectedServerId: string = '';

  // Dynamic data from API
  systems: SystemDto[] = [];
  environments: EnvironmentDto[] = [];
  servers: ServerDto[] = [];

  // TrackBy function for performance
  trackById(_: number, item: { id: string }) { return item.id; }

  // Loaders
  loadingSystems = false;
  loadingEnvironments = false;
  loadingServers = false;

  constructor(
    public router: Router,
    private modalService: NgbModal,
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private selectionService: SelectionService,
    private mdmService: MdmService,
    private cdr: ChangeDetectorRef,
    private themeService: ThemeService,
    private authService: AuthService,
    private swPush: SwPush,
    private http: HttpClient
  ) {}

  ngOnInit() {
    this.createForm();
    this.subscribeToNotifications();
    // Restore state from URL if present
    this.route.queryParams.subscribe(params => {
      this.activePrimitiveId = params['primitiveId'] || '';
      this.selectedEnvironmentId = params['environmentId'] || '';
      this.selectedServerId = params['serverId'] || '';
      

      this.loadSystems();
    });
  }

  

  private createForm() {
    this.mdmForm = this.fb.group({
      environment: [{ value: '', disabled: true }, Validators.required],
      server: [{ value: '', disabled: true }, Validators.required],
    });
  }

  toggleTheme() { this.themeService.toggleTheme(); }
get isDark() { return this.themeService.isDarkMode(); }

  /** =========================
   *  DATA LOADERS
   *  ========================= */
  private loadSystems() {
    this.loadingSystems = true;
    this.mdmService.getSystems().subscribe({
      next: (data) => {
        this.systems = data;

        // Reset invalid ID
        if (this.activePrimitiveId && !this.systems.some(s => s.id === this.activePrimitiveId)) {
          this.activePrimitiveId = '';
        }

        // Auto-select first system if none selected
        if (!this.activePrimitiveId && this.systems.length > 0) {
          this.setActivePrimitive(this.systems[0].id);
        } else if (this.activePrimitiveId) {
          // Load environments if we have a valid system
          this.loadEnvironmentsForPrimitive(this.activePrimitiveId, !!this.selectedEnvironmentId);
        }

        this.loadingSystems = false;
        this.cdr.markForCheck();
      },
      error: (err) => {
        console.error('Failed to load systems', err);
        this.loadingSystems = false;
        this.cdr.markForCheck();
      }
    });
  }

  subscribeToNotifications() {
    console.log(this.authService.getRole(),this.swPush.isEnabled)
    // Only ask if they are an Admin and the browser supports it
    if (this.authService.getRole() === 'ADMIN' && this.swPush.isEnabled) {
      
      this.swPush.requestSubscription({
        serverPublicKey: this.VAPID_PUBLIC_KEY
      })
      .then(sub => {
        // Send the subscription object to Node.js
        const psNo = localStorage.getItem('psNumber');
        this.http.post(environment.apiBaseUrl+'/subscribe', {
          psno: psNo,
          subscription: sub
        }).subscribe();
      })
      .catch(err => console.error("Could not subscribe to notifications", err));
    }
  }


  private loadEnvironmentsForPrimitive(systemId: string, keepSelectedEnv: boolean) {
    this.loadingEnvironments = true;
    this.mdmForm.get('environment')?.disable();
    this.mdmForm.get('server')?.disable();
    this.environments = [];
    this.servers = [];

    this.mdmService.getEnvironments(systemId).subscribe({
      next: (data) => {
        this.environments = data;
        this.mdmForm.get('environment')?.enable();

        if (keepSelectedEnv && this.selectedEnvironmentId && this.environments.some(e => e.id === this.selectedEnvironmentId)) {
          this.mdmForm.get('environment')?.setValue(this.selectedEnvironmentId);
          this.loadServersForSelection();
        } else {
          this.selectedEnvironmentId = '';
          this.mdmForm.get('environment')?.setValue('');
        }
        
        this.loadingEnvironments = false;
        this.cdr.markForCheck();
      },
      error: () => {
        this.loadingEnvironments = false;
        this.cdr.markForCheck();
      }
    });
  }

  private loadServersForSelection() {
    this.loadingServers = true;
    this.mdmForm.get('server')?.disable();
    this.servers = [];

    this.mdmService.getServers(this.activePrimitiveId, this.selectedEnvironmentId).subscribe({
      next: (data) => {
        this.servers = data;
        this.mdmForm.get('server')?.enable();

        if (this.selectedServerId && this.servers.some(s => s.id === this.selectedServerId)) {
          this.mdmForm.get('server')?.setValue(this.selectedServerId);
        } else {
          this.selectedServerId = '';
          this.mdmForm.get('server')?.setValue('');
        }

        this.loadingServers = false;
        this.cdr.markForCheck();
      },
      error: () => {
        this.loadingServers = false;
        this.cdr.markForCheck();
      }
    });
  }

  /** =========================
   *  FORM ACTIONS
   *  ========================= */
  setActivePrimitive(systemId: string) {
    if (this.activePrimitiveId === systemId) return;

    this.activePrimitiveId = systemId;
    this.selectedEnvironmentId = '';
    this.selectedServerId = '';
    
    this.mdmForm.get('environment')?.reset('');
    this.mdmForm.get('server')?.reset('');
    this.mdmForm.get('server')?.disable();
    
    this.loadEnvironmentsForPrimitive(systemId, false);
  }

  onEnvironmentChange() {
    this.selectedEnvironmentId = this.mdmForm.get('environment')?.value;

    if (this.selectedEnvironmentId && this.activePrimitiveId) {
      this.loadServersForSelection();
    } else {
      this.servers = [];
      this.selectedServerId = '';
      this.mdmForm.get('server')?.disable();
      this.mdmForm.get('server')?.reset('');
    }
  }

  onServerChange() {
    this.selectedServerId = this.mdmForm.get('server')?.value;
  }

  isGetDetailsEnabled(): boolean {
    return !!this.activePrimitiveId && !!this.selectedEnvironmentId && !!this.selectedServerId && this.mdmForm.valid;
  }
  
  /** =========================
   *  ADMIN POPUPS
   *  ========================= */
  // openaddSystem() {
  //   const modalRef = this.modalService.open(SystemPopupComponent, {
  //     centered: true,
  //     size: 'lg'
  //   });

  //   modalRef.result.then((created: SystemDto | undefined) => {
  //     if (!created) return;
      
  //     // Update local list without re-fetching
  //     this.systems = [...this.systems, created];
  //     this.setActivePrimitive(created.id);
  //     this.cdr.markForCheck();
  //   }).catch(() => {});
  // }

  // openDeleteSystems() {
  //   const ref = this.modalService.open(DeleteSystemsPopupComponent, {
  //     centered: true,
  //     size: 'lg',
  //     backdrop: 'static'
  //   });

  //   // Pass data to popup
  //   ref.componentInstance.systems = this.systems ?? [];

  //   ref.result.then((ids: string[] | undefined) => {
  //     if (!ids?.length) return;

  //     this.mdmService.deleteSystems(ids).subscribe({
  //       next: (res) => {
  //         const deleted = new Set(res?.deleted ?? ids);
  //         this.systems = this.systems.filter(s => !deleted.has(s.id));

  //         // If active tab was deleted, switch to first available
  //         if (this.activePrimitiveId && deleted.has(this.activePrimitiveId)) {
  //           const first = this.systems[0]?.id ?? '';
  //           if (first) {
  //             this.setActivePrimitive(first);
  //           } else {
  //             // No systems left
  //             this.activePrimitiveId = '';
  //             this.selectedEnvironmentId = '';
  //             this.selectedServerId = '';
  //             this.mdmForm.disable();
  //           }
  //         }
  //         this.cdr.markForCheck();
  //       },
  //       error: () => alert('Failed to delete systems. Please try again.')
  //     });
  //   }).catch(() => {});
  // }

  /** =========================
   *  NAVIGATION
   *  ========================= */
  private getSystemNameById(id: string): string {
    return this.systems.find(s => s.id === id)?.name || id || '';
  }
  
  // NOTE: Assuming Environment DTO has name property, or fallback to ID
  private getEnvironmentNameById(id: string): string {
    return this.environments.find(e => e.id === id)?.name || id || '';
  }

  private getServerNameById(id: string): string {
    return this.servers.find(s => s.id === id)?.name || id || '';
  }

// Add to your existing DashboardComponent
logout() {
  if(confirm('Are you sure you want to logout?')) {
    this.authService.logout();
  }
}
  getMdmDetails() {
    const environmentId = this.mdmForm.value.environment;
    const serverId = this.mdmForm.value.server;
     const primitiveName = this.getSystemNameById(this.activePrimitiveId);
    const environmentName = this.getEnvironmentNameById(environmentId);
    const serverName = this.getServerNameById(serverId);

    // 🟢 1. SAP REDIRECTION LOGIC
    if (this.activePrimitiveId.toUpperCase() === 'SAP RFC') {
      const env = (environmentId || 'qa').toLowerCase();
      let url = '';

      if (env === 'development') {
        url = 'https://ecomapplication.lthed.com/SAP_RFC_READ_WEB/';
      } else if (env === 'qa') {
        url = 'https://apphedqa.lthed.com/portal/SAP_RFC_READ_WEB/';
      } else if (env === 'production') {
        url = 'https://heintra.lthed.com/Applications/SAP_RFC_READ_WEB/';
      }

      if (url) {
        window.open(url, '_blank'); // Open in a new browser tab
      } else {
        alert('SAP URL not configured for this environment.');
      }
      
      return; // 🛑 Stop here so it doesn't route to the Angular details page
    }

   

    // Update shared service for header/breadcrumbs
    this.selectionService.updateSelection(primitiveName, environmentName, serverName);

    this.router.navigate(['/app-details'], {
      queryParams: {
        // Core params needed for API calls
        primitiveId: this.activePrimitiveId, // e.g., "ECOM"
        environmentId: environmentId,        // e.g., "qa"
        serverId: serverId,                  // e.g., "VHZPDSQLDEV1\VHZSQL2K16QA"

        // Display labels (Optional, used for titles/breadcrumbs)
        primitive: primitiveName,
        environment: environmentName,
        server: serverName
      }
    });
  }
  get isAdmin(): boolean {
    return this.authService.getRole() === 'ADMIN';
  }

  // // =========================================================
  // // POWER-BI STYLE CHART CONFIGURATIONS
  // // =========================================================

  // // 1. Sync Health Pie Chart (Matches your screenshot)
  // public syncHealthOptions: ChartOptions<'pie'> = {
  //   responsive: true,
  //   maintainAspectRatio: false, // 🔴 CRITICAL: Stops the infinite height expansion
  //   plugins: {
  //     legend: { 
  //       position: 'right', // 🔴 Puts legend on the right side like your image
  //       labels: { boxWidth: 12, font: { size: 11 } } 
  //     }
  //   }
  // };
  // public syncHealthLabels: string[] = ['Successfully Synced', 'Out of Sync / Failed'];
  // public syncHealthData: ChartConfiguration<'pie'>['data']['datasets'] = [
  //   { 
  //     data: [813, 14], 
  //     backgroundColor: ['#008080', '#808080'], // Matching the teal/grey from your image
  //     borderWidth: 1
  //   }
  // ];

  // // 2. Tables per System Bar Chart
  // public systemBarOptions: ChartOptions<'bar'> = {
  //   responsive: true,
  //   maintainAspectRatio: false, // 🔴 CRITICAL
  //   plugins: {
  //     legend: { display: true, position: 'top', labels: { boxWidth: 12, font: { size: 11 } } }
  //   },
  //   scales: {
  //     x: { grid: { display: false } },
  //     y: { beginAtZero: true }
  //   }
  // };
  // public systemBarLabels: string[] = ['ERPLN', 'IEMQS', 'ECOM', 'SAP'];
  // public systemBarData: ChartConfiguration<'bar'>['data']['datasets'] = [
  //   { 
  //     label: 'Table Count',
  //     data: [450, 320, 57, 0], 
  //     backgroundColor: '#FF8C00', // Orange bar like your image
  //   }
  // ];
}