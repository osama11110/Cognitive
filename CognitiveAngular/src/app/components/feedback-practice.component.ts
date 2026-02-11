import { Component, Input, inject, OnInit, ViewChild, ElementRef, input, NgModule, ChangeDetectorRef, NgZone } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DomSanitizer, SafeUrl } from '@angular/platform-browser';
import { AuthService } from '../services/auth.service';
import { DataService } from '../services/data.service';
import { CardComponent } from './ui/card.component';
import { ButtonComponent } from './ui/button.component';
import { LucideAngularModule, Camera, Mic, Square, Video, Check, Sparkles } from 'lucide-angular';
import { TranslatePipe } from '../pipes/translate.pipe';
import { FileUrlPipe } from '../pipes/file-url.pipe';
import { LanguageService } from '../services/language.service';
import { API_BASE_URL } from '../config';

@NgModule({
  imports: [LucideAngularModule.pick({ Camera, Mic, Square, Video, Check, Sparkles })],
  exports: [LucideAngularModule]
})
export class IconsModule { }

const PRESET_SENTENCES = [
  // Basic Needs (Most Important)
  { text: "sentence_help", icon: "🤝" },
  { text: "sentence_help_now", icon: "🔴" },
  { text: "sentence_hungry", icon: "🍽️" },
  { text: "sentence_tired", icon: "😴" },
  { text: "sentence_rest", icon: "🛋️" },
  { text: "sentence_break", icon: "⏸️" },
  { text: "sentence_bathroom", icon: "🚻" },

  // Feelings & Emotions
  { text: "sentence_happy", icon: "😊" },
  { text: "sentence_sad", icon: "😢" },
  { text: "sentence_scared", icon: "😨" },
  { text: "sentence_uncomfortable", icon: "😣" },
  { text: "sentence_confused", icon: "😕" },
  { text: "sentence_excited", icon: "🤩" },

  // Social Interactions
  { text: "sentence_yes", icon: "✅" },
  { text: "sentence_no", icon: "🚫" },
  { text: "sentence_like", icon: "👍" },
  { text: "sentence_dislike", icon: "👎" },
  { text: "sentence_thank_you", icon: "🙏" },
  { text: "sentence_understand", icon: "❓" }
];

