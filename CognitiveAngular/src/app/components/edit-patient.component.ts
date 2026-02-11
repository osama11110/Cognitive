import { Component, EventEmitter, Input, Output, inject, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DataService, Patient } from '../services/data.service';
import { ButtonComponent } from './ui/button.component';
import { InputDirective } from './ui/input.directive';
import { LabelDirective } from './ui/label.directive';
import { DialogComponent, DialogContentComponent, DialogHeaderComponent, DialogTitleComponent } from './ui/dialog.component';
import { TranslatePipe } from '../pipes/translate.pipe';
import { LanguageService } from '../services/language.service';

@Component({
  selector: 'app-edit-patient',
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
    DialogHeaderComponent,
    DialogTitleComponent,
    TranslatePipe
  ],
  template: `
    <ui-dialog [open]="open" (openChange)="openChange.emit($event)">
      <ui-dialog-content style="background-color: var(--background); border-color: var(--foreground)">
        <ui-dialog-header>
          <ui-dialog-title style="color: var(--foreground)">{{ 'edit_patient' | translate }}</ui-dialog-title>
        </ui-dialog-header>

        <form (ngSubmit)="handleSubmit()" class="space-y-6">
          <div class="space-y-2">
            <label ui-label htmlFor="edit-name" style="color: var(--foreground)">{{ 'full_name' | translate }}</label>
            <input
              ui-input
              id="edit-name"
              type="text"
              [(ngModel)]="name"
              name="name"
              required
              style="background-color: var(--background); border-color: var(--foreground); color: var(--foreground)"
            />
          </div>

          <div class="space-y-2">
            <label ui-label htmlFor="edit-email" style="color: var(--foreground)">{{ 'email' | translate }}</label>
            <input
              ui-input
              id="edit-email"
              type="email"
              [(ngModel)]="email"
              name="email"
              required
              style="background-color: var(--background); border-color: var(--foreground); color: var(--foreground)"
            />
          </div>

          <div class="space-y-2">
            <label ui-label htmlFor="edit-password" style="color: var(--foreground)">{{ 'new_password_optional' | translate }}</label>
            <input
              ui-input
              id="edit-password"
              type="password"
              [(ngModel)]="password"
              name="password"
              [placeholder]="'password_blank_help' | translate"
              minlength="6"
              style="background-color: var(--background); border-color: var(--foreground); color: var(--foreground)"
            />
          </div>

          <div *ngIf="error" class="p-4 rounded-md" style="background-color: var(--foreground); color: var(--background)">
            <p>{{ error }}</p>
          </div>

          <div class="flex gap-3">
            <button 
              ui-button 
              type="button" 
              variant="outline"
              (click)="openChange.emit(false)"
              (mouseenter)="cancelButtonHovered = true"
              (mouseleave)="cancelButtonHovered = false"
              class="flex-1"
              [ngStyle]="{
                'border-color': 'var(--foreground)',
                'color': cancelButtonHovered ? 'var(--accent-foreground)' : 'var(--foreground)'
              }"
            >
              {{ 'cancel' | translate }}
            </button>
            <button 
              ui-button 
              type="submit" 
              class="flex-1"
              [disabled]="loading"
              style="background-color: var(--foreground); color: var(--background)"
            >
              {{ loading ? ('saving' | translate) : ('save_changes' | translate) }}
            </button>
          </div>
        </form>
      </ui-dialog-content>
    </ui-dialog>
  `
})
export class EditPatientComponent implements OnChanges {
  @Input() patient: Patient | null = null;
  @Input() open = false;
  @Output() openChange = new EventEmitter<boolean>();
  @Output() onPatientUpdated = new EventEmitter<void>();

  name = '';
  email = '';
  password = '';
  error = '';
  loading = false;
  cancelButtonHovered = false;

  private dataService = inject(DataService);
  public languageService = inject(LanguageService);

  ngOnChanges(changes: SimpleChanges) {
    if (changes['patient'] && this.patient) {
      this.name = this.patient.name;
      this.email = this.patient.email;
      this.password = '';
    }
  }

  async handleSubmit() {
    if (!this.patient) return;

    this.error = '';
    this.loading = true;

    try {
      const body: any = { name: this.name, email: this.email };
      if (this.password) {
        body.password = this.password;
      }

      const result = await this.dataService.updatePatient(this.patient.id, body);

      if (result.success) {
        this.openChange.emit(false);
        this.onPatientUpdated.emit();
      } else {
        this.error = result.error || 'Failed to update patient';
      }
    } catch (err: any) {
      this.error = err.message || 'Failed to update patient';
    } finally {
      this.loading = false;
    }
  }
}
