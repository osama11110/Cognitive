import { Routes } from '@angular/router';
import { LoginComponent } from './components/login.component';
import { SignupComponent } from './components/signup.component';
import { authGuard } from './guards/auth.guard';

export const routes: Routes = [
    { path: 'login', component: LoginComponent },
    { path: 'signup', component: SignupComponent },
    {
        path: 'dashboard',
        loadComponent: () => import('./components/enhanced-patient-dashboard.component').then(m => m.EnhancedPatientDashboardComponent),
        canActivate: [authGuard]
    },
    {
        path: 'caregiver-dashboard',
        loadComponent: () => import('./components/caregiver-dashboard.component').then(m => m.CaregiverDashboardComponent),
        canActivate: [authGuard]
    },
    { path: '', redirectTo: '/login', pathMatch: 'full' },
    { path: '**', redirectTo: '/login' }
];
