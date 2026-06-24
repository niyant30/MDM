import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

interface Selection {
  system: string;
  environment: string;
  server: string;
}

@Injectable({ providedIn: 'root' })
export class SelectionService {
  // BehaviorSubject holds the latest value and emits it to new subscribers
  private selectionSubject = new BehaviorSubject<{ system: string; environment: string; server: string } | null>(null);

  // Observable for components to subscribe
  selection$ = this.selectionSubject.asObservable();

  // Method to update selection
  updateSelection(system: string, environment: string, server: string) {
    this.selectionSubject.next({ system, environment, server });
  }
}
