// // src/app/login/login.component.ts
// import { Component, OnInit } from '@angular/core';
// import { FormBuilder, FormGroup, Validators } from '@angular/forms';
// import { Router } from '@angular/router';
// import { AuthService, UserRole } from '../services/auth.service';
// import { MsalService } from '@azure/msal-angular';
// import { AccountInfo, AuthenticationResult } from '@azure/msal-browser';

// @Component({
//   selector: 'app-login',
//   templateUrl: './login.component.html',
//   styleUrls: ['./login.component.scss'],
//   standalone: false,
// })
// export class LoginComponent implements OnInit {
//   loginForm: FormGroup;
//   loading = false;
//   errorMsg = '';

//   constructor(
//     private fb: FormBuilder,
//     private router: Router,
//     private authService: AuthService,
//      private msalService: MsalService,
//   ) {
//     this.loginForm = this.fb.group({
//       psNumber: ['', Validators.required],
//       password: ['', Validators.required]
//     });
//   }

//   async ngOnInit() {
//     // 🔴 FIX 3: Catch the user returning from Microsoft SSO
//      this.loading = true; // Show loading spinner while verifying token
//     // await this.msalService.instance.initialize();
   
//     // // ✅ 2. Handle redirect (ONLY happens once)
//     // const result: AuthenticationResult | null =
//     //   await this.msalService.instance.handleRedirectPromise();
//     // console.log(result);
//     // console.log(this.msalService.instance.getAllAccounts());
//     // let account: AccountInfo | null = null;

    

//     this.authService.handleRedirectResponse().subscribe({
//       next: (role: UserRole | null) => {
//         this.loading = false;
        
//         if (role === 'ADMIN') {
//           // Goes to /admin, which your routing auto-redirects to /admin/dashboard
//           this.router.navigate(['/admin']); 
//         } else if (role === 'USER') {
//           // Goes to /user, which your routing auto-redirects to /user/mdm
//           this.router.navigate(['/user']); 
//         }
//         // If role is null, they just landed on the login page normally. Do nothing.
//       },
//       error: (err) => {
//         this.loading = false;
//         console.error('SSO Redirect Error:', err);
//         this.errorMsg = 'SSO Login Failed. Please try again.';
//       }
//     });
//   }

//   // 🟢 Trigger Microsoft Redirect when button is clicked
//   loginSSO() {
//     this.loading = true;
//     this.msalService.loginRedirect();
//     // this.authService.loginWithSSORedirect();
//   }

//   // Manual Login (Fallback)
//   // onLogin() {
//   //   const { psNumber, password } = this.loginForm.value;
//   //   if (!psNumber || !password) return;

//   //   this.loading = true;
//   //   this.errorMsg = '';

//   //   this.authService.login(psNumber, password).subscribe({
//   //     next: (role: UserRole) => {
//   //       if (role === 'ADMIN') this.router.navigate(['/admin']);
//   //       else this.router.navigate(['/user']);
//   //     },
//   //     error: () => {
//   //       this.errorMsg = 'Invalid credentials';
//   //       this.loading = false;
//   //     }
//   //   });
//   // }
// }

// import { Component, OnInit } from '@angular/core';
// import { FormBuilder, FormGroup, Validators } from '@angular/forms';
// import { Router } from '@angular/router';
// import { AuthService, UserRole } from '../services/auth.service';

// @Component({
//   selector: 'app-login',
//   templateUrl: './login.component.html',
//   styleUrls: ['./login.component.scss'],
//   standalone: false,
// })
// export class LoginComponent implements OnInit {
//   loginForm: FormGroup;
//   loading = false;
//   errorMsg = '';

//   constructor(
//     private fb: FormBuilder,
//     private router: Router,
//     private authService: AuthService
//   ) {
//     this.loginForm = this.fb.group({
//       psNumber: ['', Validators.required],
//       password: ['', Validators.required]
//     });
//   }

//   ngOnInit() {
//     // 🟢 Catch the user returning from Microsoft SSO Redirect
//     this.loading = true;
    
//     this.authService.handleRedirectResponse().subscribe({
//       next: (role: UserRole | null) => {
//         this.loading = false;
        
//         // If a role was returned, they successfully logged in!
//         if (role === 'ADMIN') {
//           this.router.navigate(['/admin']); 
//         } else if (role === 'USER') {
//           this.router.navigate(['/user']); 
//         }
//         // If role is null, they just loaded the page normally. We do nothing and let them click login.
//       },
//       error: (err) => {
//         this.loading = false;
//         console.error('SSO Redirect Error:', err);
//         this.errorMsg = 'SSO Login Failed. Please try again.';
//       }
//     });
//   }

//   // 🟢 Trigger Microsoft Redirect when button is clicked
//   loginSSO() {
//     this.loading = true;
//     this.authService.loginWithSSORedirect(); // Uses the method from your AuthService
//   }

//   // 🟢 Manual Login (Fallback for testing)
//   onLogin() {
//     const { psNumber, password } = this.loginForm.value;
//     if (!psNumber || !password) return;

//     this.loading = true;
//     this.errorMsg = '';

//     this.authService.login(psNumber, password).subscribe({
//       next: (role: UserRole) => {
//         this.loading = false;
//         if (role === 'ADMIN') this.router.navigate(['/admin']);
//         else this.router.navigate(['/user']);
//       },
//       error: () => {
//         this.errorMsg = 'Invalid credentials';
//         this.loading = false;
//       }
//     });
//   }
// }


import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService, UserRole } from '../services/auth.service';

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss'],
  standalone: false,
})
export class LoginComponent implements OnInit {
  loginForm: FormGroup;
  loading = false;
  errorMsg = '';

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private authService: AuthService
  ) {
    this.loginForm = this.fb.group({
      psNumber:['', Validators.required],
      password: ['', Validators.required]
    });
  }

  ngOnInit() {
    this.loading = true;
    
    this.authService.handleRedirectResponse().subscribe({
      next: (role: UserRole | null) => {
        this.loading = false;
        
        // 🟢 If a role was returned (success), EVERYONE goes to dashboard
        if (role) {
          this.router.navigate(['/dashboard']); 
        }
      },
      error: (err) => {
        this.loading = false;
        console.error('SSO Redirect Error:', err);
        this.errorMsg = 'SSO Login Failed. Please try again.';
      }
    });
  }

  loginSSO() {
    this.loading = true;
    this.authService.loginWithSSORedirect();
  }

  onLogin() {
    const { psNumber, password } = this.loginForm.value;
    if (!psNumber || !password) return;

    this.loading = true;
    this.errorMsg = '';

    this.authService.login(psNumber, password).subscribe({
      next: (role: UserRole) => {
        this.loading = false;
        // 🟢 EVERYONE goes to dashboard
        this.router.navigate(['/dashboard']);
      },
      error: () => {
        this.errorMsg = 'Invalid credentials';
        this.loading = false;
      }
    });
  }
}