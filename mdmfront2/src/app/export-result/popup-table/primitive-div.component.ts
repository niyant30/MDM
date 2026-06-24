import { Component, Input, OnInit } from '@angular/core';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { MdmService } from 'src/app/services/api.service';

@Component({
  selector: 'app-primitive-div',
  templateUrl: './primitive-div.component.html',
  styleUrls: ['./primitive-div.component.scss'],
  standalone: false
})
export class PrimitiveDivComponent implements OnInit {
  
  // 🟢 INPUTS: Data passed from the parent component
  @Input() serverId: string = '';
  @Input() database: string = '';
  @Input() schema: string = '';
  @Input() tableName: string = '';
  @Input() role: string = 'USER'; // Default to USER

  // 🟢 STATE VARIABLES: Used by the HTML template
  data: any[] = [];
  columns: string[] =[];
  totalCount: number = 0;
  loading: boolean = true;
  errorMsg: string = '';

  constructor(
    public activeModal: NgbActiveModal, // Required for closing the modal
    private mdmService: MdmService
  ) {}

  ngOnInit() {
    this.fetchTableData();
  }

  fetchTableData() {
    this.loading = true;
    this.errorMsg = '';

    // Call the service to get the data (Top 5 or All based on Role)
    this.mdmService.getTableData(this.serverId, this.database, this.schema, this.tableName, this.role).subscribe({
      next: (res) => {
        this.data = res.data ||[];
        this.totalCount = res.totalCount || 0;
        
        // Extract column headers dynamically from the first row of data
        if (this.data.length > 0) {
          this.columns = Object.keys(this.data[0]);
        }
        
        this.loading = false;
      },
      error: (err) => {
        this.errorMsg = 'Failed to load data: ' + (err.error?.error || err.message);
        this.loading = false;
      }
    });
  }
}