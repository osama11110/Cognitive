import { Component, Input, inject, OnInit, ViewChild, ElementRef, input, NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AuthService } from '../services/auth.service';
import { DataService, JournalEntry } from '../services/data.service';
import { CardComponent } from './ui/card.component';
import { ButtonComponent } from './ui/button.component';
import { TextareaDirective } from './ui/textarea.directive';
import { DialogComponent, DialogContentComponent } from './ui/dialog.component';
import { LucideAngularModule, Plus, ChevronLeft, ChevronRight, Smile, Heart, Meh, Frown, Camera, Calendar } from 'lucide-angular';
import { FormsModule } from '@angular/forms';
import { TranslatePipe } from '../pipes/translate.pipe';
import { LanguageService } from '../services/language.service';
import { API_BASE_URL } from '../config';
import { map } from 'rxjs/operators';
import { FileUrlPipe } from '../pipes/file-url.pipe';

@NgModule({
  imports: [LucideAngularModule.pick({ Plus, ChevronLeft, ChevronRight, Smile, Heart, Meh, Frown, Camera, Calendar })],
  exports: [LucideAngularModule]
})
export class IconsModule { }

const EMOTIONS = [
  { iconName: 'smile', label: 'Happy', value: 'happy', color: 'text-chart-2' },
  { iconName: 'heart', label: 'Grateful', value: 'grateful', color: 'text-chart-4' },
  { iconName: 'meh', label: 'Okay', value: 'okay', color: 'text-chart-5' },
  { iconName: 'frown', label: 'Sad', value: 'sad', color: 'text-chart-3' }
];

