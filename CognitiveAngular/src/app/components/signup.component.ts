import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { ButtonComponent } from './ui/button.component';
import { InputDirective } from './ui/input.directive';
import { LabelDirective } from './ui/label.directive';
import { CardComponent } from './ui/card.component';
import { TranslatePipe } from '../pipes/translate.pipe';
import { LanguageService } from '../services/language.service';
import { LucideAngularModule, Globe, User, Users } from 'lucide-angular';
import { NgModule } from '@angular/core';

@NgModule({
  imports: [LucideAngularModule.pick({ User, Users, Globe })],
  exports: [LucideAngularModule]
})
export class IconsModule { }

@Component({
  selector: 'app-signup',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterModule,
    ButtonComponent,
    InputDirective,
    LabelDirective,
    CardComponent,
    CardComponent,
    IconsModule,
    TranslatePipe
  ],
  template: `
    <div class="min-h-screen flex flex-col items-center justify-center p-4" style="background-color: var(--background)">
      <div class="absolute top-4 right-4">
        <button 
          ui-button 
          variant="outline" 
          (click)="languageService.toggleLanguage()"
          class="gap-2"
          style="background-color: var(--card)"
        >
          <lucide-icon name="globe" class="w-4 h-4"></lucide-icon>
          {{ languageService.currentLang() === 'en' ? 'Deutsch' : 'English' }}
        </button>
      </div>
      <ui-card class="w-full max-w-md p-8" style="background-color: var(--card); border-width: 2px; border-color: var(--foreground)">
        <div class="flex flex-col items-center mb-8">
          <div class="w-24 h-24 rounded-full flex items-center justify-center mb-4" style="background-color: var(--foreground)">
            <span style="color: var(--background); font-family: 'Inter, sans-serif'; font-size: 20px; font-weight: 600; letter-spacing: -0.5px">
              independo
            </span>
          </div>
          <h1 class="text-center text-2xl font-bold" style="color: var(--foreground)">{{ 'create_account' | translate }}</h1>
          <p class="text-center mt-2" style="color: var(--foreground); opacity: 0.6">{{ 'join_community' | translate }}</p>
        </div>

        <form (ngSubmit)="handleSubmit()" class="space-y-6">
          <div class="space-y-2">
            <label ui-label for="name" style="color: var(--foreground)">{{ 'full_name' | translate }}</label>
            <input
              ui-input
              id="name"
              type="text"
              [(ngModel)]="name"
              name="name"
              required
              style="background-color: var(--input-background); border-color: var(--foreground); color: var(--foreground)"
            />
          </div>

          <div class="space-y-2">
            <label ui-label for="email" style="color: var(--foreground)">{{ 'email' | translate }}</label>
            <input
              ui-input
              id="email"
              type="email"
              [(ngModel)]="email"
              name="email"
              required
              style="background-color: var(--input-background); border-color: var(--foreground); color: var(--foreground)"
            />
          </div>

          <div class="space-y-2">
            <label ui-label for="password" style="color: var(--foreground)">{{ 'password' | translate }}</label>
            <input
              ui-input
              id="password"
              type="password"
              [(ngModel)]="password"
              name="password"
              required
              minlength="6"
              style="background-color: var(--input-background); border-color: var(--foreground); color: var(--foreground)"
            />
          </div>

          <div class="space-y-3">
            <label ui-label style="color: var(--foreground)">{{ 'i_am_a' | translate }}</label>
            <div class="grid grid-cols-2 gap-4">
              <button
                type="button"
                (click)="role = 'patient'"
                [style.background-color]="role === 'patient' ? 'var(--muted)' : 'var(--input-background)'"
                [style.border-color]="role === 'patient' ? 'var(--foreground)' : 'var(--border)'"
                style="border-width: 2px; color: var(--foreground)"
                class="p-6 rounded-lg transition-all hover:border-foreground flex flex-col items-center justify-center"
              >
                <lucide-icon name="user" class="w-8 h-8 mb-2" style="color: var(--foreground)"></lucide-icon>
                <p class="text-center">{{ 'patient' | translate }}</p>
              </button>

              <button
                type="button"
                (click)="role = 'caregiver'"
                [style.background-color]="role === 'caregiver' ? 'var(--muted)' : 'var(--input-background)'"
                [style.border-color]="role === 'caregiver' ? 'var(--foreground)' : 'var(--border)'"
                style="border-width: 2px; color: var(--foreground)"
                class="p-6 rounded-lg transition-all hover:border-foreground flex flex-col items-center justify-center"
              >
                <lucide-icon name="users" class="w-8 h-8 mb-2" style="color: var(--foreground)"></lucide-icon>
                <p class="text-center">{{ 'caregiver' | translate }}</p>
              </button>
            </div>
          </div>

          <div *ngIf="error" class="p-4 rounded-md" style="background-color: var(--foreground); color: var(--background)">
            <p>{{ error }}</p>
          </div>

          <button ui-button type="submit" class="w-full" [disabled]="loading || !role" style="background-color: var(--foreground); color: var(--background)">
            {{ loading ? 'Creating account...' : 'Sign Up' }}
          </button>

          <div class="text-center">
            <a
              routerLink="/login"
              class="hover:underline cursor-pointer"
              style="color: var(--foreground)"
            >
              {{ 'has_account' | translate }}
            </a>
          </div>
        </form>
      </ui-card>
    </div>
  `
})
export class SignupComponent {
  email = '';
  password = '';
  name = '';
  role: 'patient' | 'caregiver' | null = null;
  error = '';
  loading = false;

  private authService = inject(AuthService);

  private router = inject(Router);
  public languageService = inject(LanguageService);

  async handleSubmit() {
    if (!this.role) {
      this.error = 'Please select a role';
      return;
    }

    this.error = '';
    this.loading = true;

    try {
      await this.authService.signUp(this.email, this.password, this.name, this.role);
      const user = this.authService.currentUserValue;
      if (user?.role === 'patient') {
        this.router.navigate(['/dashboard']);
      } else {
        this.router.navigate(['/caregiver-dashboard']);
      }
    } catch (err: any) {
      this.error = err.message || 'Failed to sign up';
    } finally {
      this.loading = false;
    }
  }
}
