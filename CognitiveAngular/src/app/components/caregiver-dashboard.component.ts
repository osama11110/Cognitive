import { Component, inject, OnInit, OnDestroy, NgModule, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Subscription } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { DataService, Patient } from '../services/data.service';
import { ButtonComponent } from './ui/button.component';
import { CardComponent } from './ui/card.component';
import { TabsComponent, TabsListComponent, TabsTriggerComponent, TabsContentComponent } from './ui/tabs.component';
import { DialogComponent, DialogContentComponent, DialogHeaderComponent, DialogTitleComponent } from './ui/dialog.component';
import { AddPatientComponent } from './add-patient.component';
import { EditPatientComponent } from './edit-patient.component';
import { TaskCreationComponent } from './task-creation.component';
import { CaregiverTaskListComponent } from './caregiver-task-list.component';
import { PatientProgressComponent } from './patient-progress.component';
import { LucideAngularModule, LogOut, ListTodo, Users, TrendingUp, Pencil, Trash2, Globe } from 'lucide-angular';
import { TranslatePipe } from '../pipes/translate.pipe';
import { LanguageService } from '../services/language.service';

@NgModule({
  imports: [LucideAngularModule.pick({ LogOut, ListTodo, Users, TrendingUp, Pencil, Trash2, Globe })],
  exports: [LucideAngularModule]
})
export class IconsModule { }