@Component({
  selector: 'app-journal-view',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    CardComponent,
    ButtonComponent,
    DialogComponent,
    DialogContentComponent,
    IconsModule,
    TranslatePipe,
    FileUrlPipe
  ],
  template: `
    <div class="space-y-6">
      <!-- Header -->
      <div class="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <h2>{{ 'my_journal' | translate }}</h2>
        <button ui-button (click)="showNewEntry = true" class="gap-2 w-full sm:w-auto">
          <lucide-icon name="plus" class="w-5 h-5"></lucide-icon>
          {{ 'new_entry' | translate }}
        </button>
      </div>

      <div *ngIf="loading$ | async" class="p-8 bg-card text-center rounded-xl border">
        <p class="text-muted-foreground">{{ 'loading_journal' | translate }}</p>
      </div>

      <div *ngIf="!(loading$ | async)">
        <!-- Date Navigation Card -->
        <ui-card class="p-6 bg-card mb-6">
          <div class="space-y-4">
            <!-- Current Date Display -->
            <div class="text-center">
              <h3 class="mb-1 text-xl font-semibold">
                {{ selectedDate | date:'EEEE' }}
              </h3>
              <p class="text-muted-foreground">
                {{ selectedDate | date:'longDate' }}
              </p>
            </div>

            <!-- Navigation Buttons -->
            <div class="flex flex-wrap items-center justify-center gap-2 sm:gap-4">
              <button
                ui-button
                variant="outline"
                (click)="goToPreviousDay()"
                class="px-3 sm:px-4 order-1"
                aria-label="Previous Day"
              >
                <lucide-icon name="chevron-left" class="w-5 h-5"></lucide-icon>
              </button>

              <div class="flex items-center gap-2 order-2 flex-1 sm:flex-none justify-center min-w-[200px]">
                 <button
                  ui-button
                  [variant]="isSameDay(selectedDate, today) ? 'default' : 'outline'"
                  (click)="goToToday()"
                  class="px-6"
                >
                  {{ 'today' | translate }}
                </button>
                <div class="relative">
                  <input
                    #datePicker
                    type="date"
                    [value]="selectedDate | date:'yyyy-MM-dd'"
                    (change)="onDateSelected($event)"
                    style="position: absolute; bottom: 0; left: 0; width: 0; height: 0; padding: 0; margin: 0; border: none; opacity: 0; overflow: hidden;"
                    tabindex="-1"
                  />
                  <button
                    ui-button
                    variant="outline"
                    (click)="datePicker.showPicker()"
                    class="h-10 w-10 p-0 flex items-center justify-center shrink-0"
                    aria-label="Select Date"
                  >
                    <lucide-icon name="calendar" class="w-5 h-5"></lucide-icon>
                  </button>
                </div>
              </div>

              <button
                ui-button
                variant="outline"
                (click)="goToNextDay()"
                class="px-3 sm:px-4 order-3"
                [disabled]="isSameDay(selectedDate, today)"
                aria-label="Next Day"
              >
                <lucide-icon name="chevron-right" class="w-5 h-5"></lucide-icon>
              </button>
            </div>
          </div>
        </ui-card>

        <!-- Timeline View -->
        <div class="space-y-4">
          <div *ngIf="(selectedDateEntries$ | async)?.length === 0" class="p-8 bg-card text-center rounded-xl border">
            <p class="text-muted-foreground">
              {{ 'no_entries_date' | translate }}
            </p>
          </div>

          <div *ngIf="(selectedDateEntries$ | async)?.length! > 0">
            <!-- Timeline Header -->
            <div class="flex items-center gap-3 px-2 mb-4">
              <div class="w-1 h-8 bg-primary rounded-full"></div>
              <h3 class="font-semibold">
                {{ (selectedDateEntries$ | async)?.length }} {{ (selectedDateEntries$ | async)?.length === 1 ? 'Entry' : 'Entries' }}
              </h3>
            </div>

            <!-- Timeline Entries -->
            <div class="relative space-y-6">
              <!-- Timeline Line -->
              <div
                class="absolute left-3 sm:left-4 top-0 bottom-0 w-1 bg-border"
                style="margin-left: -0.125rem"
              ></div>

              <div *ngFor="let entry of selectedDateEntries$ | async" class="relative flex gap-3 sm:gap-6">
                <!-- Timeline Dot -->
                <div class="relative flex-shrink-0">
                  <div class="w-6 h-6 sm:w-8 sm:h-8 rounded-full bg-card border-4 border-primary flex items-center justify-center z-10">
                    <lucide-icon *ngIf="getEmotionIconName(entry.emotion)" [name]="getEmotionIconName(entry.emotion)" [class]="'w-4 h-4 ' + getEmotionColor(entry.emotion)"></lucide-icon>
                  </div>
                </div>

                <!-- Entry Card -->
                <ui-card class="flex-1 p-4 sm:p-6 bg-card">
                  <div class="space-y-3">
                    <!-- Time -->
                    <p class="text-muted-foreground text-sm sm:text-base">
                      {{ entry.createdAt | date:'shortTime' }}
                    </p>

                    <!-- Content -->
                    <p *ngIf="entry.content" [class]="textSizeClass(textSize())">{{ entry.content }}</p>

                    <!-- Photos -->
                    <div *ngIf="entry.mediaUrls && entry.mediaUrls.length > 0" class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 pt-2">
                      <div *ngFor="let url of entry.mediaUrls; let i = index" [ngClass]="{'col-span-1 sm:col-span-2 md:col-span-3': isAudio(url) || isVideo(url)}">
                        <audio *ngIf="isAudio(url)" [src]="url | fileUrl" controls class="w-full rounded-lg bg-background"></audio>
                        <video *ngIf="isVideo(url)" [src]="url | fileUrl" controls class="w-full rounded-lg border border-border" style="max-height: 400px"></video>
                        <img *ngIf="!isAudio(url) && !isVideo(url)" [src]="url | fileUrl" [alt]="'Journal photo ' + (i + 1)" class="rounded-lg w-full h-48 sm:h-32 object-cover border border-border" />
                      </div>
                    </div>
                  </div>
                </ui-card>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- New Entry Dialog -->
      <ui-dialog [open]="showNewEntry" (openChange)="showNewEntry = $event">
        <ui-dialog-content class="w-[95vw] sm:max-w-2xl bg-card max-h-[85vh] overflow-y-auto block">
          <div class="space-y-6 p-2 sm:p-4">
            <h2 class="text-2xl sm:text-3xl font-bold">{{ 'new_entry' | translate }}</h2>

            <!-- Emotion Selector -->
            <div class="space-y-3">
              <h3 class="text-lg sm:text-xl font-semibold">{{ 'how_feeling' | translate }}</h3>
              <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
                <button
                  *ngFor="let emotion of emotions"
                  type="button"
                  (click)="selectedEmotion = emotion.value"
                  class="flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all hover:bg-muted w-full"
                  [ngClass]="selectedEmotion === emotion.value ? 'border-primary bg-primary/5' : 'border-border'"
                >
                  <lucide-icon [name]="emotion.iconName" [class]="'w-8 h-8 sm:w-10 sm:h-10 ' + emotion.color"></lucide-icon>
                  <span class="text-xs sm:text-sm font-medium">{{ emotion.label }}</span>
                </button>
              </div>
            </div>

            <!-- Content Input -->
            <div class="space-y-3">
              <h3 class="text-lg sm:text-xl font-semibold">{{ 'journal_prompt' | translate }}</h3>
              <textarea
                [(ngModel)]="content"
                [attr.placeholder]="'write_thoughts' | translate"
                class="w-full block min-h-[150px] sm:min-h-[180px] text-base sm:text-lg resize-none px-4 py-3 rounded-xl border-2 focus:outline-none transition-all"
                [class]="textSizeClass(textSize())"
                [style.borderColor]="'var(--border)'"
                [style.backgroundColor]="'var(--input-background)'"
                [style.color]="'var(--foreground)'"
                style="font-family: inherit; line-height: 1.6;"
              ></textarea>
            </div>

            <!-- Media Upload -->
            <div class="space-y-3">
               <h3 class="text-lg sm:text-xl font-semibold">{{ 'add_photo' | translate }}</h3>
               
               <div class="flex flex-wrap gap-3 sm:gap-4">
                 <!-- Upload Button -->
                 <button
                   type="button" 
                   (click)="fileInput.click()"
                   class="w-24 h-24 sm:w-28 sm:h-28 rounded-xl border-2 border-dashed border-border hover:border-primary flex flex-col items-center justify-center gap-2 text-muted-foreground hover:bg-muted hover:text-foreground transition-all"
                   [disabled]="uploading"
                 >
                   <lucide-icon name="camera" class="w-6 h-6 sm:w-7 sm:h-7"></lucide-icon>
                   <span class="text-xs sm:text-sm font-medium">{{ 'upload' | translate }}</span>
                 </button>
                 <input #fileInput type="file" accept="image/*" (change)="onFileSelected($event)" class="hidden">

                 <!-- Previews -->
                 <div *ngFor="let url of mediaUrls; let i = index" class="relative group w-24 h-24 sm:w-28 sm:h-28">
                    <img [src]="url | fileUrl" class="w-full h-full object-cover rounded-xl border-2 border-border">
                    <button 
                      type="button"
                      (click)="mediaUrls.splice(i, 1)"
                      class="absolute -top-2 -right-2 bg-destructive text-destructive-foreground rounded-full p-1.5 opacity-0 group-hover:opacity-100 transition-opacity shadow-md"
                    >
                      <lucide-icon name="plus" class="w-3 h-3 sm:w-4 sm:h-4 rotate-45"></lucide-icon>
                    </button>
                 </div>
               </div>
            </div>

            <!-- Actions -->
            <div class="flex flex-col sm:flex-row gap-3 pt-4">
              <button 
                ui-button 
                variant="outline" 
                class="flex-1 w-full" 
                (click)="showNewEntry = false"
              >
                {{ 'cancel' | translate }}
              </button>
              <button 
                ui-button 
                class="flex-1 w-full" 
                [disabled]="(!content && mediaUrls.length === 0) || uploading"
                (click)="handleSubmit()"
              >
                {{ 'save_entry' | translate }}
              </button>
            </div>
          </div>
        </ui-dialog-content>
      </ui-dialog>


    </div>
  `
})
export class JournalViewComponent implements OnInit {
  readonly textSize = input<string>('medium');
  @Input() onSpeak: (text: string) => void = () => { };

