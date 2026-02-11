import { Component, Input, inject, OnInit, ViewChild, ElementRef, input, NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AuthService } from '../services/auth.service';
import { DataService, Task } from '../services/data.service';
import { CardComponent } from './ui/card.component';
import { ButtonComponent } from './ui/button.component';
import { ProgressComponent } from './ui/progress.component';
import { DialogComponent, DialogContentComponent, DialogHeaderComponent, DialogTitleComponent } from './ui/dialog.component';
import { LucideAngularModule, CheckCircle2, Circle, Camera, ThumbsUp } from 'lucide-angular';
import { TranslatePipe } from '../pipes/translate.pipe';
import { FileUrlPipe } from '../pipes/file-url.pipe';
import { LanguageService } from '../services/language.service';
import { API_BASE_URL } from '../config';

@NgModule({
  imports: [LucideAngularModule.pick({ CheckCircle2, Circle, Camera, ThumbsUp })],
  exports: [LucideAngularModule]
})
export class IconsModule { }

@Component({
  selector: 'app-task-list',
  standalone: true,
  imports: [
    CommonModule,
    CardComponent,
    ButtonComponent,
    ProgressComponent,
    DialogComponent,
    DialogContentComponent,
    DialogHeaderComponent,
    DialogTitleComponent,
    IconsModule,
    IconsModule,
    TranslatePipe,
    FileUrlPipe
  ],
  template: `
    <div class="space-y-4">
      <h2>{{ 'my_tasks' | translate }}</h2>

      <div *ngIf="loading$ | async" class="p-8 bg-card text-center rounded-xl border">
        <p class="text-muted-foreground">{{ 'loading_tasks' | translate }}</p>
      </div>

      <div *ngIf="!(loading$ | async) && (tasks$ | async)?.length === 0" class="p-8 bg-card text-center rounded-xl border">
        <p class="text-muted-foreground">{{ 'no_tasks_patient' | translate }}</p>
      </div>

      <div *ngIf="!(loading$ | async) && (tasks$ | async)?.length! > 0" class="grid gap-4">
        <ui-card
          *ngFor="let task of (tasks$ | async) || []"
          class="p-6 bg-card cursor-pointer hover:shadow-md transition-shadow"
          (click)="setSelectedTask(task)"
        >
          <div class="flex items-start justify-between mb-3">
            <div class="flex-1">
              <h3 [class]="'mb-2 font-semibold ' + textSizeClass(textSize())">{{ task.title }}</h3>
              <p *ngIf="task.description" [class]="'text-muted-foreground ' + textSizeClass(textSize())">{{ task.description }}</p>
            </div>
            <lucide-icon 
              [name]="task.completed ? 'check-circle-2' : 'circle'" 
              [class]="'w-8 h-8 flex-shrink-0 ml-4 ' + (task.completed ? 'text-chart-2' : 'text-muted-foreground')"
            ></lucide-icon>
          </div>

          <div *ngIf="task?.subtasks?.length" class="space-y-2">
            <div class="flex items-center justify-between">
              <span class="text-muted-foreground">
                {{ getCompletedSubtasksCount(task) }} of {{ task?.subtasks?.length || 0 }} {{ 'steps_completed' | translate }}
              </span>
            </div>
            <ui-progress [value]="getTaskProgress(task)" class="h-2"></ui-progress>
          </div>
        </ui-card>
      </div>

      <!-- Task Detail Dialog -->
      <ui-dialog [open]="isDialogOpen" (openChange)="onDialogChange($event)">
        <ui-dialog-content class="w-[95vw] sm:max-w-3xl bg-card max-h-[90vh] overflow-y-auto p-0">
          <div *ngIf="showingReward" class="flex flex-col items-center justify-center py-12 text-center animate-in fade-in zoom-in duration-300 p-6">
            <h2 class="text-4xl font-bold mb-8 text-primary">{{ 'great_job' | translate }}</h2>
            
            <div *ngIf="selectedTask?.rewardType === 'photo' && selectedTask?.rewardPhotoUrl" class="mb-8 relative">
              <div class="absolute inset-0 bg-primary/20 blur-xl rounded-full"></div>
              <img 
                [src]="selectedTask?.rewardPhotoUrl | fileUrl" 
                alt="Reward" 
                class="relative rounded-xl shadow-2xl max-h-[50vh] max-w-full border-4 border-background"
              />
            </div>

            <div *ngIf="selectedTask?.rewardType !== 'photo' || !selectedTask?.rewardPhotoUrl" class="mb-8 relative">
              <div class="absolute inset-0 bg-primary/20 blur-3xl rounded-full"></div>
              <lucide-icon name="thumbs-up" [size]="300" class="relative w-80 h-80 text-primary animate-bounce"></lucide-icon>
            </div>

            <p class="text-2xl text-muted-foreground mb-8">{{ 'you_completed' | translate }} {{ selectedTask?.title }}!</p>
            
            <button ui-button (click)="closeReward()" class="text-xl px-12 py-8 rounded-2xl shadow-lg hover:scale-105 transition-transform">
              {{ 'continue' | translate }}
            </button>
          </div>

          <ng-container *ngIf="!showingReward">
            <div class="p-6 sm:p-8 space-y-8">
              <ui-dialog-header>
                <ui-dialog-title [class]="'text-2xl sm:text-4xl font-bold text-primary'">{{ selectedTask?.title }}</ui-dialog-title>
              </ui-dialog-header>

              <div class="space-y-8" *ngIf="selectedTask">
                <p *ngIf="selectedTask.description" class="text-muted-foreground text-xl sm:text-2xl leading-relaxed">{{ selectedTask.description }}</p>

                <div *ngIf="selectedTask.subtasks && selectedTask.subtasks.length; else noSubtasks" class="space-y-4">
                  <h4 class="font-semibold text-xl sm:text-2xl text-foreground/80">{{ 'steps_to_complete' | translate }}</h4>
                  <div *ngFor="let subtask of selectedTask.subtasks; let i = index" 
                       class="p-4 sm:p-6 rounded-2xl border-2 transition-all duration-200"
                       [class.bg-primary-5]="subtask.completed"
                       [class.border-primary]="subtask.completed"
                       [class.border-border]="!subtask.completed"
                       [class.bg-card]="!subtask.completed"
                  >
                    <div class="flex items-start gap-4 sm:gap-6">
                      <button
                        (click)="!subtask.completed && completeTask(selectedTask.id, undefined, i)"
                        [disabled]="subtask.completed"
                        class="flex-shrink-0 mt-1 transition-transform active:scale-95"
                      >
                        <lucide-icon 
                          [name]="subtask.completed ? 'check-circle-2' : 'circle'" 
                          [class]="'w-10 h-10 sm:w-12 sm:h-12 ' + (subtask.completed ? 'text-primary fill-primary/20' : 'text-muted-foreground hover:text-primary')"
                        ></lucide-icon>
                      </button>

                      <div class="flex-1 min-w-0 pt-1">
                        <p [class]="'text-xl sm:text-2xl font-medium break-words ' + (subtask.completed ? 'line-through text-muted-foreground' : 'text-foreground')">
                          {{ subtask.title }}
                        </p>
                        <img *ngIf="subtask.photoUrl" [src]="subtask.photoUrl | fileUrl" alt="Completion photo" class="mt-4 rounded-xl max-w-xs w-full shadow-sm border" />
                      </div>

                      <label *ngIf="!subtask.completed" class="cursor-pointer flex-shrink-0 p-2 hover:bg-muted rounded-full transition-colors">
                        <input
                          type="file"
                          accept="image/*"
                          capture="environment"
                          class="hidden"
                          (change)="onFileSelected($event, selectedTask.id, i)"
                          [disabled]="uploadingPhoto"
                        />
                        <lucide-icon name="camera" class="w-8 h-8 sm:w-10 sm:h-10 text-primary hover:text-primary/80"></lucide-icon>
                      </label>
                    </div>
                  </div>
                </div>

                <ng-template #noSubtasks>
                  <div class="space-y-6">
                    <div *ngIf="!selectedTask.completed" class="flex flex-col gap-4">
                      <button
                        ui-button
                        (click)="completeTask(selectedTask.id)"
                        class="w-full py-8 text-xl sm:text-2xl font-semibold rounded-2xl shadow-sm hover:shadow-md transition-all active:scale-[0.98]"
                        [disabled]="uploadingPhoto"
                      >
                        <lucide-icon name="check-circle-2" class="w-8 h-8 mr-3"></lucide-icon>
                        {{ 'mark_complete' | translate }}
                      </button>

                      <div class="relative">
                        <input
                          #photoInput
                          type="file"
                          accept="image/*"
                          capture="environment"
                          class="hidden"
                          (change)="onFileSelected($event, selectedTask.id)"
                          [disabled]="uploadingPhoto"
                        />
                        <button
                          ui-button
                          variant="outline"
                          class="w-full py-8 text-xl sm:text-2xl font-semibold rounded-2xl border-2 transition-all active:scale-[0.98]"
                          [disabled]="uploadingPhoto"
                          type="button"
                          (click)="photoInput.click()"
                        >
                          <lucide-icon name="camera" class="w-8 h-8 mr-3"></lucide-icon>
                          {{ uploadingPhoto ? ('uploading' | translate) : ('complete_with_photo' | translate) }}
                        </button>
                      </div>
                    </div>

                    <div *ngIf="selectedTask.photoUrl">
                      <h4 class="mb-4 font-medium text-xl">{{ 'completion_photo' | translate }}</h4>
                      <img [src]="selectedTask.photoUrl | fileUrl" alt="Task completion" class="rounded-xl max-w-full shadow-md border" />
                    </div>
                  </div>
                </ng-template>
              </div>
            </div>
          </ng-container>
        </ui-dialog-content>
      </ui-dialog>
    </div>
  `
})
export class TaskListComponent implements OnInit {
  readonly textSize = input<string>('medium');
  @Input() onSpeak: (text: string) => void = () => { };

