// import { ChangeDetectionStrategy, Component, Input, OnInit, inject, TemplateRef, ViewEncapsulation, EventEmitter, Output } from "@angular/core";
// import { NgbActiveModal, NgbModal } from '@ng-bootstrap/ng-bootstrap';
// import { ActivatedRoute } from '@angular/router';
// import { MdmService } from '../../services/api.service';


// @Component({
//   selector: "app-ad-table",
//   templateUrl: "./ad-table.component.html",
//   styleUrls: ["./ad-table.component.scss"],
//   changeDetection: ChangeDetectionStrategy.OnPush,
//   encapsulation: ViewEncapsulation.None,
//   standalone : false,
// })
// export class AdtableComponent implements OnInit {
//   buttonData: any[] =[];

  


//   ngOnInit() {
//     this.apiService.getButtonsData().subscribe({
//       next: (data:any) => this.buttonData = data,
//       error: (err:any) => console.error('API Error:', err)
//     });
//   }

//   onButtonClick(item: any) {
//     console.log('Button clicked:', item);
//     // Perform action based on item
//   }


//   // private modalService= inject(NgbModal);


//   @Output() save = new EventEmitter<any>();
// constructor(private route: ActivatedRoute, private activeModel:NgbActiveModal, private apiService: MdmService) {}
// close(){
//   this.activeModel.close();
// }


// databases: string[] = ['CustomerDB', 'ProductDB', 'OrderDB'];
// database = '';
//   schema = 'dbo';
//   tableName = '';
//   description = '';
//   columns = [
//     { name: 'ID', type: 'INT', length: '', nullable: false, pk: true, fk: false, default: '' }
//   ];

 
//   dataTypes = ['INT', 'VARCHAR', 'CHAR', 'TEXT', 'BIGINT', 'DECIMAL', 'DATE', 'BOOLEAN', 'JSON'];

//   get primaryKey() {
//     const pkCol = this.columns.find(c => c.pk);
//     this.columns.push({ name: '', type: 'INT', length: '', nullable: false, pk: false, fk: false, default: '' });
//     return pkCol ? pkCol.name : '';
//   }

//   removeColumn(index: number) {
//     this.columns.splice(index, 1);
//   }

 

//   saveTable() {
//     const tableData = {
//       database: this.database,
//       schema: this.schema,
//       tableName: this.tableName,
//       description: this.description,
//       columns: this.columns
//     };
//     this.save.emit(tableData);
//   }
// }






import { ChangeDetectionStrategy, Component, Input, OnInit, ChangeDetectorRef } from "@angular/core";
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { FormBuilder, FormGroup, Validators, FormArray } from '@angular/forms';
import { MdmService } from '../../services/api.service';

@Component({
  selector: "app-ad-table",
  templateUrl: "./ad-table.component.html",
  styleUrls: ["./ad-table.component.scss"],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false,
})
export class AdtableComponent implements OnInit {
  
  // Context passed from parent
  @Input() serverId: string = '';
  @Input() environmentId: string = '';
  @Input() primitiveId: string = '';

  tableForm!: FormGroup;
  
  // State
  isLoading = false;
  isDbLoading = false;
  errorMessage = '';
  
  // Dropdown data
  databases: string[] = [];
  dataTypes = ['INT', 'VARCHAR', 'CHAR', 'TEXT', 'BIGINT', 'DECIMAL', 'DATE', 'BOOLEAN', 'JSON'];

  constructor(
    private activeModal: NgbActiveModal,
    private fb: FormBuilder,
    private mdmService: MdmService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit() {
    this.createForm();
    this.loadDatabases();
  }

  // Reactive Form Setup
  createForm() {
    this.tableForm = this.fb.group({
      database: ['', Validators.required],
      schema: ['dbo', Validators.required],
      tableName: ['', Validators.required],
      description: [''],
      columns: this.fb.array([this.createColumnRow()]) // Start with one column
    });
  }

  // FormArray for dynamic columns
  get columns(): FormArray {
    return this.tableForm.get('columns') as FormArray;
  }

  createColumnRow(): FormGroup {
    return this.fb.group({
      name: ['ID', Validators.required],
      type: ['INT', Validators.required],
      length: [''],
      nullable: [false],
      pk: [true], // Default first column to PK
      fk: [false],
      default: ['']
    });
  }

  addColumn() {
    const newCol = this.createColumnRow();
    // Default new columns to not be PK
    newCol.get('pk')?.setValue(false); 
    newCol.get('name')?.setValue(''); 
    this.columns.push(newCol);
  }

  removeColumn(index: number) {
    this.columns.removeAt(index);
  }

  // Data Loading
  loadDatabases() {
    this.isDbLoading = true;
    this.mdmService.getDatabasesForServer(this.serverId, this.environmentId, this.primitiveId).subscribe({
      next: (dbs) => {
        this.databases = dbs || [];
        this.isDbLoading = false;
        this.cdr.markForCheck();
      },
      error: () => {
        this.errorMessage = 'Could not load databases.';
        this.isDbLoading = false;
        this.cdr.markForCheck();
      }
    });
  }
  
  // Actions
  close() {
    this.activeModal.dismiss();
  }

  save() {
    if (this.tableForm.invalid) return;

    this.isLoading = true;
    this.errorMessage = '';
    
    // Add context to payload
    const payload = {
      ...this.tableForm.value,
      serverId: this.serverId,
      environmentId: this.environmentId,
      systemId: this.primitiveId
    };

    this.mdmService.createTableAutomated(payload).subscribe({
      next: (res) => {
        this.activeModal.close(res);
      },
      error: (err) => {
        console.error('Failed to create table', err);
        this.errorMessage = 'Failed to create table. Please try again.';
        this.isLoading = false;
        this.cdr.markForCheck();
      }
    });
  }
}