  private dataService = inject(DataService);
  private authService = inject(AuthService);

  entries$ = this.dataService.journalEntries$;
  loading$ = this.dataService.loadingJournal$;

  showNewEntry = false;
  content = '';
  selectedEmotion = '';
  mediaUrls: string[] = [];
  uploading = false;

  selectedDate = new Date();
  today = new Date();

  emotions = EMOTIONS;

  ngOnInit() {
    this.dataService.loadJournal();
  }

  get selectedDateEntries$() {
    return this.entries$.pipe(
      map((entries: JournalEntry[]) => entries.filter((entry: JournalEntry) => {
        const entryDate = new Date(entry.createdAt);
        return this.isSameDay(entryDate, this.selectedDate);
      }))
    );
  }

  isSameDay(date1: Date, date2: Date) {
    return date1.getFullYear() === date2.getFullYear() &&
      date1.getMonth() === date2.getMonth() &&
      date1.getDate() === date2.getDate();
  }

  goToPreviousDay() {
    const newDate = new Date(this.selectedDate);
    newDate.setDate(newDate.getDate() - 1);
    this.selectedDate = newDate;
  }

  goToNextDay() {
    const newDate = new Date(this.selectedDate);
    newDate.setDate(newDate.getDate() + 1);
    this.selectedDate = newDate;
  }