  private dataService = inject(DataService);
  private authService = inject(AuthService);
  public languageService = inject(LanguageService);

  tasks$ = this.dataService.tasks$;
  loading$ = this.dataService.loadingTasks$;

  selectedTask: Task | null = null;
  uploadingPhoto = false;
  showingReward = false;
  isDialogOpen = false;

  ngOnInit() {
    this.dataService.loadTasks();
  }

  setSelectedTask(task: Task | null) {
    this.selectedTask = task;
    this.showingReward = false;
    this.isDialogOpen = !!task;
  }

  closeReward() {
    this.showingReward = false;
    this.selectedTask = null;
    this.isDialogOpen = false;
  }

  onDialogChange(isOpen: boolean) {
    this.isDialogOpen = isOpen;
    if (!isOpen) {
      this.setSelectedTask(null);
    }
  }

  async onFileSelected(event: any, taskId: string, subtaskIndex?: number) {
    const file = event.target.files?.[0];
    if (file) {
      this.handlePhotoUpload(file, taskId, subtaskIndex);
    }
    event.target.value = '';
  }

  async handlePhotoUpload(file: File, taskId: string, subtaskIndex?: number) {
    this.uploadingPhoto = true;
    try {
      const formData = new FormData();
      formData.append('file', file);
      const token = this.authService.accessTokenValue;

      const uploadResponse = await fetch(
        `${API_BASE_URL}/upload`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`
          },
          body: formData
        }
      );

      if (uploadResponse.ok) {
        const { url } = await uploadResponse.json();
        await this.completeTask(taskId, url, subtaskIndex);
      }
    } catch (error) {
      console.error('Error uploading photo:', error);
    } finally {
      this.uploadingPhoto = false;
    }
  }

  async completeTask(taskId: string, photoUrl?: string, subtaskIndex?: number) {
    try {
      const token = this.authService.accessTokenValue;
      const response = await fetch(
        `${API_BASE_URL}/tasks/${taskId}/complete`,
        {
          method: 'PATCH',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ photoUrl, subtaskIndex })
        }
      );

      if (response.ok) {
        const { task } = await response.json(); // task is partial { id, completed }

        // Manually update subtask status locally since backend doesn't return it
        let updatedSubtasks = this.selectedTask?.subtasks;
        if (subtaskIndex !== undefined && this.selectedTask?.subtasks) {
          updatedSubtasks = [...this.selectedTask.subtasks];
          if (updatedSubtasks[subtaskIndex]) {
            updatedSubtasks[subtaskIndex] = {
              ...updatedSubtasks[subtaskIndex],
              completed: true,
              photoUrl: photoUrl
            };
          }
        }

        // Construct full updated task
        const fullUpdatedTask = {
          ...this.selectedTask!,
          ...task,
          subtasks: updatedSubtasks
        };

        // Update DataService
        this.dataService.updateTask(fullUpdatedTask);

        // Update local selectedTask
        this.selectedTask = fullUpdatedTask;

        if (task.completed) {
          this.showingReward = true;
          this.isDialogOpen = true;
        }
      }
    } catch (error) {
      console.error('Error completing task:', error);
    }
  }

  getTaskProgress(task: Task) {
    if (!task || !task.subtasks || task.subtasks.length === 0) return task?.completed ? 100 : 0;
    const completed = task.subtasks.filter(st => st.completed).length;
    return (completed / task.subtasks.length) * 100;
  }

  getCompletedSubtasksCount(task: Task) {
    return task.subtasks ? task.subtasks.filter(st => st.completed).length : 0;
  }

  textSizeClass(size: string) {
    return size === 'xl' ? 'text-2xl' :
      size === 'large' ? 'text-xl' :
        size === 'medium' ? 'text-lg' : 'text-base';
  }
}
