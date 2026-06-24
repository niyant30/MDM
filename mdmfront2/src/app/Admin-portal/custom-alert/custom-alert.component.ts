import { Component, Input } from '@angular/core';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';

@Component({
  selector: 'app-custom-alert',
  standalone: false,
  template: `
    <div class="custom-alert-modal" [ngClass]="type">
      <!-- Header -->
      <div class="modal-header">
        <div class="title-wrapper">
          <span class="icon" *ngIf="type === 'success'">✅</span>
          <span class="icon" *ngIf="type === 'error'">❌</span>
          <span class="icon" *ngIf="type === 'info'">ℹ️</span>
          <h5 class="modal-title">{{ title }}</h5>
        </div>
        <button type="button" class="btn-close btn-close-white" (click)="activeModal.dismiss()"></button>
      </div>

      <!-- Body -->
      <div class="modal-body">
        <p [innerHTML]="message"></p>
      </div>

      <!-- Footer -->
      <div class="modal-footer">
        <button type="button" class="btn btn-primary" (click)="activeModal.close()">OK</button>
      </div>
    </div>
  `,
  styleUrls: ['./custom-alert.component.scss']
})
export class CustomAlertComponent {
  @Input() title: string = 'Notification';
  @Input() message: string = '';
  @Input() type: 'success' | 'error' | 'info' = 'info';

  constructor(public activeModal: NgbActiveModal) {}
}