  goToToday() {
    this.selectedDate = new Date();
  }

  onDateSelected(event: any) {
    const value = event.target.value;
    if (value) {
      this.selectedDate = new Date(value);
    }
  }

  async onFileSelected(event: any) {
    const file = event.target.files?.[0];
    if (file) {
      this.handlePhotoUpload(file);
    }
    event.target.value = '';
  }

  async handlePhotoUpload(file: File) {
    this.uploading = true;

    // Create immediate preview
    const previewUrl = URL.createObjectURL(file);
    this.mediaUrls = [...this.mediaUrls, previewUrl];
    const previewIndex = this.mediaUrls.length - 1;

    try {
      const formData = new FormData();
      formData.append('file', file);
      const token = this.authService.accessTokenValue;

      const response = await fetch(
        `${API_BASE_URL}/upload`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`
          },
          body: formData
        }
      );

      if (response.ok) {
        const { url } = await response.json();
        // Replace preview URL with actual server URL
        const newUrls = [...this.mediaUrls];
        newUrls[previewIndex] = url;
        this.mediaUrls = newUrls;

        // Clean up blob URL
        URL.revokeObjectURL(previewUrl);
      } else {
        // Upload failed - remove preview
        this.mediaUrls = this.mediaUrls.filter((_, i) => i !== previewIndex);
        URL.revokeObjectURL(previewUrl);
        console.error('Upload failed');
      }
    } catch (error) {
      console.error('Error uploading photo:', error);
      // Remove preview on error
      this.mediaUrls = this.mediaUrls.filter((_, i) => i !== previewIndex);
      URL.revokeObjectURL(previewUrl);
    } finally {
      this.uploading = false;
    }
  }

  async handleSubmit() {
    if (!this.content && this.mediaUrls.length === 0) return;

    try {
      const token = this.authService.accessTokenValue;
      const response = await fetch(
        `${API_BASE_URL}/journal`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            content: this.content,
            emotion: this.selectedEmotion,
            mediaUrls: this.mediaUrls
          })
        }
      );

      if (response.ok) {
        this.content = '';
        this.selectedEmotion = '';
        this.mediaUrls = [];
        this.showNewEntry = false;

        // Refresh journal entries via DataService
        this.dataService.loadJournal(true);
      }
    } catch (error) {
      console.error('Error creating journal entry:', error);
    }
  }

  getEmotionIconName(emotion: string) {
    return this.emotions.find(e => e.value === emotion)?.iconName;
  }

  getEmotionColor(emotion: string) {
    return this.emotions.find(e => e.value === emotion)?.color || '';
  }

  textSizeClass(size: string) {
    return size === 'xl' ? 'text-xl' :
      size === 'large' ? 'text-lg' :
        size === 'medium' ? 'text-base' : 'text-sm';
  }

  isAudio(url: string) {
    return url.includes('.webm') || url.includes('.mp3') || url.includes('.wav') || url.includes('.m4a') || url.includes('audio');
  }

  isVideo(url: string) {
    return url.includes('.mp4') || url.includes('video') || (url.includes('.webm') && !this.isAudio(url));
  }
}