@Component({
  selector: 'app-feedback-practice',
  standalone: true,
  imports: [
    CommonModule,
    CardComponent,
    ButtonComponent,
    IconsModule,
    IconsModule,
    TranslatePipe,
    FileUrlPipe
  ],
  template: `
    <div class="space-y-6">
      <div>
        <h2 class="mb-2">{{ 'practice_sharing' | translate }}</h2>
        <p class="text-muted-foreground">
          {{ 'practice_desc' | translate }}
        </p>
      </div>

      <ui-card class="p-6 bg-card">
        <h3 class="mb-4">{{ 'choose_sentence' | translate }}</h3>
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <button
            *ngFor="let sentence of presetSentences"
            (click)="handleSentenceClick(sentence.text)"
            [class]="'p-4 sm:p-5 rounded-lg border-2 text-left transition-all ' + (selectedSentence === sentence.text ? 'border-primary bg-primary/10' : 'border-border bg-card hover:border-primary/50')"
          >
            <div class="flex items-center gap-3">
              <span style="font-size: 1.75em">{{ sentence.icon }}</span>
              <p [class]="textSizeClass(textSize())" class="leading-tight">{{ sentence.text | translate }}</p>
            </div>
          </button>
        </div>
      </ui-card>

      <ui-card class="p-6 bg-card">
        <h3 class="mb-4">{{ 'take_photo' | translate }}</h3>

        <div *ngIf="photoUrl; else noPhoto" class="space-y-4">
          <img [src]="photoUrl | fileUrl" alt="Your photo" class="rounded-lg max-w-md mx-auto w-full" />
          <button ui-button variant="outline" (click)="photoUrl = ''" class="w-full">
            {{ 'take_another_photo' | translate }}
          </button>
        </div>

        <ng-template #noPhoto>
          <label class="block">
            <input
              type="file"
              accept="image/*"
              capture="environment"
              class="hidden"
              (change)="onPhotoSelected($event)"
              [disabled]="isUploading"
            />
            <div class="border-2 border-dashed border-border rounded-lg p-12 text-center cursor-pointer hover:border-primary/50 transition-colors bg-card">
              <lucide-icon name="camera" class="w-16 h-16 mx-auto mb-4 text-muted-foreground"></lucide-icon>
              <p class="text-muted-foreground">
                {{ isUploading ? ('uploading' | translate) : ('tap_take_photo' | translate) }}
              </p>
            </div>
          </label>
        </ng-template>
      </ui-card>

      <ui-card class="p-6 bg-card">
        <h3 class="mb-4">{{ 'record_feelings' | translate }}</h3>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <!-- Audio Recording -->
          <div class="space-y-3">
            <div *ngIf="hasAudio; else noAudio" class="space-y-3">
              <div class="border-2 border-border rounded-lg p-4 bg-background">
                <audio [src]="audioUrl" controls class="w-full"></audio>
              </div>

              <div class="space-y-2">
                <button ui-button variant="outline" (click)="handleTryAgain('audio')" class="w-full gap-2" [disabled]="isSendingToCaregiver || saved">
                  <lucide-icon name="mic" class="w-5 h-5"></lucide-icon>
                  {{ 'try_again' | translate }}
                </button>

                <button ui-button variant="default" (click)="handleSendToCaregiver('audio')" class="w-full gap-2 bg-chart-2 hover:bg-chart-2/90" [disabled]="isSendingToCaregiver || saved">
                  {{ isSendingToCaregiver ? ('sending' | translate) : ('send_caregiver' | translate) }}
                </button>
              </div>
            </div>

            <ng-template #noAudio>
              <button
                ui-button
                [variant]="isRecording && recordingType === 'audio' ? 'default' : 'outline'"
                (click)="toggleRecording('audio')"
                [disabled]="(isRecording && recordingType !== 'audio') || isUploading"
                class="w-full h-32 flex flex-col gap-3"
              >
                <lucide-icon [name]="isRecording && recordingType === 'audio' ? 'square' : 'mic'" class="w-12 h-12"></lucide-icon>
                <span>{{ isRecording && recordingType === 'audio' ? ('stop_recording' | translate) : (isProcessing && recordingType === 'audio' ? ('processing' | translate) : ('record_voice' | translate)) }}</span>
              </button>
            </ng-template>
          </div>

          <!-- Video Recording -->
          <div class="space-y-3">
            <div *ngIf="hasVideo; else noVideo" class="space-y-3">
              <div class="border-2 border-border rounded-lg overflow-hidden bg-background">
                <video [src]="videoUrl" controls class="w-full"></video>
              </div>

              <div class="space-y-2">
                <button ui-button variant="outline" (click)="handleTryAgain('video')" class="w-full gap-2" [disabled]="isSendingToCaregiver || saved">
                  <lucide-icon name="video" class="w-5 h-5"></lucide-icon>
                  {{ 'try_again' | translate }}
                </button>

                <button ui-button variant="default" (click)="handleSendToCaregiver('video')" class="w-full gap-2 bg-chart-2 hover:bg-chart-2/90" [disabled]="isSendingToCaregiver || saved">
                  {{ isSendingToCaregiver ? ('sending' | translate) : ('send_caregiver' | translate) }}
                </button>
              </div>
            </div>

            <ng-template #noVideo>
              <!-- Live Preview -->
              <div *ngIf="isRecording && recordingType === 'video'" class="mb-4 border-2 border-primary rounded-lg overflow-hidden bg-black aspect-video relative">
                <video #videoPreview autoplay muted playsinline class="w-full h-full object-cover transform scale-x-[-1]"></video>
                <div class="absolute top-4 right-4 w-4 h-4 rounded-full bg-red-500 animate-pulse shadow-lg"></div>
              </div>

              <button
                ui-button
                [variant]="isRecording && recordingType === 'video' ? 'default' : 'outline'"
                (click)="toggleRecording('video')"
                [disabled]="(isRecording && recordingType !== 'video') || isUploading"
                class="w-full h-32 flex flex-col gap-3"
              >
                <lucide-icon [name]="isRecording && recordingType === 'video' ? 'square' : 'video'" class="w-12 h-12"></lucide-icon>
                <span>{{ isRecording && recordingType === 'video' ? ('stop_recording' | translate) : (isProcessing && recordingType === 'video' ? ('processing' | translate) : ('record_video' | translate)) }}</span>
              </button>
            </ng-template>
          </div>
        </div>

        <div *ngIf="isRecording" class="mt-4 p-4 rounded-lg bg-destructive/10 border-2 border-destructive text-center">
          <div class="flex items-center justify-center gap-2">
            <div class="w-3 h-3 rounded-full bg-destructive animate-pulse"></div>
            <p>{{ 'recording_progress' | translate }}</p>
          </div>
        </div>

        <div *ngIf="isProcessing" class="mt-4 p-4 rounded-lg bg-primary/10 border-2 border-primary text-center">
          <div class="flex items-center justify-center gap-2">
            <div class="w-3 h-3 rounded-full bg-primary animate-pulse"></div>
            <p>{{ 'processing' | translate }}</p>
          </div>
        </div>

        <div *ngIf="isUploading || isSendingToCaregiver" class="mt-4 p-4 rounded-lg bg-primary/10 border-2 border-primary text-center">
          <p>{{ 'uploading_recording' | translate }}</p>
        </div>

        <div *ngIf="recordingError" class="mt-4 p-4 rounded-lg bg-destructive/10 border-2 border-destructive">
          <p class="text-destructive mb-2">⚠️ {{ 'recording_error' | translate }}</p>
          <p class="text-muted-foreground">{{ recordingError }}</p>
          <button ui-button variant="outline" (click)="recordingError = ''" class="mt-3 w-full">
            {{ 'try_again' | translate }}
          </button>
        </div>
      </ui-card>

      <ui-card *ngIf="selectedSentence || hasAudio || hasVideo || photoUrl" class="p-6 bg-primary/10 border-primary">
        <h3 class="mb-4">{{ 'your_practice_message' | translate }}</h3>

        <div class="space-y-4">
          <div *ngIf="selectedSentence" class="p-4 rounded-lg bg-card">
            <p class="text-center">{{ selectedSentence | translate }}</p>
          </div>

          <img *ngIf="photoUrl" [src]="photoUrl | fileUrl" alt="Your feeling" class="rounded-lg max-w-sm mx-auto" />
          <audio *ngIf="hasAudio" [src]="audioUrl" controls class="w-full"></audio>
          <video *ngIf="hasVideo" [src]="videoUrl" controls class="w-full"></video>

          <button ui-button (click)="handleSaveFeedback()" class="w-full" [disabled]="saved || isSaving">
            {{ isSaving ? ('saving' | translate) : (saved ? ('practice_saved' | translate) : ('save_practice' | translate)) }}
          </button>

          <p class="text-center text-muted-foreground">
            {{ 'practice_help_text' | translate }}
          </p>
        </div>
      </ui-card>

      <ui-card class="p-6 bg-card border-chart-2">
        <div class="flex gap-4">
          <div style="font-size: 2.5em">💡</div>
          <div>
            <h4 class="mb-2">{{ 'remember' | translate }}</h4>
            <p class="text-muted-foreground">
              {{ 'practice_safe_space' | translate }}
            </p>
          </div>
        </div>
      </ui-card>

      <!-- Success Popup -->
      <div *ngIf="showSuccessPopup" class="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm animate-in fade-in duration-200">
        <div class="bg-card border-2 border-primary/20 shadow-2xl rounded-3xl p-8 max-w-sm w-full text-center transform animate-in zoom-in-95 duration-200 relative overflow-hidden">
          <!-- Background decoration -->
          <div class="absolute inset-0 bg-gradient-to-b from-primary/10 to-transparent pointer-events-none"></div>
          
          <div class="relative z-10 flex flex-col items-center gap-6">
            <div class="w-24 h-24 rounded-full bg-primary/20 flex items-center justify-center mb-2 animate-bounce">
              <lucide-icon name="check" class="w-12 h-12 text-primary" [strokeWidth]="3"></lucide-icon>
            </div>
            
            <div class="space-y-2">
              <h3 class="text-3xl font-bold text-foreground flex items-center justify-center gap-2">
                {{ 'sent' | translate }} <lucide-icon name="sparkles" class="w-6 h-6 text-yellow-500 animate-pulse"></lucide-icon>
              </h3>
              <p class="text-xl text-muted-foreground">
                {{ 'sent_desc' | translate }}
              </p>
            </div>

            <button 
              ui-button 
              (click)="showSuccessPopup = false"
              class="w-full py-6 text-xl font-semibold rounded-xl shadow-lg hover:scale-105 transition-transform"
            >
              {{ 'awesome' | translate }}
            </button>
          </div>
        </div>
      </div>
    </div>
  `
})
export class FeedbackPracticeComponent {
  readonly textSize = input<string>('medium');
  @Input() onSpeak: (text: string) => void = () => { };

