import { Component, inject, OnInit, NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AuthService } from '../services/auth.service';
import { Router } from '@angular/router';
import { ButtonComponent } from './ui/button.component';
import { LucideAngularModule, ChevronLeft, Volume2, LogOut, ListTodo, BookOpen, MessageSquare, TrendingUp, Settings, Home, Globe } from 'lucide-angular';
import { TranslatePipe } from '../pipes/translate.pipe';
import { LanguageService } from '../services/language.service';
import { TaskListComponent } from './task-list.component';
import { JournalViewComponent } from './journal-view.component';
import { FeedbackPracticeComponent } from './feedback-practice.component';
import { ProgressViewComponent } from './progress-view.component';
import { PatientSettingsComponent } from './patient-settings.component';
import { API_BASE_URL } from '../config';
import { Settings as AppSettings } from '../services/data.service';

@NgModule({
  imports: [LucideAngularModule.pick({ ChevronLeft, Volume2, LogOut, ListTodo, BookOpen, MessageSquare, TrendingUp, Settings, Home, Globe })],
  exports: [LucideAngularModule]
})
export class IconsModule { }

@Component({
  selector: 'app-enhanced-patient-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    ButtonComponent,
    IconsModule,
    TranslatePipe,
    TaskListComponent,
    JournalViewComponent,
    FeedbackPracticeComponent,
    ProgressViewComponent,
    PatientSettingsComponent
  ],
  template: `
    <div class="min-h-screen flex flex-col" style="background-color: var(--background)">
      <!-- Header -->
      <header style="background-color: var(--foreground); border-bottom-width: 2px" class="px-4 py-4 md:py-6 sticky top-0 z-50 shadow-md flex-none">
        <div class="max-w-7xl mx-auto w-full flex items-center justify-between gap-4">
          <!-- Left Side: Back Button & Greeting -->
          <div class="flex items-center gap-3 flex-1 min-w-0">

            <div class="min-w-0">
              <h1 [ngClass]="textSizeClass()" class="leading-tight truncate font-bold" style="color: var(--background)">
                {{ activeView === 'menu' ? (('hello' | translate) + ', ' + (user?.name || '') + '!') : ((currentViewLabel() || '') | translate) }}
              </h1>
              <p *ngIf="activeView === 'menu'" class="truncate opacity-80" [ngClass]="settings.textSize === 'xl' ? 'text-lg' : 'text-sm md:text-base'" style="color: var(--background)">
               {{ 'lets_see_today' | translate }}
              </p>
            </div>
          </div>

          <!-- Right Side: Controls -->
          <div class="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              ui-button
              variant="outline"
              (click)="languageService.toggleLanguage()"
              class="gap-2"
              style="border-color: var(--background); color: var(--background); background-color: transparent"
            >
              <lucide-icon name="globe" class="w-5 h-5 sm:w-6 sm:h-6"></lucide-icon>
              <span class="text-sm font-medium">{{ languageService.currentLang() === 'en' ? 'DE' : 'EN' }}</span>
            </button>
            <button
              *ngIf="settings.textToSpeech"
              ui-button
              variant="outline"
              (click)="speak(activeView === 'menu' ? (languageService.translate('hello') + ' ' + (user?.name || '') + '! ' + languageService.translate('lets_see_today')) : languageService.translate(currentViewLabel() || ''))"
              class="gap-2"
              style="border-color: var(--background); color: var(--background); background-color: transparent"
            >
              <lucide-icon name="volume-2" class="w-5 h-5 sm:w-6 sm:h-6"></lucide-icon>
            </button>
            <button
              ui-button
              variant="outline"
              (click)="signOut()"
              class="gap-2"
              style="border-color: var(--background); color: var(--background); background-color: transparent"
            >
              <lucide-icon name="log-out" class="w-5 h-5 sm:w-6 sm:h-6"></lucide-icon>
              <span class="hidden sm:inline">{{ 'sign_out' | translate }}</span>
            </button>
          </div>
        </div>
      </header>

      <!-- Main Content -->
      <main class="flex-1 w-full max-w-4xl mx-auto p-4 md:p-6 pt-8 pb-28 flex flex-col">
        <div *ngIf="activeView === 'menu'; else contentView" class="grid grid-cols-1 md:grid-cols-2 gap-6 w-full">
          <button
            *ngFor="let item of navItems"
            (click)="setActiveView(item.id); speak(languageService.translate(item.label))"
            class="group relative p-8 rounded-2xl border-4 transition-all hover:scale-[1.02] active:scale-[0.98] flex flex-row items-center gap-6 shadow-sm hover:shadow-xl h-auto min-h-[160px] text-left w-full cursor-pointer"
            style="border-color: var(--foreground); background-color: var(--card); color: var(--foreground)"
          >
            <div class="p-4 rounded-xl bg-foreground/5 group-hover:bg-foreground/10 transition-colors">
              <lucide-icon [name]="item.iconName" class="w-12 h-12 md:w-16 md:h-16" [strokeWidth]="2"></lucide-icon>
            </div>
            <div class="flex flex-col gap-1">
              <span [class]="textSizeClass() + ' font-bold leading-tight'">{{ item.label | translate }}</span>
              <span class="text-base opacity-80 font-medium">{{ 'tap_to_open' | translate }}</span>
            </div>
            <div class="absolute right-6 opacity-0 group-hover:opacity-100 transition-opacity">
              <lucide-icon name="chevron-left" class="w-8 h-8 rotate-180"></lucide-icon>
            </div>
          </button>
        </div>

        <ng-template #contentView>
          <div [class]="textSizeClass()">
            <app-task-list *ngIf="activeView === 'tasks'" [textSize]="settings.textSize" [onSpeak]="speak.bind(this)"></app-task-list>
            <app-journal-view *ngIf="activeView === 'journal'" [textSize]="settings.textSize" [onSpeak]="speak.bind(this)"></app-journal-view>
            <app-feedback-practice *ngIf="activeView === 'practice'" [textSize]="settings.textSize" [onSpeak]="speak.bind(this)"></app-feedback-practice>
            <app-progress-view *ngIf="activeView === 'progress'" [userId]="user!.id" [textSize]="settings.textSize" [onSpeak]="speak.bind(this)"></app-progress-view>
            <app-patient-settings 
              *ngIf="activeView === 'settings'" 
              [initialSettings]="settings"
              (settingsChange)="updateSettings($event)"
            ></app-patient-settings>
          </div>
        </ng-template>
      </main>

      <!-- Floating Home Button (WhatsApp Style) -->
      <button
        *ngIf="activeView !== 'menu'"
        (click)="setActiveView('menu')"
        class="fixed bottom-4 right-4 z-50 w-16 h-16 rounded-full shadow-xl flex items-center justify-center transition-transform hover:scale-110 active:scale-95 focus:outline-none focus:ring-4 focus:ring-primary/50"
        style="background-color: var(--primary); color: var(--primary-foreground); position: fixed; bottom: 20px; right: 20px; top: auto; z-index: 9999;"
        aria-label="Return to Home"
      >
        <lucide-icon name="home" class="w-8 h-8"></lucide-icon>
      </button>
    </div>
  `
})
export class EnhancedPatientDashboardComponent implements OnInit {
  private authService = inject(AuthService);
  private router = inject(Router);
  public languageService = inject(LanguageService);

