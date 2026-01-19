import { Component, EventEmitter, Output, inject, NgModule, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DataService } from '../services/data.service';
import { ButtonComponent } from './ui/button.component';
import { InputDirective } from './ui/input.directive';
import { LabelDirective } from './ui/label.directive';
import { DialogComponent, DialogContentComponent, DialogHeaderComponent, DialogTitleComponent } from './ui/dialog.component';
import { LucideAngularModule, UserPlus, Check } from 'lucide-angular';
import { TranslatePipe } from '../pipes/translate.pipe';
import { LanguageService } from '../services/language.service';

@NgModule({
  imports: [LucideAngularModule.pick({ UserPlus, Check })],
  exports: [LucideAngularModule]
})
export class IconsModule { }

@Component({
  selector: 'app-add-patient',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ButtonComponent,
    InputDirective,
    LabelDirective,
    DialogComponent,
    DialogContentComponent,
    DialogHeaderComponent,
    DialogTitleComponent,

    DialogTitleComponent,
    IconsModule,
    TranslatePipe
  ],
  template: `
    <ui-dialog [(open)]="open">
      <button ui-button (click)="open = true" class="gap-2" style="background-color: var(--foreground); color: var(--background)">
        <lucide-icon name="user-plus" class="w-5 h-5"></lucide-icon>
        {{ 'add_patient_button' | translate }}
      </button>
      
      <ui-dialog-content style="background-color: var(--background); border-color: var(--foreground)">
        <ui-dialog-header>
          <ui-dialog-title style="color: var(--foreground)">{{ 'add_new_patient' | translate }}</ui-dialog-title>
        </ui-dialog-header>

        <div *ngIf="showSuccess" class="flex flex-col items-center justify-center py-8 animate-in fade-in zoom-in duration-300">
          <div class="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mb-6">
            <lucide-icon name="check" class="w-10 h-10 text-green-600"></lucide-icon>
          </div>
          <h3 class="text-2xl font-bold text-center mb-2" style="color: var(--foreground)">{{ 'patient_added' | translate }}</h3>
          <p class="text-center" style="color: var(--foreground); opacity: 0.8">
            {{ name }} {{ 'patient_added_success_suffix' | translate }}
          </p>
        </div>

        <form *ngIf="!showSuccess" (ngSubmit)="handleSubmit()" class="space-y-6">
          <div class="space-y-2">
            <label ui-label htmlFor="name" style="color: var(--foreground)">{{ 'full_name' | translate }}</label>
            <input
              ui-input
              id="name"
              type="text"
              [(ngModel)]="name"
              name="name"
              required
              style="background-color: var(--background); border-color: var(--foreground); color: var(--foreground)"
            />
          </div>

          <div class="space-y-2">
            <label ui-label htmlFor="email" style="color: var(--foreground)">{{ 'email' | translate }}</label>
            <input
              ui-input
              id="email"
              type="email"
              [(ngModel)]="email"
              name="email"
              required
              style="background-color: var(--background); border-color: var(--foreground); color: var(--foreground)"
            />
          </div>

          <div class="space-y-2">
            <label ui-label htmlFor="password" style="color: var(--foreground)">{{ 'password' | translate }}</label>
            <input
              ui-input
              id="password"
              type="password"
              [(ngModel)]="password"
              name="password"
              required
              minlength="6"
              style="background-color: var(--background); border-color: var(--foreground); color: var(--foreground)"
            />
            <p style="color: var(--foreground); opacity: 0.6">
              {{ 'patient_login_help' | translate }}
            </p>
          </div>

          <div *ngIf="error" class="p-4 rounded-md" style="background-color: var(--foreground); color: var(--background)">
            <p>{{ error }}</p>
          </div>

          <div class="flex gap-3">
            <button 
              ui-button 
              type="button" 
              variant="outline"
              (click)="open = false"
              class="flex-1"
              style="border-color: var(--foreground); color: var(--foreground)"
            >
              {{ 'cancel' | translate }}
            </button>
            <button 
              ui-button 
              type="submit" 
              class="flex-1"
              [disabled]="creating"
              style="background-color: var(--foreground); color: var(--background)"
            >
              {{ creating ? ('creating' | translate) : ('create_patient' | translate) }}
            </button>
          </div>
        </form>
      </ui-dialog-content>
    </ui-dialog>
  `
})
export class AddPatientComponent {
  @Output() onPatientAdded = new EventEmitter<void>();

  open = false;
  name = '';
  email = '';
  password = '';
  error = '';
  creating = false;

  private dataService = inject(DataService);
  public languageService = inject(LanguageService);

  showSuccess = false;
  private cdr = inject(ChangeDetectorRef);

  async handleSubmit() {
    this.error = '';
    this.creating = true;

    try {
      const result = await this.dataService.createPatient({
        name: this.name,
        email: this.email,
        password: this.password
      });

      if (result.success) {
        this.showSuccess = true;
        this.cdr.detectChanges();

        setTimeout(() => {
          this.name = '';
          this.email = '';
          this.password = '';
          this.showSuccess = false;
          this.open = false;
          this.onPatientAdded.emit();
        }, 2000);
      } else {
        this.error = result.error || 'Failed to create patient';
      }
    } catch (err: any) {
      this.error = err.message || 'Failed to create patient';
    } finally {
      this.creating = false;
    }
  }
}
