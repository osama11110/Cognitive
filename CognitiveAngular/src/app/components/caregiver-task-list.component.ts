import { Component, inject, OnInit, NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DataService, Task } from '../services/data.service';
import { CardComponent } from './ui/card.component';
import { ProgressComponent } from './ui/progress.component';
import { LucideAngularModule, CheckCircle2, Circle, User } from 'lucide-angular';
import { TranslatePipe } from '../pipes/translate.pipe';
import { FileUrlPipe } from '../pipes/file-url.pipe';
import { LanguageService } from '../services/language.service';

@NgModule({
  imports: [LucideAngularModule.pick({ CheckCircle2, Circle, User })],
  exports: [LucideAngularModule]
})
export class IconsModule { }

@Component({
  selector: 'app-caregiver-task-list',
  standalone: true,
  imports: [
    CommonModule,
    CardComponent,
    ProgressComponent,
    IconsModule,
    IconsModule,
    TranslatePipe,
    FileUrlPipe
  ],
  template: `
    <div class="space-y-4">
      <h2 class="text-xl font-semibold">{{ 'all_tasks' | translate }}</h2>

      <div *ngIf="loading$ | async" class="p-8 bg-card text-center rounded-xl border">
        <p class="text-muted-foreground">{{ 'loading_tasks' | translate }}</p>
      </div>

      <div *ngIf="!(loading$ | async) && (tasks$ | async)?.length === 0" class="p-8 bg-card text-center rounded-xl border">
        <p class="text-muted-foreground">{{ 'no_tasks_yet' | translate }}</p>
      </div>

      <div *ngIf="!(loading$ | async) && (tasks$ | async)?.length! > 0" class="grid gap-4">
        <ui-card *ngFor="let task of tasks$ | async" class="p-4 sm:p-6 bg-card transition-all">
          <div class="flex items-start justify-between gap-3 mb-3">
            <!-- Text Content -->
            <div class="flex-1 min-w-0">
              <div class="flex items-center gap-2 flex-wrap mb-2">
                <h3 class="font-semibold text-lg m-0 break-words leading-tight">{{ task.title }}</h3>
                
                <!-- Patient Name Badge -->
                <span *ngIf="task.patientName" class="flex items-center gap-1 text-xs font-medium bg-primary/10 text-primary px-2.5 py-0.5 rounded-full border border-primary/20 whitespace-nowrap">
                  <lucide-icon name="user" class="w-3 h-3"></lucide-icon>
                  {{ task.patientName }}
                </span>
              </div>
              
              <p *ngIf="task.description" class="text-muted-foreground mb-2 text-sm break-words">{{ task.description }}</p>
              
              <p class="text-muted-foreground text-xs opacity-70">
                {{ 'created' | translate }} {{ task.createdAt | date }}
              </p>
            </div>
            
            <!-- Status Icon -->
            <div class="flex-shrink-0">
              <lucide-icon 
                [name]="task.completed ? 'check-circle-2' : 'circle'" 
                [class]="'w-6 h-6 sm:w-8 sm:h-8 ' + (task.completed ? 'text-chart-2' : 'text-muted-foreground')"
              ></lucide-icon>
            </div>
          </div>

          <div *ngIf="task.subtasks.length > 0" class="space-y-3 mt-4 pt-4 border-t border-border">
            <div class="flex items-center justify-between">
              <span class="text-muted-foreground text-sm">
                {{ getCompletedSubtasksCount(task) }} of {{ task.subtasks.length }} {{ 'steps_completed' | translate }}
              </span>
            </div>
            <ui-progress [value]="getTaskProgress(task)" class="h-2"></ui-progress>
            
            <div class="space-y-2 mt-3">
              <div *ngFor="let subtask of task.subtasks" class="flex items-start gap-3 p-3 rounded-lg bg-background border border-border">
                <lucide-icon 
                  [name]="subtask.completed ? 'check-circle-2' : 'circle'" 
                  [class]="'w-5 h-5 flex-shrink-0 mt-0.5 ' + (subtask.completed ? 'text-chart-2' : 'text-muted-foreground')"
                ></lucide-icon>
                <div class="flex-1 min-w-0">
                  <p [class]="'text-sm break-words ' + (subtask.completed ? 'line-through text-muted-foreground' : 'text-foreground')">
                    {{ subtask.title }}
                  </p>
                  <p *ngIf="subtask.completedAt" class="text-muted-foreground text-xs mt-1">
                    Completed {{ subtask.completedAt | date }}
                  </p>
                  <img *ngIf="subtask.photoUrl" [src]="subtask.photoUrl | fileUrl" alt="Completion photo" class="mt-2 rounded-lg w-full max-w-xs border border-border h-auto object-cover" />
                </div>
              </div>
            </div>
          </div>

          <div *ngIf="task.photoUrl" class="mt-4 pt-4 border-t border-border">
            <p class="text-muted-foreground mb-2 text-sm font-medium">{{ 'completion_photo' | translate }}</p>
            <div class="w-full max-w-md rounded-lg overflow-hidden border border-border shadow-sm bg-muted/20">
              <img [src]="task.photoUrl | fileUrl" alt="Task completion" class="w-full h-auto object-cover" loading="lazy" />
            </div>
          </div>

          <div *ngIf="task.rewardType === 'photo' && task.rewardPhotoUrl" class="mt-4 pt-4 border-t border-border">
            <p class="text-muted-foreground mb-2 text-sm font-medium">Reward Photo:</p>
            <div class="w-full max-w-md rounded-lg overflow-hidden border border-border shadow-sm bg-muted/20">
              <img [src]="task.rewardPhotoUrl | fileUrl" alt="Reward" class="w-full h-auto object-cover" loading="lazy" />
            </div>
          </div>
        </ui-card>
      </div>
    </div>
  `
})
export class CaregiverTaskListComponent implements OnInit {
  private dataService = inject(DataService);
  public languageService = inject(LanguageService);

  tasks$ = this.dataService.tasks$;
  loading$ = this.dataService.loadingTasks$;

  ngOnInit() {
    this.dataService.loadTasks();
  }

  getTaskProgress(task: Task) {
    if (task.subtasks.length === 0) return task.completed ? 100 : 0;
    const completed = task.subtasks.filter(st => st.completed).length;
    return (completed / task.subtasks.length) * 100;
  }

  getCompletedSubtasksCount(task: Task) {
    return task.subtasks.filter(st => st.completed).length;
  }
}
