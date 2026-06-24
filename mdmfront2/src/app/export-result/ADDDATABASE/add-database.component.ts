import { ChangeDetectionStrategy, Component, Input, OnInit, inject, TemplateRef, ViewEncapsulation} from "@angular/core";
import { NgbActiveModal, NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { ActivatedRoute } from '@angular/router';

@Component({
  selector: "app-add-database",
  templateUrl: "./add-database.component.html",
  styleUrls: ["./add-database.component.scss"],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  standalone : false,
})
export class AdddatabaseComponent {
  // private modalService= inject(NgbModal);
constructor(private route: ActivatedRoute, private activeModel:NgbActiveModal) {}
close(){
  this.activeModel.close();
}

}
