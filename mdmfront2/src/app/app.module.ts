import { NgModule, isDevMode } from "@angular/core";
import { BrowserAnimationsModule } from "@angular/platform-browser/animations";
import { BrowserModule } from "@angular/platform-browser";
import { FormsModule, ReactiveFormsModule } from "@angular/forms";
import { AppComponent } from "./app.component";
import { HTTP_INTERCEPTORS, HttpClientModule } from "@angular/common/http";
import { RouterModule,  Routes } from "@angular/router";
import { MdmSystemPrototypeComponent } from "./export-result/mdm-system-prototype/mdm-system-prototype.component";
import { AppsComponent } from "./export-result/apps/apps.component";
import { NgbModule } from '@ng-bootstrap/ng-bootstrap';
import { ModalDismissReasons, NgbDatepickerModule, NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { PrimitiveDivComponent } from "./export-result/popup-table/primitive-div.component";
import { TableDetailsComponent } from "./export-result/table-details/table-details.component";
import { SyncComponent } from "./export-result/sync/sync.component";
import { AddtableComponent } from "./export-result/ADDTABLE/add-table.component";
import { AdddatabaseComponent } from "./export-result/ADDDATABASE/add-database.component";
import { CommonModule } from '@angular/common';
import { DashboardComponent } from "./Admin-portal/dashboard/dashboard.component";
import { AddatabaseComponent } from "./Admin-portal/ADDATABASE/ad-database.component";
import { AdtableComponent } from "./Admin-portal/ADTABLE/ad-table.component";
import { SyncAdminComponent } from "./Admin-portal/syncadmin/syncadmin.component";
import { PopComponent } from "./Admin-portal/pop-table/pop.component";
import { TableDetailsadminComponent } from "./Admin-portal/table-details-admin/table-details-admin.component";
import { DetailsComponent } from "./Admin-portal/details/details.component";
import { LoginComponent } from "./login/login.component";
import { SystemPopupComponent } from "./Admin-portal/system-popup/system-popup.component";
import { DeleteSystemsPopupComponent } from "./Admin-portal/delete-systems-popup/delete-systems-popup.component";
import { TableActionPopupComponent } from "./Admin-portal/table-action-popup/table-action-popup.component";
import { ActionPopupComponent} from "./export-result/table-action-popup/table-action-popup.component"; 
import { AdminPanelComponent } from "./Admin-portal/admin-panel/admin-panel.component";
import { PublicClientApplication, InteractionType, LogLevel } from '@azure/msal-browser';
import { MsalModule, MsalService, MSAL_INSTANCE, MsalGuard, MsalInterceptor,MsalRedirectComponent } from '@azure/msal-angular';
import { AuthGuard } from './guards/auth.guard';
import { msalConfig } from "./services/msal.config";
import { environment } from "src/environments/environment";
import { ServiceWorkerModule } from '@angular/service-worker';
import { CustomAlertComponent } from "./Admin-portal/custom-alert/custom-alert.component";
import { BaseChartDirective, provideCharts, withDefaultRegisterables } from 'ng2-charts';

export function MSALInstanceFactory() {
  return new PublicClientApplication({
    auth: {
      clientId : environment.ssoConfig.clientId,
      //clientId: 'ff4f35ce-1203-4fe1-be1f-db915ae55e87', // Your Client ID QA
      //clientId: '74432dd9-6195-4b86-bc87-84eb6e639378', // Your Client ID DEV
      //clientId: 'b00020bd-f496-459c-a981-e70b437e1dcc', // Client PROD
      authority: 'https://login.microsoftonline.com/4852d0fc-f87a-462b-ad09-773f986ccc04', // Your Tenant ID QA
      redirectUri: environment.ssoConfig.redirectUri, 
      postLogoutRedirectUri: environment.ssoConfig.redirectUri,
      //redirectUri:'https://apphedqa.lthed.com/portal/mdmapp/',
      //redirectUri:'https://ecomapplication.lthed.com/mdmapp/',
      //redirectUri:'https://heintra.lthed.com/Applications/mdmapp/'
      //redirectUri: 'http://localhost:4200/mdmapp', // e.g. http://localhost:4200
      //postLogoutRedirectUri: 'https://apphedqa.lthed.com/portal/mdmapp/',
      //postLogoutRedirectUri: 'https://ecomapplication.lthed.com/mdmapp/',
      //postLogoutRedirectUri: 'https://heintra.lthed.com/Applications/mdmapp/',
      //postLogoutRedirectUri: 'http://localhost:4200/mdmapp',
      //navigateToLoginRequestUrl: false // Stops the popup from navigating away
    },
    cache: {
      cacheLocation: 'localStorage'
    },
      system: {
      // 🟢 Fixed: loggerOptions moved inside system
      loggerOptions: {
        loggerCallback: (level, message, containsPii) => {
          if (containsPii) return;
          console.log(message);
        },
        logLevel: LogLevel.Info,
        piiLoggingEnabled: false
      }
    }
  });
}
const routes: Routes = [
  // { path: '', redirectTo: '/login', pathMatch: 'full' },
  { path: '', component: LoginComponent,pathMatch: 'full' },
  { path: 'login', component: LoginComponent },

  // Admin routes
  { 
    path: 'dashboard', 
    component: DashboardComponent, 
    canActivate: [AuthGuard] 
  },
  { 
    path: 'app-details', 
    component: DetailsComponent, 
    canActivate: [AuthGuard] 
  },
  
  // (Optional) If these popups are navigated to via URL instead of modal
  { path: 'pop-table', component: PopComponent, canActivate: [AuthGuard] },
  { path: 'sync-admin', component: SyncAdminComponent, canActivate: [AuthGuard] },
  { path: 'table-details-admin', component: TableDetailsadminComponent, canActivate: [AuthGuard] },

  // Fallback
  { path: '**', redirectTo: '/login' }
];



@NgModule({
  declarations: [AppComponent, MdmSystemPrototypeComponent, DashboardComponent, AppsComponent, PrimitiveDivComponent, AddtableComponent,AdddatabaseComponent, SyncComponent, TableDetailsComponent, AddatabaseComponent,AdtableComponent, SyncAdminComponent,PopComponent,TableDetailsadminComponent, DetailsComponent, LoginComponent,SystemPopupComponent,DeleteSystemsPopupComponent, TableActionPopupComponent,ActionPopupComponent, AdminPanelComponent, CustomAlertComponent ],
  imports: [
    BrowserModule,
    BaseChartDirective,
    BrowserAnimationsModule,
    FormsModule,
    ReactiveFormsModule,
    HttpClientModule,
    NgbModule,
    CommonModule,
    NgbDatepickerModule,
    RouterModule.forRoot(routes,{
      useHash: false,
      initialNavigation: 'enabledBlocking'
    }),
    MsalModule.forRoot(  
    new PublicClientApplication(msalConfig),
      {
        interactionType:InteractionType.Redirect,
        authRequest: {
          scopes: ['User.Read']
        }
      },
      {
        interactionType: InteractionType.Redirect,
        protectedResourceMap: new Map()
      }

    ),
    ServiceWorkerModule.register('ngsw-worker.js', {
      enabled: !isDevMode(),
      // Register the ServiceWorker as soon as the application is stable
      // or after 30 seconds (whichever comes first).
      registrationStrategy: 'registerWhenStable:30000'
    }),
  ],
  exports: [RouterModule],
  providers: [ 
    {
      provide: MSAL_INSTANCE,
      useFactory: MSALInstanceFactory
    },
    MsalService, 
    MsalGuard,
    {
      provide: HTTP_INTERCEPTORS,
      useClass: MsalInterceptor,
      multi: true
    },
     provideCharts(withDefaultRegisterables())
  ],
  bootstrap: [AppComponent, MsalRedirectComponent],
})
export class AppModule {}
export class AppRoutingModule {}


  // import { RouterModule,} from '@angular/router';  // Add this line (imports RouterModule and Routes)


// const routes: Routes = [
//   { path: '', redirectTo: '/login', pathMatch: 'full' },  // Default route (optional)
//   { path: 'login', component: LoginComponent},
//    { path: 'dashboard', component: DashboardComponent},

//    { path: 'app-details', component: DetailsComponent},
//    { path: 'pop-table', component: PopComponent},
//    { path: 'sync-admin', component: SyncAdminComponent},
//    {path: 'table-details', component: TableDetailsadminComponent},

//    { path: 'mdm', component: MdmSystemPrototypeComponent },  // First page
//   { path: 'mdm-details', component: AppsComponent },  // Second page (details view)
//   { path: 'popup-table', component: PrimitiveDivComponent }, // popup table button
//   { path: 'sync-details', component: SyncComponent},
//   {path: 'table-details', component: TableDetailsComponent}

//  ];