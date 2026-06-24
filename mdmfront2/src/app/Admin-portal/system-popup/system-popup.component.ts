
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { MdmService, SystemDto } from 'src/app/services/api.service';

@Component({
  selector: 'app-system-popup',
  templateUrl: './system-popup.component.html',
  styleUrls: ['./system-popup.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false
})
export class SystemPopupComponent {
  form: FormGroup;
  saving = false;
  errorMsg = '';

  constructor(
    private fb: FormBuilder,
    private activeModal: NgbActiveModal,
    private mdmService: MdmService
  ) {
    this.form = this.fb.group({
      name: ['', [Validators.required, Validators.maxLength(50)]],
      environmentName: ['', [Validators.required, Validators.maxLength(50)]],
      serverName: ['', [Validators.required, Validators.maxLength(50)]],
    });
  }

  close(): void {
    this.activeModal.dismiss();
  }

  save(): void {
    if (this.form.invalid) return;

    const payload = {
      name: this.form.value.name.trim(),
      environmentName: this.form.value.environmentName.trim(),
      serverName: this.form.value.serverName.trim(),
    };

    this.saving = true;
    this.errorMsg = '';

    this.mdmService.createSystem(payload).subscribe({
      next: (created: SystemDto) => {
        this.saving = false;
        this.activeModal.close(created);
      },
      error: (err) => {
        this.saving = false;
        this.errorMsg = err?.error?.message ?? 'Failed to create system. Please try again.';
      }
    });
  }
}