  presetSentences = PRESET_SENTENCES;
  selectedSentence = '';
  photoUrl = '';
  audioUrl: SafeUrl | string = '';
  videoUrl: SafeUrl | string = '';
  hasAudio = false;
  hasVideo = false;
  isUploading = false;

  isSendingToCaregiver = false;
  saved = false;
  isRecording = false;
  isProcessing = false;
  recordingType: 'audio' | 'video' | null = null;
  recordingError = '';
  savedToJournal = false;
  sentToCaregiver = false;
  showSuccessPopup = false;

  @ViewChild('videoPreview') videoPreview: ElementRef<HTMLVideoElement> | null = null;

  private mediaRecorder: MediaRecorder | null = null;
  private stream: MediaStream | null = null;
  private chunks: Blob[] = [];
  private audioBlob: Blob | null = null;
  private videoBlob: Blob | null = null;
  private authService = inject(AuthService);
  private dataService = inject(DataService);
  private cdr = inject(ChangeDetectorRef);

  private ngZone = inject(NgZone);
  private sanitizer = inject(DomSanitizer);
  public languageService = inject(LanguageService);

  handleSentenceClick(sentenceKey: string) {
    this.selectedSentence = sentenceKey;
    const translatedText = this.languageService.translate(sentenceKey);
    this.onSpeak(translatedText);
  }

