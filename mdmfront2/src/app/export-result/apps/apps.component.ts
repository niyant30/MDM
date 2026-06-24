import { ChangeDetectionStrategy, Component, Input,  OnInit, inject, TemplateRef, ViewEncapsulation } from "@angular/core";
import { ActivatedRoute } from '@angular/router';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { PrimitiveDivComponent } from "../popup-table/primitive-div.component";

@Component({
  selector: "app-apps",
  templateUrl: "./apps.component.html",
  styleUrls: ["./apps.component.scss"],
  // changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  standalone : false,

})

export class AppsComponent implements OnInit {
  environment: string = '';
  server: string = '';
  activePrimitive: string = '';  // Will hold the passed primitive (default to 'ERPLN')

  constructor(private route: ActivatedRoute,private modalService: NgbModal) {}
  ngOnInit() {
    // Read query params from the navigation
    this.route.queryParams.subscribe(params => {
      this.environment = params['environment'] || '';  // Default to QA as in your HTML
      this.server = params['server'] || '';  // Default as in your HTML
      this.activePrimitive = params['primitive'] || '';
    });
  }
    openVerticallyCentered(content: TemplateRef<any>) {
		this.modalService.open(PrimitiveDivComponent, { centered: true,
      backdrop:'static',
    
     });
    }
  // Add any other logic for syncing, etc.
}

