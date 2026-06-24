import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TableDetailsadminComponent } from './table-details-admin.component';

describe('TableDetailsComponent', () => {
  let component: TableDetailsadminComponent;
  let fixture: ComponentFixture<TableDetailsadminComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TableDetailsadminComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(TableDetailsadminComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
