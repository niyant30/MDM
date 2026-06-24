import { Injectable } from '@angular/core';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { CustomAlertComponent } from '../Admin-portal/custom-alert/custom-alert.component';

@Injectable({
  providedIn: 'root'
})
export class AlertService {

  constructor(private modalService: NgbModal) {}

  showSuccess(title: string, message: string) {
    this.openModal(title, message, 'success');
  }

  showError(title: string, message: string) {
    this.openModal(title, message, 'error');
  }

  showInfo(title: string, message: string) {
    this.openModal(title, message, 'info');
  }

  private openModal(title: string, message: string, type: 'success' | 'error' | 'info') {
    const modalRef = this.modalService.open(CustomAlertComponent, {
      centered: true,
      backdrop: 'static',
      keyboard: false,
      windowClass: 'custom-alert-window' // Optional: for global positioning
    });

    modalRef.componentInstance.title = title;
    modalRef.componentInstance.message = message;
    modalRef.componentInstance.type = type;
  }
}