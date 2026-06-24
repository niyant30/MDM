import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SyncAdminComponent } from './syncadmin.component';

describe('SyncAdminComponent', () => {
  let component: SyncAdminComponent;
  let fixture: ComponentFixture<SyncAdminComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SyncAdminComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(SyncAdminComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