@Component({
  selector: 'app-caregiver-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    ButtonComponent,
    CardComponent,
    TabsComponent,
    TabsListComponent,
    TabsTriggerComponent,
    TabsContentComponent,
    DialogComponent,
    DialogContentComponent,
    DialogHeaderComponent,
    DialogTitleComponent,

    AddPatientComponent,
    EditPatientComponent,
    TaskCreationComponent,
    CaregiverTaskListComponent,
    PatientProgressComponent,
    PatientProgressComponent,
    IconsModule,
    TranslatePipe
  ],
  template: `
    <div class="min-h-screen" style="background-color: var(--background)">
      <!-- Header -->
      <header style="background-color: var(--foreground); border-bottom-width: 2px; border-bottom-color: var(--foreground)" class="px-4 py-4">
        <div class="max-w-7xl mx-auto flex items-center justify-between">
          <div>
            <h2 style="color: var(--background)">{{ 'page_caregiver_dashboard' | translate }}</h2>
            <p style="color: var(--background); opacity: 0.8" class="mt-1">
              {{ 'welcome_user' | translate }} {{ (user$ | async)?.name }}
            </p>
          </div>
            <button 
              ui-button 
              variant="outline" 
              (click)="languageService.toggleLanguage()"
              class="gap-2 mr-2"
              style="border-color: var(--background); color: var(--background); background-color: transparent"
            >
              <lucide-icon name="globe" class="w-5 h-5"></lucide-icon>
              {{ languageService.currentLang() === 'en' ? 'DE' : 'EN' }}
            </button>
            <button 
              ui-button 
            variant="outline" 
            (click)="signOut()" 
            class="gap-2"
            style="border-color: var(--background); color: var(--background); background-color: transparent"
          >
            <lucide-icon name="log-out" class="w-5 h-5"></lucide-icon>
            {{ 'sign_out' | translate }}
          </button>
        </div>
      </header>

      <!-- Main Content -->
      <main class="max-w-7xl mx-auto p-4 md:p-6">
        <ui-tabs [(value)]="activeTab" class="w-full">
          <ui-tabs-list class="grid w-full grid-cols-3 mb-6" style="background-color: var(--card); border-width: 2px; border-color: var(--foreground)">
            <ui-tabs-trigger value="patients" class="gap-2">
              <lucide-icon name="users" class="w-5 h-5"></lucide-icon>
              <span class="hidden sm:inline">{{ 'patients' | translate }}</span>
            </ui-tabs-trigger>
            <ui-tabs-trigger value="tasks" class="gap-2">
              <lucide-icon name="list-todo" class="w-5 h-5"></lucide-icon>
              <span class="hidden sm:inline">{{ 'tasks' | translate }}</span>
            </ui-tabs-trigger>
            <ui-tabs-trigger value="progress" class="gap-2">
              <lucide-icon name="trending-up" class="w-5 h-5"></lucide-icon>
              <span class="hidden sm:inline">{{ 'progress' | translate }}</span>
            </ui-tabs-trigger>
          </ui-tabs-list>

          <ui-tabs-content value="patients">
            <div class="grid gap-6">
              <div class="flex items-center justify-between">
                <h2 style="color: var(--foreground)">{{ 'my_patients' | translate }}</h2>
                <app-add-patient (onPatientAdded)="refreshPatients()"></app-add-patient>
              </div>

              <ui-card class="p-6" style="background-color: var(--card); border-width: 2px; border-color: var(--foreground)">
                <div *ngIf="loading$ | async">
                  <p style="color: var(--foreground); opacity: 0.6">Loading patients...</p>
                </div>

                <div *ngIf="!(loading$ | async) && (patients$ | async)?.length === 0" class="text-center py-8">
                  <p style="color: var(--foreground); opacity: 0.6" class="mb-4">
                    No patients yet. Add your first patient to get started.
                  </p>
                </div>

                <div *ngIf="!(loading$ | async) && (patients$ | async)?.length! > 0" class="grid gap-3">
                  <div
                    *ngFor="let patient of patients$ | async"
                    (click)="handlePatientClick(patient)"
                    class="flex items-start sm:items-center justify-between p-4 rounded-lg border-2 transition-all group cursor-pointer hover:shadow-md"
                    [style.border-color]="selectedPatient?.id === patient.id ? 'var(--foreground)' : 'rgba(0, 0, 0, 0.2)'"
                    [style.background-color]="selectedPatient?.id === patient.id ? 'var(--foreground)' : 'var(--card)'"
                    [style.color]="selectedPatient?.id === patient.id ? 'var(--background)' : 'var(--foreground)'"
                  >
                    <!-- Text Content -->
                    <div class="flex-1 min-w-0 pr-2">
                      <div class="flex flex-wrap items-center gap-x-2 gap-y-1 mb-1">
                        <p class="font-semibold truncate max-w-full">
                          {{ patient.name }}
                        </p>
                        <button 
                          (click)="openAssignTaskModal(patient, $event)"
                          class="text-[10px] sm:text-xs font-normal opacity-70 bg-primary/10 px-2 py-0.5 rounded-full border border-primary/20 whitespace-nowrap hover:bg-primary/20 transition-colors cursor-pointer"
                          [style.color]="selectedPatient?.id === patient.id ? 'var(--background)' : 'var(--foreground)'"
                          [style.border-color]="selectedPatient?.id === patient.id ? 'var(--background)' : 'var(--foreground)'"
                        >
                          Assign task
                        </button>
                      </div>
                      <p class="text-sm truncate opacity-60">
                        {{ patient.email }}
                      </p>
                    </div>

                    <!-- Action Buttons -->
                    <div class="flex gap-1 sm:gap-2 ml-2 flex-shrink-0">
                      <button
                        ui-button
                        variant="ghost"
                        size="icon"
                        (click)="$event.stopPropagation(); setPatientToEdit(patient)"
                        class="h-8 w-8 hover:bg-black/10"
                        [style.color]="selectedPatient?.id === patient.id ? 'var(--background)' : 'var(--foreground)'"
                      >
                        <lucide-icon name="pencil" class="w-4 h-4"></lucide-icon>
                      </button>
                      <button
                        ui-button
                        variant="ghost"
                        size="icon"
                        (click)="$event.stopPropagation(); setPatientToDelete(patient)"
                        class="h-8 w-8 hover:bg-destructive/10 hover:text-destructive"
                        [style.color]="selectedPatient?.id === patient.id ? 'var(--background)' : 'var(--foreground)'"
                      >
                        <lucide-icon name="trash-2" class="w-4 h-4"></lucide-icon>
                      </button>
                    </div>
                  </div>
                </div>
              </ui-card>
            </div>
          </ui-tabs-content>

          <ui-tabs-content value="tasks">
            <app-caregiver-task-list></app-caregiver-task-list>
          </ui-tabs-content>

          <ui-tabs-content value="progress">
            <app-patient-progress *ngIf="selectedPatient" [patient]="selectedPatient"></app-patient-progress>
            <ui-card *ngIf="!selectedPatient" class="p-8 text-center" style="background-color: var(--card); border-width: 2px; border-color: var(--foreground)">
              <p style="color: var(--foreground); opacity: 0.6">
                Select a patient from the list to view their progress
              </p>
            </ui-card>
          </ui-tabs-content>
        </ui-tabs>

        <!-- Task Creation Modal -->
        <ui-dialog [open]="isTaskModalOpen" (openChange)="setIsTaskModalOpen($event)">
          <ui-dialog-content class="max-w-lg max-h-[90vh] overflow-y-auto">
            <ui-dialog-header>
              <!-- <ui-dialog-title>Assign New Task</ui-dialog-title> -->
            </ui-dialog-header>
            <app-task-creation 
              *ngIf="selectedPatient"
              [patientId]="selectedPatient.id" 
              [patientName]="selectedPatient.name"
              (onTaskCreated)="onTaskCreated()"
            ></app-task-creation>
          </ui-dialog-content>
        </ui-dialog>

        <!-- Edit Patient Dialog -->
        <app-edit-patient 
          [patient]="patientToEdit" 
          [open]="!!patientToEdit" 
          (openChange)="!$event && setPatientToEdit(null)"
          (onPatientUpdated)="refreshPatients()"
        ></app-edit-patient>

        <!-- Delete Confirmation Dialog -->
        <ui-dialog [open]="!!patientToDelete" (openChange)="!$event && setPatientToDelete(null)">
          <ui-dialog-content style="background-color: var(--background); border-color: var(--foreground)">
            <ui-dialog-header>
              <ui-dialog-title style="color: var(--foreground)">Delete Patient?</ui-dialog-title>
            </ui-dialog-header>
            <div style="color: var(--muted-foreground)">
              Are you sure you want to delete <strong>{{ patientToDelete?.name }}</strong>? This action cannot be undone and will remove all their tasks, journal entries, and progress data.
            </div>
            <div class="flex justify-end gap-2 mt-4">
              <button 
                ui-button 
                variant="outline" 
                (click)="setPatientToDelete(null)"
                style="color: var(--foreground); border-color: var(--foreground)"
              >
                Cancel
              </button>
              <button 
                ui-button 
                (click)="handleDeletePatient()"
                class="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                Delete
              </button>
            </div>
          </ui-dialog-content>
        </ui-dialog>

      </main>
    </div>
  `
})
export class CaregiverDashboardComponent implements OnInit, OnDestroy {
  private authService = inject(AuthService);
  private dataService = inject(DataService);
  public languageService = inject(LanguageService);

