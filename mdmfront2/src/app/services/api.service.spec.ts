import { TestBed } from '@angular/core/testing';

import { MdmService } from './api.service';

describe('ApiService', () => {
  let service: MdmService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(MdmService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
