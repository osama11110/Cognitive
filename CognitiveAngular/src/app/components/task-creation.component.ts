import { Component, EventEmitter, Input, Output, inject, NgModule, NgZone, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DataService } from '../services/data.service';
import { AuthService } from '../services/auth.service';
import { API_BASE_URL } from '../config';
import { ButtonComponent } from './ui/button.component';
import { InputDirective } from './ui/input.directive';
import { TextareaDirective } from './ui/textarea.directive';
import { LabelDirective } from './ui/label.directive';
import { CardComponent } from './ui/card.component';
import { TranslatePipe } from '../pipes/translate.pipe';
import { LanguageService } from '../services/language.service';
import { LucideAngularModule, Plus, X, ThumbsUp, Image, Check } from 'lucide-angular';

@NgModule({
  imports: [LucideAngularModule.pick({ Plus, X, ThumbsUp, Image, Check })],
  exports: [LucideAngularModule]
})
export class IconsModule { }

@Component({
  selector: 'app-task-creation',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ButtonComponent,
    InputDirective,
    TextareaDirective,
    LabelDirective,
    CardComponent,
    CardComponent,
    IconsModule,
    TranslatePipe
  ],
  template: `
    <ui-card class="p-6 bg-card min-h-[400px] flex flex-col justify-center">
      <div *ngIf="showSuccess" class="flex flex-col items-center justify-center py-8 animate-in fade-in zoom-in duration-300">
        <div class="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mb-6">
          <lucide-icon name="check" class="w-10 h-10 text-green-600"></lucide-icon>
        </div>
        <h3 class="text-2xl font-bold text-center mb-2">{{ 'task_created' | translate }}</h3>
        <p class="text-muted-foreground text-center">
          {{ 'task_assigned_to' | translate }} {{ patientName }}
        </p>
      </div>

      <ng-container *ngIf="!showSuccess">
        <h3 class="mb-4">{{ 'create_task_for' | translate }} {{ patientName }}</h3>

        <form (ngSubmit)="handleSubmit()" class="space-y-6">
          <div class="space-y-2">
            <label ui-label htmlFor="title">{{ 'task_title' | translate }}</label>
            <input
              ui-input
              id="title"
              type="text"
              [(ngModel)]="title"
              name="title"
              [placeholder]="'task_title_placeholder' | translate"
              required
              class="bg-input-background"
            />
          </div>

          <div class="space-y-2">
            <label ui-label htmlFor="description">{{ 'description_optional' | translate }}</label>
            <textarea
              ui-textarea
              id="description"
              [(ngModel)]="description"
              name="description"
              [placeholder]="'description_placeholder' | translate"
              class="bg-input-background"
            ></textarea>
          </div>

          <div class="space-y-3">
            <label ui-label>{{ 'subtasks_optional' | translate }}</label>
            <p class="text-muted-foreground">{{ 'subtasks_help' | translate }}</p>
            
            <div *ngIf="subtasks.length > 0" class="space-y-2">
              <div *ngFor="let subtask of subtasks; let i = index" class="flex items-center gap-2 p-3 rounded-lg bg-background border border-border">
                <span class="flex-1">{{ subtask }}</span>
                <button
                  type="button"
                  (click)="removeSubtask(i)"
                  class="text-destructive hover:text-destructive/80"
                >
                  <lucide-icon name="x" class="w-5 h-5"></lucide-icon>
                </button>
              </div>
            </div>

            <div class="flex gap-2">
              <input
                ui-input
                type="text"
                [(ngModel)]="newSubtask"
                name="newSubtask"
                [placeholder]="'add_step_placeholder' | translate"
                (keydown.enter)="$event.preventDefault(); addSubtask()"
                class="bg-input-background"
              />
              <button ui-button type="button" (click)="addSubtask()" variant="outline">
                <lucide-icon name="plus" class="w-5 h-5"></lucide-icon>
              </button>
            </div>
          </div>

          <div class="space-y-3">
            <label ui-label>{{ 'reward' | translate }}</label>
            <p class="text-muted-foreground">{{ 'choose_reward' | translate }}</p>
            
            <div class="grid grid-cols-2 gap-4">
              <div 
                class="border rounded-lg p-4 cursor-pointer transition-all flex flex-col items-center gap-2 text-center"
                [class.border-primary]="rewardType === 'thumbs-up'"
                [class.bg-primary-5]="rewardType === 'thumbs-up'"
                (click)="rewardType = 'thumbs-up'"
              >
                <lucide-icon name="thumbs-up" class="w-8 h-8 text-primary"></lucide-icon>
                <span class="font-medium">{{ 'thumbs_up' | translate }}</span>
              </div>
              
              <div 
                class="border rounded-lg p-4 cursor-pointer transition-all flex flex-col items-center gap-2 text-center"
                [class.border-primary]="rewardType === 'photo'"
                [class.bg-primary-5]="rewardType === 'photo'"
                (click)="rewardType = 'photo'"
              >
                <lucide-icon name="image" class="w-8 h-8 text-primary"></lucide-icon>
                <span class="font-medium">{{ 'loved_ones_photo' | translate }}</span>
              </div>
            </div>

            <div *ngIf="rewardType === 'photo'" class="mt-4">
              <label class="block w-full cursor-pointer">
                <input
                  type="file"
                  accept="image/*"
                  class="hidden"
                  (change)="onRewardPhotoSelected($event)"
                  [disabled]="uploadingReward"
                />
                <div class="border-2 border-dashed border-border rounded-lg p-6 text-center hover:bg-muted/50 transition-colors">
                  <div *ngIf="!rewardPhotoUrl && !uploadingReward">
                    <lucide-icon name="image" class="w-8 h-8 mx-auto mb-2 text-muted-foreground"></lucide-icon>
                    <p class="text-sm text-muted-foreground">{{ 'click_to_upload' | translate }}</p>
                  </div>
                  <div *ngIf="uploadingReward">
                    <p class="text-sm text-muted-foreground">{{ 'uploading' | translate }}</p>
                  </div>
                  <div *ngIf="rewardPhotoUrl && !uploadingReward" class="relative">
                    <img 
                      [src]="rewardPhotoUrl" 
                      alt="Reward preview" 
                      class="mx-auto rounded-lg max-w-full object-contain" 
                      style="max-height: 160px;"
                      (error)="rewardPhotoUrl = null; uploadingReward = false"
                    />
                    <button 
                      type="button"
                      class="absolute -top-2 -right-2 bg-destructive text-destructive-foreground rounded-full p-1"
                      (click)="$event.stopPropagation(); rewardPhotoUrl = null"
                    >
                      <lucide-icon name="x" class="w-4 h-4"></lucide-icon>
                    </button>
                  </div>
                </div>
              </label>
              <p *ngIf="rewardType === 'photo' && !rewardPhotoUrl && !uploadingReward" class="text-xs text-destructive mt-1 text-center">
                {{ 'please_upload_photo' | translate }}
              </p>
            </div>
          </div>

          <button ui-button type="submit" class="w-full" [disabled]="creating || !title">
            {{ (creating ? 'creating' : 'create_task') | translate }}
          </button>
        </form>
      </ng-container>
    </ui-card>
  `
})
export class TaskCreationComponent {
  @Input() patientId = '';
  @Input() patientName = '';
  @Output() onTaskCreated = new EventEmitter<void>();

