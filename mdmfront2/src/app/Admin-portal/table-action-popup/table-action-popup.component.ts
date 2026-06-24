import { Component, Input } from '@angular/core';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { MdmService } from 'src/app/services/api.service';

@Component({
  selector: 'app-table-action-popup',
  standalone: false,
  template: `
    <div class="modal-header">
      <h5 class="modal-title">Edit Table Working / Remarks</h5>
      <button type="button" class="btn-close" (click)="close()"></button>
    </div>
    
    <div class="modal-body">
      <div class="mb-3">
        <label class="fw-bold text-primary">{{ database }}</label>
        <label class="fw-bold text-primary">{{ tableName }}</label>
        <span class="text-muted small ms-2">({{ schema }})</span>
      </div>

      <div class="form-group">
        <label class="small text-muted mb-1">Describe the working/action of this table:</label>
        <textarea 
          class="form-control" 
          rows="6" 
          [(ngModel)]="remarks"
          placeholder="e.g. This table stores daily transactions..."></textarea>
      </div>
      
      <div *ngIf="errorMsg" class="text-danger mt-2 small">{{ errorMsg }}</div>
    </div>

    <div class="modal-footer">
      <button class="btn btn-outline-secondary" (click)="close()">Cancel</button>
      <button class="btn btn-primary" (click)="save()" [disabled]="loading">
        {{ loading ? 'Saving...' : 'Save Remarks' }}
      </button>
    </div>
  `
})
export class TableActionPopupComponent {
  @Input() mdmHost = '';
  @Input() tableName = '';
  @Input() schema = '';
  @Input() database = '';
  @Input() remarks = '';

  loading = false;
  errorMsg = '';

  constructor(public activeModal: NgbActiveModal, private api: MdmService) {}

  close() { this.activeModal.dismiss(); }

  save() {
    this.loading = true;
    this.api.updateTableRemarks({
      mdmHost: this.mdmHost,
      tableName: this.tableName,
      schema: this.schema,
      database: this.database,
      remarks: this.remarks
    }).subscribe({
      next: () => this.activeModal.close(this.remarks), // Return new text
      error: () => {
        this.loading = false;
        this.errorMsg = "Failed to save.";
      }
    });
  }
}