// import { Injectable } from '@angular/core';
// import { HttpClient } from '@angular/common/http';
// import { Observable, of } from 'rxjs';
// import { catchError, map } from 'rxjs/operators';

// export type UserRole = 'ADMIN' | 'USER';

// export interface LoginResponse {
//   psNumber: string;
//   role: UserRole;          // 'ADMIN' or 'USER'
//   // token?: string;       // add if you use JWT later
// }

// @Injectable({ providedIn: 'root' })
// export class AuthService {
//   private baseUrl = '/api';

//   // TEMP: hardcoded admin/user PS numbers as fallback
//   private adminPsList: string[] = ['80348346'];
//   private userPsList: string[] = ['12345678', '200085'];

//   constructor(private http: HttpClient) {}

//   login(psNumber: string, password: string): Observable<UserRole> {
//     // 1) Try API first
//     return this.http
//       .post<LoginResponse>(`${this.baseUrl}/auth/login`, { psNumber, password })
//       .pipe(
//         map((res) => res.role),
//         // 2) On error (no API yet / server down), fall back to hardcoded roles
//         catchError(() => {
//           if (this.adminPsList.includes(psNumber)) {
//             return of<'ADMIN'>('ADMIN');
//           }
//           if (this.userPsList.includes(psNumber)) {
//             return of<'USER'>('USER');
//           }
//           // default fallback if PS not recognized
//           return of<'USER'>('USER');
//         })
//       );
//   }
// }




// import { Injectable } from '@angular/core';
// import { HttpClient } from '@angular/common/http';
// import { MsalService } from '@azure/msal-angular';
// import { AuthenticationResult } from '@azure/msal-browser';
// import { Observable, from, throwError, of } from 'rxjs';
// import { map, catchError, switchMap } from 'rxjs/operators';

// export type UserRole = 'ADMIN' | 'USER';

// export interface LoginResponse {
//   psNumber: string;
//   role: UserRole;
// }

// @Injectable({ providedIn: 'root' })
// export class AuthService {
//   private baseUrl = 'http://localhost:3000/api'; // Or your actual backend API URL

//   // Fallback PS Numbers for mapping roles
//   private adminPsList: string[] = ['80348346'];
//   private userPsList: string[] =['12345678', '200085'];

//   constructor(
//     private http: HttpClient, 
//     private msalService: MsalService
//   ) {}

//   // =======================================================
//   // 1. MANUAL LOGIN (Fixes the first error)
//   // =======================================================
//   login(psNumber: string, password: string): Observable<UserRole> {
//     return this.http
//       .post<LoginResponse>(`${this.baseUrl}/auth/login`, { psNumber, password })
//       .pipe(
//         map((res) => res.role),
//         catchError(() => {
//           // Fallback logic if the backend API is down or not implemented yet
//           if (this.adminPsList.includes(psNumber)) {
//             return of<'ADMIN'>('ADMIN');
//           }
//           if (this.userPsList.includes(psNumber)) {
//             return of<'USER'>('USER');
//           }
//           return of<'USER'>('USER');
//         })
//       );
//   }

//   // =======================================================
//   // 2. SSO LOGIN VIA MICROSOFT (Fixes the second error)
//   // =======================================================
//   loginWithSSO(): Observable<UserRole> {
//     // 1. Check if an account is already active
//     const activeAccount = this.msalService.instance.getActiveAccount();
//     if (activeAccount) {
//         // Return the role immediately as an Observable using `of()`
//         return of(this.mapAccountToRole(activeAccount.username));
//     }

//     // 2. Initialize and trigger the popup
//     return from(this.msalService.instance.initialize()).pipe(
//       switchMap(() => from(this.msalService.loginPopup())),
//       map((response: AuthenticationResult) => {
//         // Set the active account in MSAL
//         this.msalService.instance.setActiveAccount(response.account);
        
