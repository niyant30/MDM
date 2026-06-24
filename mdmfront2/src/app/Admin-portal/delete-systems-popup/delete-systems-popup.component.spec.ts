import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DeleteSystemsPopupComponent } from './delete-systems-popup.component';

describe('DeleteSystemsPopupComponent', () => {
  let component: DeleteSystemsPopupComponent;
  let fixture: ComponentFixture<DeleteSystemsPopupComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DeleteSystemsPopupComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(DeleteSystemsPopupComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