  user = this.authService.currentUserValue;
  activeView = 'menu';
  settings: AppSettings = {
    textSize: 'large',
    highContrast: false,
    voiceEnabled: true,
    textToSpeech: true
  };

  navItems = [
    { id: 'tasks', label: 'tasks', iconName: 'list-todo' },
    { id: 'journal', label: 'journal', iconName: 'book-open' },
    { id: 'practice', label: 'feedback', iconName: 'message-square' },
    { id: 'progress', label: 'progress', iconName: 'trending-up' },
    { id: 'settings', label: 'settings', iconName: 'settings' }
  ];

  ngOnInit() {
    this.authService.user$.subscribe(user => {
      this.user = user;
    });
    this.fetchSettings();
  }

  async fetchSettings() {
    try {
      const token = this.authService.accessTokenValue;
      const response = await fetch(
        `${API_BASE_URL}/settings`,
        {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        }
      );

      if (response.ok) {
        const { settings: fetchedSettings } = await response.json();
        this.settings = fetchedSettings;
      }
    } catch (error) {
      console.error('Error fetching settings:', error);
    }
  }

  speak(text: string) {
    try {
      if (this.settings.textToSpeech && 'speechSynthesis' in window) {
        // Cancel any ongoing speech
        window.speechSynthesis.cancel();

        const utterance = new SpeechSynthesisUtterance(text);
        const targetLang = this.languageService.currentLang() === 'de' ? 'de-DE' : 'en-US';
        utterance.lang = targetLang;
        utterance.rate = 0.9;
        utterance.pitch = 1;

        // Explicitly try to select a voice for the language
        const voices = window.speechSynthesis.getVoices();
        if (voices.length > 0) {
          const voice = voices.find(v => v.lang.startsWith(this.languageService.currentLang() === 'de' ? 'de' : 'en'));
          if (voice) {
            utterance.voice = voice;
          }
        } else {
          // If voices aren't loaded yet (Chrome), wait for them
          window.speechSynthesis.onvoiceschanged = () => {
            const updatedVoices = window.speechSynthesis.getVoices();
            const voice = updatedVoices.find(v => v.lang.startsWith(this.languageService.currentLang() === 'de' ? 'de' : 'en'));
            if (voice) {
              utterance.voice = voice;
            }
            window.speechSynthesis.speak(utterance);
          };
          // Don't speak immediately if waiting for voices, or do? 
          // Better to return and let the event handler handle it to avoid speaking with wrong voice first.
          // But 'onvoiceschanged' might not fire if they are already loaded. 
          // The check `voices.length > 0` handles the already loaded case.
          return;
        }

        window.speechSynthesis.speak(utterance);
      }
    } catch (error) {
      console.error('Error in text-to-speech:', error);
    }
  }

  setActiveView(view: string) {
    console.log('Setting active view to:', view);
    this.activeView = view;
  }

  signOut() {
    this.authService.signOut();
    this.router.navigate(['/login']);
  }

  updateSettings(newSettings: AppSettings) {
    this.settings = newSettings;
  }

  textSizeClass() {
    return this.settings.textSize === 'xl' ? 'text-xl' :
      this.settings.textSize === 'large' ? 'text-lg' :
        this.settings.textSize === 'medium' ? 'text-base' : 'text-sm';
  }

  currentViewLabel() {
    return this.navItems.find(item => item.id === this.activeView)?.label;
  }
}
