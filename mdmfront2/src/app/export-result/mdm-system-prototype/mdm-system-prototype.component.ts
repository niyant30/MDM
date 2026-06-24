import { ChangeDetectionStrategy, Component, OnInit, ChangeDetectorRef } from "@angular/core";
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
// Import DTOs to ensure type safety
import { MdmService, SystemDto, EnvironmentDto, ServerDto } from "src/app/services/api.service";

@Component({
  selector: "app-mdm-system-prototype",
  templateUrl: "./mdm-system-prototype.component.html",
  styleUrls: ["./mdm-system-prototype.component.scss"],
  changeDetection: ChangeDetectionStrategy.OnPush, // Note: OnPush requires manual change detection updates
  standalone: false,
})
export class MdmSystemPrototypeComponent implements OnInit {

  mdmForm!: FormGroup;

  // Active selections
  activePrimitiveId: string = '';   // Represents 'System Name' (e.g. ECOM)
  selectedEnvironmentId: string = ''; // Represents 'Environment Name' (e.g. qa)
  selectedServerId: string = '';      // Represents 'Server Name'

  // Lists from API
  systems: SystemDto[] = [];
  environments: EnvironmentDto[] = [];
  servers: ServerDto[] = [];

  // Loading states
  loadingSystems = false;
  loadingEnvironments = false;
  loadingServers = false;

  // TrackBy for performance in ngFor
  trackById(_: number, item: { id: string }) { return item.id; }

  constructor(
    public router: Router,
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private mdmService: MdmService,
    private cdr: ChangeDetectorRef // Needed for OnPush strategy
  ) {}

  ngOnInit() {
    this.createForm();
    
    // Subscribe to query params to restore state (e.g. back button)
    this.route.queryParams.subscribe(params => {
      this.activePrimitiveId = params['primitiveId'] || '';
      this.selectedEnvironmentId = params['environmentId'] || '';
      this.selectedServerId = params['serverId'] || '';
      
      // Initial Load
      this.loadSystems();
    });
  }

  private createForm() {
    this.mdmForm = this.fb.group({
      environment: [{ value: '', disabled: true }, Validators.required],
      server: [{ value: '', disabled: true }, Validators.required]
    });
  }

  /** Load systems dynamically */
  private loadSystems() {
    this.loadingSystems = true;
    this.mdmService.getSystems().subscribe({
      next: (data) => {
        this.systems = data;

        // If activePrimitiveId is invalid/not in list, reset it
        if (this.activePrimitiveId && !this.systems.some(s => s.id === this.activePrimitiveId)) {
          this.activePrimitiveId = '';
        }

        // Auto-select first system if none provided, or load envs if one is present
        if (!this.activePrimitiveId && this.systems.length > 0) {
          this.setActivePrimitive(this.systems[0].id);
        } else if (this.activePrimitiveId) {
          this.loadEnvironmentsForPrimitive(this.activePrimitiveId, !!this.selectedEnvironmentId);
        }
        
        this.loadingSystems = false;
        this.cdr.markForCheck(); // Update UI
      },
      error: (err) => {
        console.error('Failed to load systems', err);
        this.loadingSystems = false;
        this.cdr.markForCheck();
      }
    });
  }

  /** Load environments for selected system */
  private loadEnvironmentsForPrimitive(systemId: string, keepSelectedEnv: boolean) {
    this.loadingEnvironments = true;
    this.mdmForm.get('environment')?.disable();
    this.mdmForm.get('server')?.disable();
    this.environments = []; // Clear previous
    this.servers = [];      // Clear previous

    this.mdmService.getEnvironments(systemId).subscribe({
      next: (data) => {
        this.environments = data;
        this.mdmForm.get('environment')?.enable();

        if (keepSelectedEnv && this.selectedEnvironmentId && this.environments.some(e => e.id === this.selectedEnvironmentId)) {
          this.mdmForm.get('environment')?.setValue(this.selectedEnvironmentId);
          // Chain load servers if env was kept
          this.loadServersForSelection();
        } else {
          this.selectedEnvironmentId = '';
          this.mdmForm.get('environment')?.setValue('');
        }
        
        this.loadingEnvironments = false;
        this.cdr.markForCheck();
      },
      error: (err) => {
        console.error('Failed to load environments', err);
        this.loadingEnvironments = false;
        this.cdr.markForCheck();
      }
    });
  }

