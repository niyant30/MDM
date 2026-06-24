import { Injectable } from '@angular/core';
import { CanActivate, ActivatedRouteSnapshot, RouterStateSnapshot, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

@Injectable({
  providedIn: 'root'
})
export class AuthGuard implements CanActivate {

  constructor(private authService: AuthService, private router: Router) {}

  canActivate(route: ActivatedRouteSnapshot, state: RouterStateSnapshot): boolean {
    // 1. Check if logged in
    if (!this.authService.isLoggedIn()) {
      this.router.navigate(['/login']); // Kick back to login page
      return false;
    }

    // 2. Optional: Check if they have the right Role for the page
    const expectedRole = route.data['role']; // e.g. 'ADMIN'
    const currentRole = this.authService.getRole();

    if (expectedRole && expectedRole !== currentRole) {
      alert('You do not have permission to view this page.');
      
      // Redirect based on what role they actually have
      if (currentRole === 'ADMIN') {
        this.router.navigate(['/admin']);
      } else {
        this.router.navigate(['/user']);
      }
      return false;
    }

    // 3. User is logged in and has the right role
    return true; 
  }
}