  user$ = this.authService.user$;
  patients$ = this.dataService.patients$;
  loading$ = this.dataService.loadingPatients$;

  activeTab = 'patients';
  selectedPatient: Patient | null = null;
  patientToEdit: Patient | null = null;
  patientToDelete: Patient | null = null;
  isTaskModalOpen = false;
  private subscription = new Subscription();

  @ViewChild(PatientProgressComponent) patientProgress?: PatientProgressComponent;

  ngOnInit() {
    this.refreshPatients();
    this.subscription.add(
      this.patients$.subscribe(patients => {
        if (patients.length > 0 && !this.selectedPatient) {
          this.selectedPatient = patients[0];
        }
      })
    );
  }

  ngOnDestroy() {
    this.subscription.unsubscribe();
  }

  refreshPatients() {
    this.dataService.loadPatients();
  }

  signOut() {
    this.authService.signOut();
  }

  handlePatientClick(patient: Patient) {
    this.selectedPatient = patient;
  }

  openAssignTaskModal(patient: Patient, event: Event) {
    event.stopPropagation();
    this.selectedPatient = patient;
    this.isTaskModalOpen = true;
  }

  setPatientToEdit(patient: Patient | null) {
    this.patientToEdit = patient;
  }

  setPatientToDelete(patient: Patient | null) {
    this.patientToDelete = patient;
  }

  setIsTaskModalOpen(open: boolean) {
    this.isTaskModalOpen = open;
  }

  onTaskCreated() {
    this.refreshPatients();
    this.dataService.loadTasks(true);
    this.isTaskModalOpen = false;
    // Refresh progress component if it exists (i.e., if user is on Progress tab)
    this.patientProgress?.refresh();
  }

  async handleDeletePatient() {
    if (!this.patientToDelete) return;

    const success = await this.dataService.deletePatient(this.patientToDelete.id);
    if (success) {
      if (this.selectedPatient?.id === this.patientToDelete.id) {
        this.selectedPatient = null;
      }
      this.patientToDelete = null;
    }
  }
}
