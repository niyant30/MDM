import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TableActionPopupComponent } from './table-action-popup.component';

describe('TableActionPopupComponent', () => {
  let component: TableActionPopupComponent;
  let fixture: ComponentFixture<TableActionPopupComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TableActionPopupComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(TableActionPopupComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