  async onPhotoSelected(event: any) {
    const file = event.target.files?.[0];
    if (file) {
      this.handlePhotoUpload(file);
    }
  }

  async handlePhotoUpload(file: File) {
    this.isUploading = true;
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
        this.ngZone.run(() => {
          this.photoUrl = url;
          this.isUploading = false;
          this.cdr.detectChanges();
        });
      }
    } catch (error) {
      console.error('Error uploading photo:', error);
    } finally {
      this.ngZone.run(() => {
        this.isUploading = false;
        this.cdr.detectChanges();
      });
    }
  }

  async toggleRecording(type: 'audio' | 'video') {
    console.log('Toggle recording:', type, 'Current state:', this.isRecording, this.recordingType);
    if (this.isRecording && this.recordingType === type) {
      this.stopRecording();
    } else if (!this.isRecording) {
      await this.startRecording(type);
    }
  }

  async startRecording(type: 'audio' | 'video') {
    this.recordingError = '';
    this.recordingType = type;
    this.isRecording = true;
    this.chunks = [];
    this.audioUrl = '';
    this.videoUrl = '';
    this.hasAudio = false;
    this.hasVideo = false;
    this.audioBlob = null;
    this.videoBlob = null;

    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Your browser does not support audio/video recording.');
      }

      const constraints = type === 'audio'
        ? { audio: true }
        : { audio: true, video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } } };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      this.stream = stream;

      // Attach stream to preview if video
      if (type === 'video') {
        this.cdr.detectChanges(); // Ensure element exists
        setTimeout(() => {
          if (this.videoPreview?.nativeElement) {
            console.log('Attaching stream to preview');
            this.videoPreview.nativeElement.srcObject = stream;
          }
        }, 0);
      }

      const options = { mimeType: type === 'audio' ? 'audio/webm' : 'video/webm' };

      // Check if mimeType is supported
      if (!MediaRecorder.isTypeSupported(options.mimeType)) {
        console.warn(`${options.mimeType} is not supported, trying default`);
        // Try generic types
        if (type === 'audio') {
          if (MediaRecorder.isTypeSupported('audio/mp4')) options.mimeType = 'audio/mp4';
          else if (MediaRecorder.isTypeSupported('audio/ogg')) options.mimeType = 'audio/ogg';
          else delete (options as any).mimeType; // Fallback to browser default
        } else {
          if (MediaRecorder.isTypeSupported('video/mp4')) options.mimeType = 'video/mp4';
          else delete (options as any).mimeType;
        }
      }

      this.mediaRecorder = (options as any).mimeType ? new MediaRecorder(stream, options) : new MediaRecorder(stream);

      this.mediaRecorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          this.chunks.push(event.data);
        }
      };

      this.mediaRecorder.onstop = () => {
        this.ngZone.run(() => {
          setTimeout(() => {
            console.log('Recorder stopped, processing chunks:', this.chunks.length);

            // Create blob
            const mimeType = this.mediaRecorder?.mimeType || (type === 'audio' ? 'audio/webm' : 'video/webm');
            const blob = new Blob(this.chunks, { type: mimeType });
            console.log('Created blob size:', blob.size, 'type:', mimeType);

            if (blob.size === 0) {
              console.error('Recording failed: Empty blob');
              this.recordingError = 'Recording failed (empty audio/video). Please try again.';
              this.isRecording = false;
              this.isProcessing = false;
              this.cdr.detectChanges();
              return;
            }

            const url = URL.createObjectURL(blob);
            const safeUrl = this.sanitizer.bypassSecurityTrustUrl(url);

            if (type === 'audio') {
              this.audioUrl = safeUrl;
              this.audioBlob = blob;
              this.hasAudio = true;
            } else {
              this.videoUrl = safeUrl;
              this.videoBlob = blob;
              this.hasVideo = true;
            }

            this.isRecording = false;
            this.isProcessing = false;

            // Stop tracks here to ensure we don't cut off early
            if (this.stream) {
              this.stream.getTracks().forEach(track => track.stop());
            }

            // Trigger change detection automatically via Zone.js + setTimeout
            this.cdr.detectChanges();
          }, 100); // Slight delay to ensure all chunks are processed
        });
      };

      this.mediaRecorder.start(1000);
    } catch (error: any) {
      console.error('Error starting recording:', error);
      this.recordingError = 'Could not access microphone/camera. ' + error.message;
      this.isRecording = false;
      this.recordingType = null;
    }
  }

  stopRecording() {
    console.log('Stopping recording...');
    // Don't set isRecording = false here. Let onstop handle it.
    // This ensures the UI shows "Recording" or "Processing" until we actually have the data.

    if (this.mediaRecorder && this.mediaRecorder.state !== 'inactive') {
      this.isProcessing = true;
      this.mediaRecorder.stop();
    } else {
      // If already inactive, force cleanup
      this.isRecording = false;
      this.isProcessing = false;
      if (this.stream) {
        this.stream.getTracks().forEach(track => track.stop());
      }
    }
  }

  handleTryAgain(type: 'audio' | 'video') {
    if (type === 'audio') {
      this.audioUrl = '';
      this.hasAudio = false;
      this.audioBlob = null;
    } else {
      this.videoUrl = '';
      this.hasVideo = false;
      this.videoBlob = null;
    }
  }

  async uploadMedia(blob: Blob): Promise<string | null> {
    if (blob.size === 0) {
      console.error('Cannot upload empty blob');
      return null;
    }

    try {
      const file = new File([blob], `recording-${Date.now()}.webm`, { type: blob.type });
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
        return url;
      }
      return null;
    } catch (error) {
      console.error('Error uploading media:', error);
      return null;
    }
  }



  async handleSendToCaregiver(type: 'audio' | 'video') {
    const blob = type === 'audio' ? this.audioBlob : this.videoBlob;
    if (!blob) return;

    this.isSendingToCaregiver = true;
    try {
      const url = await this.uploadMedia(blob);
      if (!url) throw new Error('Upload failed');

      const token = this.authService.accessTokenValue;
      const feedbackResponse = await fetch(
        `${API_BASE_URL}/feedback`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            type: 'practice',
            sentence: `Practice ${type} recording`,
            mediaUrl: url
          })
        }
      );

      if (feedbackResponse.ok) {
        this.sentToCaregiver = true;
        this.showSuccessPopup = true;
        this.cdr.detectChanges();

        setTimeout(() => {
          this.sentToCaregiver = false;
          this.showSuccessPopup = false;
          this.cdr.detectChanges();
        }, 3000);
      }
    } catch (error) {
      console.error('Error sending to caregiver:', error);
    } finally {
      this.isSendingToCaregiver = false;
      this.cdr.detectChanges();
    }
  }

  isSaving = false;

  async handleSaveFeedback() {
    console.log('handleSaveFeedback called');
    console.log('State:', {
      selectedSentence: this.selectedSentence,
      photoUrl: this.photoUrl,
      hasAudio: this.hasAudio,
      hasVideo: this.hasVideo,
      audioBlobSize: this.audioBlob?.size,
      videoBlobSize: this.videoBlob?.size
    });

    if (!this.selectedSentence && !this.photoUrl && !this.hasAudio && !this.hasVideo) {
      console.warn('Nothing to save');
      return;
    }

    this.isSaving = true;
    this.saved = false;

    try {
      const token = this.authService.accessTokenValue;
      let mediaUrl = this.photoUrl;

      // Upload audio/video if present and no photo
      if (!mediaUrl) {
        if (this.hasAudio && this.audioBlob) {
          console.log('Uploading audio blob...');
          const url = await this.uploadMedia(this.audioBlob);
          if (url) {
            mediaUrl = url;
            console.log('Audio uploaded, url:', url);
          } else {
            console.error('Audio upload failed');
          }
        } else if (this.hasVideo && this.videoBlob) {
          console.log('Uploading video blob...');
          const url = await this.uploadMedia(this.videoBlob);
          if (url) {
            mediaUrl = url;
            console.log('Video uploaded, url:', url);
          } else {
            console.error('Video upload failed');
          }
        }
      }

      const payload = {
        type: 'practice',
        sentence: this.selectedSentence ? this.languageService.translate(this.selectedSentence) : (this.hasAudio ? 'Audio Practice' : 'Video Practice'),
        mediaUrl: mediaUrl
      };
      console.log('Sending feedback payload:', payload);

      const [feedbackResponse, journalResponse] = await Promise.all([
        fetch(
          `${API_BASE_URL}/feedback`,
          {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify(payload)
          }
        ),
        fetch(
          `${API_BASE_URL}/journal`,
          {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({
              content: payload.sentence,
              emotion: 'neutral',
              mediaUrls: mediaUrl ? [mediaUrl] : []
            })
          }
        )
      ]);

      if (feedbackResponse.ok && journalResponse.ok) {
        console.log('Feedback and Journal saved successfully');
        this.saved = true;
        this.dataService.loadJournal(true); // Refresh journal
        setTimeout(() => {
          this.saved = false;
          this.cdr.detectChanges();
        }, 2000);
      } else {
        console.error('Save failed:',
          !feedbackResponse.ok ? `Feedback: ${feedbackResponse.status}` : '',
          !journalResponse.ok ? `Journal: ${journalResponse.status}` : ''
        );
      }
    } catch (error) {
      console.error('Error saving feedback:', error);
    } finally {
      this.isSaving = false;
      this.cdr.detectChanges();
    }
  }

  textSizeClass(size: string) {
    return size === 'xl' ? 'text-xl' :
      size === 'large' ? 'text-lg' :
        size === 'medium' ? 'text-base' : 'text-sm';
  }
}