  /** Load servers for selected environment */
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
      error: (err) => {
        console.error('Failed to load servers', err);
        this.loadingServers = false;
        this.cdr.markForCheck();
      }
    });
  }

  /** System tab click */
  setActivePrimitive(systemId: string) {
    if (this.activePrimitiveId === systemId) return; // Prevent reload if same

    this.activePrimitiveId = systemId;
    this.selectedEnvironmentId = '';
    this.selectedServerId = '';
    
    // Reset Form
    this.mdmForm.get('environment')?.reset('');
    this.mdmForm.get('server')?.reset('');
    this.mdmForm.get('server')?.disable();

    this.loadEnvironmentsForPrimitive(systemId, false);
  }

  /** Environment change */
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

  /** Server change */
  onServerChange() {
    this.selectedServerId = this.mdmForm.get('server')?.value;
  }

  /** Enable button only when all selections are valid */
  isGetDetailsEnabled(): boolean {
    return !!this.activePrimitiveId && !!this.selectedEnvironmentId && !!this.selectedServerId && this.mdmForm.valid;
  }

  /** Navigate to details page */
  getMdmDetails() {
    if (!this.isGetDetailsEnabled()) return;

    const { environment, server } = this.mdmForm.value;
    
    this.router.navigate(['/user/mdm-details'], {
      queryParams: {
        primitiveId: this.activePrimitiveId, // e.g. "ECOM"
        environmentId: environment,          // e.g. "qa"
        serverId: server                     // e.g. "VHZPDSQLDEV1\VHZSQL2K16QA"
      }
    });
  }
}





// import { ChangeDetectionStrategy, Component, OnInit } from "@angular/core";
// import { FormBuilder, FormGroup, Validators } from '@angular/forms';
// import { Router, ActivatedRoute } from '@angular/router';
// import { MdmService, SystemDto, EnvironmentDto, ServerDto } from "src/app/services/api.service";

// @Component({
//   selector: "app-mdm-system-prototype",
//   templateUrl: "./mdm-system-prototype.component.html",
//   styleUrls: ["./mdm-system-prototype.component.scss"],
//   changeDetection: ChangeDetectionStrategy.OnPush,
//   standalone: false,
// })
// export class MdmSystemPrototypeComponent implements OnInit {

//   mdmForm!: FormGroup;

//   // Active selections
//   activePrimitiveId: string = '';   // systemId
//   selectedEnvironmentId: string = '';
//   selectedServerId: string = '';

//   // Lists from API
//   systems: SystemDto[] = [];
//   environments: EnvironmentDto[] = [];
//   servers: ServerDto[] = [];

//   loadingSystems = false;
//   loadingEnvironments = false;
//   loadingServers = false;

//   trackById(_: number, item: { id: string }) { return item.id; }

//   constructor(
//     public router: Router,
//     private fb: FormBuilder,
//     private route: ActivatedRoute,
//     private mdmService: MdmService
//   ) {}

//   ngOnInit() {
//     this.route.queryParams.subscribe(params => {
//       this.activePrimitiveId = params['primitiveId'] || '';
//       this.selectedEnvironmentId = params['environmentId'] || '';
//       this.selectedServerId = params['serverId'] || '';
      

//       this.createForm();
//       this.loadSystems();
//     });
//   }

//   private createForm() {
//     this.mdmForm = this.fb.group({
//       environment: [{ value: this.selectedEnvironmentId, disabled: !this.activePrimitiveId }, Validators.required],
//       server: [{ value: this.selectedServerId, disabled: !this.selectedEnvironmentId }, Validators.required]
//     });
//   }

//   /** Load systems dynamically */
//   private loadSystems() {
//     this.loadingSystems = true;
//     this.mdmService.getSystems().subscribe({
//       next: (data) => {
//         this.systems = data;

//         // If activePrimitiveId is invalid, reset
//         if (this.activePrimitiveId && !this.systems.some(s => s.id === this.activePrimitiveId)) {
//           this.activePrimitiveId = '';
//         }

