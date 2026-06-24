import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
// Ensure this import points to your actual api.service location
import { SystemDto } from 'src/app/services/api.service';

@Component({
  selector: 'app-delete-systems-popup',
  templateUrl: './delete-systems-popup.component.html',
  styleUrls: ['./delete-systems-popup.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false
})
export class DeleteSystemsPopupComponent {
  
  // Input: List of systems passed from DashboardComponent
  @Input() systems: SystemDto[] = [];

  /** Selected system IDs */
  selected = new Set<string>();

  /** Select-all checkbox state */
  allChecked = false;

  constructor(private activeModal: NgbActiveModal) {}

  /** TrackBy to avoid re-rendering DOM elements unnecessarily */
  trackById(_: number, item: SystemDto) { 
    return item.id; 
  }

  /** Toggle select all */
  toggleAll(): void {
    this.allChecked = !this.allChecked;
    
    if (this.allChecked) {
      // Select all IDs
      const ids = (this.systems || []).map(s => s.id);
      this.selected = new Set(ids);
    } else {
      // Clear selection
      this.selected.clear();
    }
  }

  /** Toggle one checkbox */
  toggleOne(id: string, event: Event): void {
    const isChecked = (event.target as HTMLInputElement).checked;
    
    if (isChecked) {
      this.selected.add(id);
    } else {
      this.selected.delete(id);
    }

    // Update "Select All" state based on total count
    this.allChecked = this.systems.length > 0 && this.selected.size === this.systems.length;
  }

  /** Close without action */
  close(): void {
    this.activeModal.dismiss();
  }

  /** Confirm and return selected IDs to the parent component */
  confirm(): void {
    if (this.selected.size === 0) return;
    
    // Return array of strings (System IDs)
    this.activeModal.close(Array.from(this.selected));
  }
}