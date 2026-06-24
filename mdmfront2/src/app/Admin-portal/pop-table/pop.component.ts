import { Component, Input, OnInit } from '@angular/core';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { MdmService } from 'src/app/services/api.service';

@Component({
  selector: "app-primitive-div",
  templateUrl: "./pop.component.html",
  styleUrls: ["./pop.component.scss"],
  standalone : false,
})
export class PopComponent implements OnInit {
  @Input() serverId: string = '';
  @Input() database: string = '';
  @Input() schema: string = '';
  @Input() tableName: string = '';
  @Input() role: string = 'USER';

  data: any[] = [];
  columns: string[] =[];
  totalCount: number = 0;
  loading = true;
  errorMsg = '';

  constructor(public activeModal: NgbActiveModal, private mdmService: MdmService) {}

  ngOnInit() {
    this.mdmService.getTableData(this.serverId, this.database, this.schema, this.tableName, this.role).subscribe({
      next: (res) => {
        this.data = res.data;             // The rows (All or Top 5)
        this.totalCount = res.totalCount; // The total count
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