//         // ✅ Auto-select first system if none provided
//         if (!this.activePrimitiveId && this.systems.length > 0) {
//           this.setActivePrimitive(this.systems[0].id);
//         } else if (this.activePrimitiveId) {
//           this.loadEnvironmentsForPrimitive(this.activePrimitiveId, !!this.selectedEnvironmentId);
//         }
//       },
//       error: () => console.error('Failed to load systems'),
//       complete: () => this.loadingSystems = false
//     });
//   }

//   /** Load environments for selected system */
//   private loadEnvironmentsForPrimitive(systemId: string, keepSelectedEnv: boolean) {
//     this.loadingEnvironments = true;
//     this.mdmForm.get('environment')?.disable();
//     this.mdmForm.get('server')?.disable();
//     this.environments = [];
//     this.servers = [];

//     this.mdmService.getEnvironments(systemId).subscribe({
//       next: (data) => {
//         this.environments = data;
//         this.mdmForm.get('environment')?.enable();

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

//   /** Load servers for selected environment */
//   private loadServersForSelection() {
//     this.loadingServers = true;
//     this.mdmForm.get('server')?.disable();
//     this.servers = [];

//     this.mdmService.getServers(this.activePrimitiveId, this.selectedEnvironmentId).subscribe({
//       next: (data) => {
//         this.servers = data;
//         this.mdmForm.get('server')?.enable();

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

//   /** System tab click */
//   setActivePrimitive(systemId: string) {
//     this.activePrimitiveId = systemId;
//     this.selectedEnvironmentId = '';
//     this.selectedServerId = '';
//     this.mdmForm.get('environment')?.reset('');
//     this.mdmForm.get('server')?.reset('');
//     this.mdmForm.get('server')?.disable();

//     this.loadEnvironmentsForPrimitive(systemId, false);
//   }

//   /** Environment change */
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

//   /** Server change */
//   onServerChange() {
//     this.selectedServerId = this.mdmForm.get('server')?.value;
//   }

//   /** Enable button only when all selections are valid */
//   isGetDetailsEnabled(): boolean {
//     return !!this.activePrimitiveId && !!this.selectedEnvironmentId && !!this.selectedServerId && this.mdmForm.valid;
//   }

//   /** Navigate to details page */
//   getMdmDetails() {
//     const { environment, server } = this.mdmForm.value;
//     this.router.navigate(['/user/mdm-details'], {
//       queryParams: {
//         primitiveId: this.activePrimitiveId,
//         environmentId: environment,
//         serverId: server
//       }
//     });
//   }
// }






// import { ChangeDetectionStrategy, Component, OnInit } from "@angular/core";
// import { FormBuilder, FormGroup, Validators } from '@angular/forms';
// import { Router, ActivatedRoute } from '@angular/router';
// import { MdmService } from "src/app/services/api.service";

// @Component({
//   selector: "app-mdm-system-prototype",
//   templateUrl: "./mdm-system-prototype.component.html",
//   styleUrls: ["./mdm-system-prototype.component.scss"],
//   changeDetection: ChangeDetectionStrategy.OnPush,
//   standalone: false,
// })
// export class MdmSystemPrototypeComponent implements OnInit {

//   // Form for environment and server selection
//   mdmForm!: FormGroup;

//   // Active primitive/system (e.g., 'ERPLN', 'IEMQS')
//   activePrimitive: string = '';

//   // Selected environment
//   selectedEnvironment: string = '';

//   // Selected server
//   selectedServer: string = '';

//   // Lists coming from service
//   systems: string[] = [];       // primitives
//   environments: string[] = [];  // for activePrimitive
//   servers: string[] = [];       // for activePrimitive + selectedEnvironment

//   loadingSystems = false;
//   loadingEnvironments = false;
//   loadingServers = false;

//   constructor(
//     public router: Router,
//     private fb: FormBuilder,
//     private route: ActivatedRoute,
//     private mdmService: MdmService
//   ) {}

//   ngOnInit() {
//     // Read query params from the navigation (for deep links / back-nav)
//     this.route.queryParams.subscribe(params => {
//       this.selectedEnvironment = params['environment'] || '';
//       this.selectedServer = params['server'] || '';
//       this.activePrimitive = params['primitive'] || '';