//         // 🟢 FIXED: Now returns a simple string, not an Observable
//         return this.mapAccountToRole(response.account.username);
//       }),
//       catchError((err) => {
//         if (err.errorCode === 'interaction_in_progress') {
//           alert('A login window is already open. Please check your popups or taskbar.');
//         } else {
//           console.error('SSO Login Error:', err);
//         }
//         return throwError(() => err);
//       })
//     );
//   }

//   // =======================================================
//   // HELPER METHODS
//   // =======================================================
  
//   // 🟢 FIXED: This now returns exactly 'ADMIN' or 'USER' (Synchronously)
//   private mapAccountToRole(username: string): UserRole {
//     // Extract PS Number (e.g., "80348346@lnt.com" -> "80348346")
//     const psNumber = username.split('@')[0];
    
//     if (this.adminPsList.includes(psNumber)) {
//       return 'ADMIN';
//     }
//     return 'USER';
//   }

//   logout() {
//     this.msalService.logoutPopup();
//   }
// }



// import { Injectable } from '@angular/core';
// import { HttpClient } from '@angular/common/http';
// import { MsalService } from '@azure/msal-angular';
// import { AuthenticationResult } from '@azure/msal-browser';
// import { Observable, from, throwError, of } from 'rxjs';
// import { map, catchError, switchMap } from 'rxjs/operators';

// export type UserRole = 'ADMIN' | 'USER';

// export interface LoginResponse {
//   psNumber: string;
//   role: UserRole;
// }

// @Injectable({ providedIn: 'root' })
// export class AuthService {
//   private baseUrl = 'http://localhost:3000/api'; 

//   private adminPsList: string[] =['80348346'];
//   private userPsList: string[] =['12345678', '200085'];

//   constructor(
//     private http: HttpClient, 
//     private msalService: MsalService
//   ) {}

//   // 🟢 NEW: Check if user is currently logged in
//   isLoggedIn(): boolean {
//     return !!localStorage.getItem('userRole');
//   }

//   // 🟢 NEW: Get the current user's role
//   getRole(): string | null {
//     return localStorage.getItem('userRole');
//   }

//   // 1. MANUAL LOGIN
//   login(psNumber: string, password: string): Observable<UserRole> {
//     return this.http
//       .post<LoginResponse>(`${this.baseUrl}/auth/login`, { psNumber, password })
//       .pipe(
//         map((res) => {
//           localStorage.setItem('userRole', res.role); // 🟢 SAVE ROLE
//           return res.role;
//         }),
//         catchError(() => {
//           let role: UserRole = 'USER';
//           if (this.adminPsList.includes(psNumber)) role = 'ADMIN';
          
//           localStorage.setItem('userRole', role); // 🟢 SAVE ROLE
//           return of(role);
//         })
//       );
//   }

//   // 2. SSO LOGIN
//   loginWithSSO(): Observable<UserRole> {
//     const activeAccount = this.msalService.instance.getActiveAccount();
//     if (activeAccount) {
//         const role = this.mapAccountToRole(activeAccount.username);
//         localStorage.setItem('userRole', role); // 🟢 SAVE ROLE
//         return of(role);
//     }

//     return from(this.msalService.instance.initialize()).pipe(
//       switchMap(() => from(this.msalService.loginPopup())),
//       map((response: AuthenticationResult) => {
//         this.msalService.instance.setActiveAccount(response.account);
//         const role = this.mapAccountToRole(response.account.username);
//         localStorage.setItem('userRole', role); // 🟢 SAVE ROLE
//         return role;
//       }),
//       catchError((err) => {
//         if (err.errorCode === 'interaction_in_progress') {
//           alert('A login window is already open.');
//         }
//         return throwError(() => err);
//       })
//     );
//   }

//   private mapAccountToRole(username: string): UserRole {
//     const psNumber = username.split('@')[0];
//     if (this.adminPsList.includes(psNumber)) return 'ADMIN';
//     return 'USER';
//   }

//   logout() {
//     localStorage.removeItem('userRole'); // 🟢 CLEAR ON LOGOUT
//     this.msalService.logoutPopup();
//   }
// }