  title = '';
  description = '';
  subtasks: string[] = [];
  newSubtask = '';
  creating = false;
  rewardType: 'thumbs-up' | 'photo' = 'thumbs-up';
  rewardPhotoUrl: string | null = null;
  uploadingReward = false;

  private dataService = inject(DataService);
  private authService = inject(AuthService);
  private ngZone = inject(NgZone);
  private cdr = inject(ChangeDetectorRef);

  addSubtask() {
    if (this.newSubtask.trim()) {
      this.subtasks.push(this.newSubtask.trim());
      this.newSubtask = '';
    }
  }

  removeSubtask(index: number) {
    this.subtasks.splice(index, 1);
  }

  async onRewardPhotoSelected(event: any) {
    const file = event.target.files?.[0];
    if (!file) return;

    this.uploadingReward = true;
    try {
      const formData = new FormData();
      formData.append('file', file);
      const token = this.authService.accessTokenValue;

      const response = await fetch(`${API_BASE_URL}/upload`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });

      if (response.ok) {
        const { url } = await response.json();
        this.ngZone.run(() => {
          this.rewardPhotoUrl = url;
          this.uploadingReward = false;
          this.cdr.detectChanges();
        });
      }
    } catch (error) {
      console.error('Error uploading reward photo:', error);
    } finally {
      this.ngZone.run(() => {
        this.uploadingReward = false;
        this.cdr.detectChanges();
      });
    }
  }

  showSuccess = false;

  async handleSubmit() {
    this.creating = true;

    try {
      const success = await this.dataService.createTask({
        title: this.title,
        description: this.description,
        patientId: this.patientId,
        subtasks: this.subtasks.map(st => ({ title: st, completed: false })),
        rewardType: this.rewardType,
        rewardPhotoUrl: this.rewardPhotoUrl || undefined
      });

      if (success) {
        this.showSuccess = true;
        this.cdr.detectChanges();

        setTimeout(() => {
          this.title = '';
          this.description = '';
          this.subtasks = [];
          this.rewardType = 'thumbs-up';
          this.rewardPhotoUrl = null;
          this.showSuccess = false;
          this.onTaskCreated.emit();
        }, 2000);
      }
    } catch (error) {
      console.error('Error creating task:', error);
    } finally {
      this.creating = false;
    }
  }
}
