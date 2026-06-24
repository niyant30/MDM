import { ChangeDetectionStrategy, Component, Input, OnInit, inject, TemplateRef, ViewEncapsulation, EventEmitter, Output } from "@angular/core";
import { NgbActiveModal, NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { ActivatedRoute } from '@angular/router';
import { MdmService } from '../../services/api.service';


@Component({
  selector: "app-add-table",
  templateUrl: "./add-table.component.html",
  styleUrls: ["./add-table.component.scss"],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  standalone : false,
})
export class AddtableComponent implements OnInit {
  buttonData: any[] =[];

  


  ngOnInit() {
    this.MdmService.getButtonsData().subscribe({
      next: (data:any) => this.buttonData = data,
      error: (err: any) => console.error('API Error:', err)
    });
  }

  onButtonClick(item: any) {
    console.log('Button clicked:', item);
    // Perform action based on item
  }


  // private modalService= inject(NgbModal);


  @Output() save = new EventEmitter<any>();
constructor(private route: ActivatedRoute, private activeModel:NgbActiveModal, private MdmService: MdmService) {}
close(){
  this.activeModel.close();
}


databases: string[] = ['CustomerDB', 'ProductDB', 'OrderDB'];
database = '';
  schema = 'dbo';
  tableName = '';
  description = '';
  columns = [
    { name: 'ID', type: 'INT', length: '', nullable: false, pk: true, fk: false, default: '' }
  ];

 
  dataTypes = ['INT', 'VARCHAR', 'CHAR', 'TEXT', 'BIGINT', 'DECIMAL', 'DATE', 'BOOLEAN', 'JSON'];

  get primaryKey() {
    const pkCol = this.columns.find(c => c.pk);
    this.columns.push({ name: '', type: 'INT', length: '', nullable: false, pk: false, fk: false, default: '' });
    return pkCol ? pkCol.name : '';
  }

  removeColumn(index: number) {
    this.columns.splice(index, 1);
  }

 

  saveTable() {
    const tableData = {
      database: this.database,
      schema: this.schema,
      tableName: this.tableName,
      description: this.description,
      columns: this.columns
    };
    this.save.emit(tableData);
  }
}