// src/app/services/auth.service.ts
// src/app/services/auth.service.ts
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { MsalService } from '@azure/msal-angular';
import { AuthenticationResult } from '@azure/msal-browser';
import { Observable, from, of, throwError } from 'rxjs';
import { map, catchError, switchMap, tap } from 'rxjs/operators';
import { environment } from '../../environments/environment';

export type UserRole = 'ADMIN' | 'USER';

@Injectable({ providedIn: 'root' })
export class AuthService {
   private baseUrl = environment.authBaseUrl; 
  //private baseUrl = 'http://localhost:3000/api/mdm';
  // private baseUrl = 'https://ecomapplication.lthed.com/MDMAPI/api/mdm';
  //private baseUrl = 'https://apphedqa.lthed.com/portal/mdmapi/api/mdm';
    // private baseUrl = 'https://heintra.lthed.com/Applications/mdmapi/api/mdm';
     

  constructor(private http: HttpClient, private msalService: MsalService) {}

  // -----------------------------------------------------
  // 1. HELPERS
  // -----------------------------------------------------
  isLoggedIn(): boolean {
    return !!localStorage.getItem('userRole');
  }

  getRole(): UserRole | null {
    return localStorage.getItem('userRole') as UserRole | null;
  }

  private getUserRoleFromDB(psNo: string): Observable<UserRole> {
    // 🟢 DYNAMIC ENVIRONMENT INJECTION
    const currentEnv = environment.envName || 'qa';
    return this.http
      .get<{ role: UserRole }>(`${this.baseUrl}/mdm/auth/role/${psNo}`)
      .pipe(
        map(res => res.role),
        catchError(() => of('USER' as UserRole)) // Default to user on DB error
      );
  }

  // -----------------------------------------------------
  // 2. SSO LOGIN (Redirect Method)
  // -----------------------------------------------------
  // Inside src/app/services/auth.service.ts

  // -----------------------------------------------------
  // SSO LOGIN (Redirect Method)
  // -----------------------------------------------------
  loginWithSSORedirect() {
    // Triggers the redirect to Microsoft
    this.msalService.instance.initialize().then(() => {
      this.msalService.loginRedirect();
    });
  }

  // 🔴 FIX 2: Process the token when coming back from Microsoft
  handleRedirectResponse(): Observable<UserRole | null> {
    return from(this.msalService.instance.initialize()).pipe(
      switchMap(() => this.msalService.handleRedirectObservable()),
      switchMap((response: AuthenticationResult | null) => {
        
        // Scenario A: We just came back from Microsoft with a fresh token
        if (response && response.account) {
          console.log("response==>",response)
          this.msalService.instance.setActiveAccount(response.account);
          
          // Extract PSNO (e.g. 123456@lnt.com -> 123456)
          const psNo = response.account.username.split('@')[0];
          localStorage.setItem('psNumber', psNo);
          
          // Call your Node API to get ADMIN or USER
          return this.getUserRoleFromDB(psNo);
        } 
        
        // Scenario B: User refreshed the page but is already logged in
        const activeAccount = this.msalService.instance.getActiveAccount();
        if (activeAccount) {
          const psNo = activeAccount.username.split('@')[0];
          console.log(psNo)
          return this.getUserRoleFromDB(psNo);
        }

        // Scenario C: Not logged in at all
        return of(null);
      }),
      tap(role => {
        if (role) {
          localStorage.setItem('userRole', role); // Save role for AuthGuard
        }
      })
    );
  }

  // -----------------------------------------------------
  // 3. MANUAL LOGIN
  // -----------------------------------------------------
  login(psNumber: string, password: string): Observable<UserRole> {
    return this.http
      .post(`${this.baseUrl}/auth/login`, { psNumber, password })
      .pipe(
        switchMap(() => this.getUserRoleFromDB(psNumber)),
        tap(role => {
          localStorage.setItem('userRole', role);
          localStorage.setItem('psNumber', psNumber);
        })
      );
  }

  logout() {
    localStorage.clear();
    this.msalService.logoutRedirect();
  }
}