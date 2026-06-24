// import { ChangeDetectionStrategy, Component, Input, OnInit, inject, TemplateRef, ViewEncapsulation} from "@angular/core";
// import { NgbActiveModal, NgbModal } from '@ng-bootstrap/ng-bootstrap';
// import { ActivatedRoute } from '@angular/router';

// @Component({
//   selector: "app-ad-database",
//   templateUrl: "./ad-database.component.html",
//   styleUrls: ["./ad-database.component.scss"],
//   changeDetection: ChangeDetectionStrategy.OnPush,
//   encapsulation: ViewEncapsulation.None,
//   standalone : false,
// })
// export class AddatabaseComponent {
//   // private modalService= inject(NgbModal);
// constructor(private route: ActivatedRoute, private activeModel:NgbActiveModal) {}
// close(){
//   this.activeModel.close();
// }

// }



import { ChangeDetectionStrategy, Component, Input, OnInit, ChangeDetectorRef } from "@angular/core";
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MdmService } from "src/app/services/api.service";

@Component({
  selector: "app-ad-database",
  templateUrl: "./ad-database.component.html",
  styleUrls: ["./ad-database.component.scss"],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false,
})
export class AddatabaseComponent implements OnInit {
  
  // Context inputs (passed from the parent component)
  @Input() serverId: string = '';
  @Input() environmentId: string = '';
  @Input() primitiveId: string = '';

  dbForm!: FormGroup;
  isLoading = false;
  errorMessage = '';

  constructor(
    private activeModal: NgbActiveModal,
    private fb: FormBuilder,
    private mdmService: MdmService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit() {
    this.dbForm = this.fb.group({
      databaseName: ['', [Validators.required, Validators.minLength(3)]]
    });
  }

  close() {
    this.activeModal.dismiss();
  }

  save() {
    if (this.dbForm.invalid) return;

    this.isLoading = true;
    this.errorMessage = '';
    
    const payload = {
      databaseName: this.dbForm.value.databaseName,
      serverId: this.serverId,
      environmentId: this.environmentId,
      systemId: this.primitiveId
    };

    this.mdmService.createDatabase(payload).subscribe({
      next: (res) => {
        // Close modal and pass result back to parent
        this.activeModal.close(res); 
      },
      error: (err) => {
        console.error('Failed to create DB', err);
        this.errorMessage = 'Failed to create database. Please try again.';
        this.isLoading = false;
        this.cdr.markForCheck();
      }
    });
  }
}