//       // Initialize form after reading params
//       this.createAndManageForm();

//       // Load systems list
//       this.loadSystems();

//       // If primitive from URL, load environments
//       if (this.activePrimitive) {
//         this.loadEnvironmentsForPrimitive(this.activePrimitive, !!this.selectedEnvironment);
//       }
//       if (!this.activePrimitive && this.systems.length > 0) {
//         const defaultPrimitive = this.systems[0];
//         this.setActivePrimitive(defaultPrimitive); // will reset env/server and load environments
//         }

//       // If env + primitive from URL, load servers
//       if (this.activePrimitive && this.selectedEnvironment) {
//         this.loadServersForSelection();
//       }
//     });
//   }

//   private createAndManageForm() {
//     this.mdmForm = this.fb.group({
//       environment: [{ value: this.selectedEnvironment, disabled: !this.activePrimitive }, Validators.required],
//       server: [{ value: this.selectedServer, disabled: !this.selectedEnvironment }, Validators.required]
//     });
//   }

//   private loadSystems() {
//     this.loadingSystems = true;
//     this.mdmService.getSystems().subscribe({
//       next: (data) => {
//         this.systems = data;
//         // If activePrimitive is not in list anymore, reset
//         if (this.activePrimitive && !this.systems.includes(this.activePrimitive)) {
//           this.activePrimitive = '';
//         }
//       },
//       error: () => console.error('Failed to load systems (user UI)'),
//       complete: () => this.loadingSystems = false
//     });
//   }

//   private loadEnvironmentsForPrimitive(primitive: string, keepSelectedEnv: boolean) {
//     this.loadingEnvironments = true;
//     this.mdmForm.get('environment')?.disable();
//     this.mdmForm.get('server')?.disable();
//     this.environments = [];
//     this.servers = [];

//     this.mdmService.getEnvironments(primitive).subscribe({
//       next: (data) => {
//         this.environments = data;
//         this.mdmForm.get('environment')?.enable();

//         if (keepSelectedEnv && this.selectedEnvironment && this.environments.includes(this.selectedEnvironment)) {
//           this.mdmForm.get('environment')?.setValue(this.selectedEnvironment);
//         } else {
//           this.selectedEnvironment = '';
//           this.mdmForm.get('environment')?.setValue('');
//         }
//       },
//       error: () => console.error('Failed to load environments (user UI)'),
//       complete: () => this.loadingEnvironments = false
//     });
//   }

//   private loadServersForSelection() {
//     this.loadingServers = true;
//     this.mdmForm.get('server')?.disable();
//     this.servers = [];

//     this.mdmService.getServers(this.activePrimitive, this.selectedEnvironment).subscribe({
//       next: (data) => {
//         // Later: backend can already filter by user role or subscription here
//         this.servers = data;
//         this.mdmForm.get('server')?.enable();

//         if (this.selectedServer && this.servers.includes(this.selectedServer)) {
//           this.mdmForm.get('server')?.setValue(this.selectedServer);
//         } else {
//           this.selectedServer = '';
//           this.mdmForm.get('server')?.setValue('');
//         }
//       },
//       error: () => console.error('Failed to load servers (user UI)'),
//       complete: () => this.loadingServers = false
//     });
//   }

//   // Primitive button click (ERPLN, IEMQS etc.)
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

//   // Environment selection from form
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

//   // Server selection from form
//   onServerChange() {
//     this.selectedServer = this.mdmForm.get('server')?.value;
//   }

//   // Enable "Get MDM Details" only when all three are chosen
//   isGetDetailsEnabled(): boolean {
//     return !!this.activePrimitive && !!this.selectedEnvironment && !!this.selectedServer && this.mdmForm.valid;
//   }

//   // Navigate to user details page
//   getMdmDetails() {
//     const { environment, server } = this.mdmForm.value;

//     this.router.navigate(['/user/mdm-details'], {
//       queryParams: {
//         environment,
//         server,
//         primitive: this.activePrimitive
//         // Later: you can also pass IDs instead of labels (primitiveId, environmentId, serverId)
//       }
//     });
//   }
// }




