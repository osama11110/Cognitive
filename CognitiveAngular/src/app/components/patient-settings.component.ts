import { Component, inject, OnInit, NgModule, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AuthService } from '../services/auth.service';
import { CardComponent } from './ui/card.component';
import { SwitchComponent } from './ui/switch.component';
import { LucideAngularModule, Type, Eye, Volume2 } from 'lucide-angular';
import { TranslatePipe } from '../pipes/translate.pipe';
import { LanguageService } from '../services/language.service';
import { API_BASE_URL } from '../config';
import { Settings } from '../services/data.service';

@NgModule({
  imports: [LucideAngularModule.pick({ Type, Eye, Volume2 })],
  exports: [LucideAngularModule]
})
export class IconsModule { }

@Component({
  selector: 'app-patient-settings',
  standalone: true,
  imports: [
    CommonModule,
    CardComponent,
    SwitchComponent,
    IconsModule,
    TranslatePipe
  ],
  template: `
    <div class="space-y-6">
      <h2 style="color: var(--foreground)">{{ 'settings' | translate }}</h2>

      <ui-card class="p-6" style="background-color: var(--card); border-width: 2px; border-color: var(--foreground)">
        <div class="space-y-6">
          <!-- Text Size -->
          <div>
            <div class="flex items-center gap-3 mb-4">
              <lucide-icon name="type" class="w-6 h-6" style="color: var(--foreground)"></lucide-icon>
              <h3 style="color: var(--foreground)">{{ 'text_size' | translate }}</h3>
            </div>
            <div class="grid gap-3">
              <button
                *ngFor="let size of textSizes"
                (click)="updateSetting('textSize', size.value)"
                class="p-4 rounded-lg border-2 text-left transition-all cursor-pointer"
                [style.border-color]="settings.textSize === size.value ? 'var(--foreground)' : 'var(--border)'"
                [style.background-color]="settings.textSize === size.value ? 'var(--foreground)' : 'transparent'"
                [style.color]="settings.textSize === size.value ? 'var(--background)' : 'var(--foreground)'"
                [style.font-size]="size.value === 'medium' ? 'var(--text-base)' : size.value === 'large' ? 'var(--text-lg)' : 'var(--text-xl)'"
                style="font-family: 'Inter, sans-serif'; font-weight: 400"
              >
                {{ size.label | translate }} - {{ 'sample_text' | translate }}
              </button>
            </div>
          </div>

          <!-- High Contrast -->
          <div 
            class="flex items-center justify-between p-4 rounded-lg border-2" 
            [style.border-color]="'var(--foreground)'"
            [style.background-color]="settings.highContrast ? 'var(--foreground)' : 'transparent'"
          >
            <div class="flex items-center gap-3">
              <lucide-icon name="eye" class="w-6 h-6" [style.color]="settings.highContrast ? 'var(--background)' : 'var(--foreground)'"></lucide-icon>
              <div>
                <h4 [style.color]="settings.highContrast ? 'var(--background)' : 'var(--foreground)'">{{ 'high_contrast' | translate }}</h4>
                <p [style.color]="settings.highContrast ? 'var(--background)' : 'var(--foreground)'" style="opacity: 0.6">
                  {{ (settings.highContrast ? 'high_contrast_enabled' : 'high_contrast_desc') | translate }}
                </p>
              </div>
            </div>
            <ui-switch
              [checked]="settings.highContrast"
              (checkedChange)="updateSetting('highContrast', $event)"
            ></ui-switch>
          </div>

          <!-- Text to Speech -->
          <div class="flex items-center justify-between p-4 rounded-lg border-2" style="border-color: var(--foreground)">
            <div class="flex items-center gap-3">
              <lucide-icon name="volume-2" class="w-6 h-6" style="color: var(--foreground)"></lucide-icon>
              <div>
                <h4 style="color: var(--foreground)">{{ 'text_to_speech' | translate }}</h4>
                <p style="color: var(--foreground); opacity: 0.6">{{ 'text_to_speech_desc' | translate }}</p>
              </div>
            </div>
            <ui-switch
              [checked]="settings.textToSpeech"
              (checkedChange)="updateSetting('textToSpeech', $event)"
            ></ui-switch>
          </div>
        </div>
      </ui-card>

      <ui-card class="p-6" style="background-color: var(--foreground); color: var(--background)">
        <p>
          {{ 'settings_help' | translate }}
        </p>
      </ui-card>
    </div>
  `
})
export class PatientSettingsComponent implements OnInit {
  @Input() initialSettings?: Settings;
  @Output() settingsChange = new EventEmitter<Settings>();

  settings: Settings = {
    textSize: 'large',
    highContrast: false,
    voiceEnabled: true,
    textToSpeech: true
  };
  saving = false;

  textSizes = [
    { value: 'medium', label: 'size_medium', class: 'text-base' },
    { value: 'large', label: 'size_large', class: 'text-lg' },
    { value: 'xl', label: 'size_xl', class: 'text-xl' }
  ];

  private authService = inject(AuthService);
  public languageService = inject(LanguageService);

  ngOnInit() {
    if (this.initialSettings) {
      this.settings = { ...this.initialSettings };
      this.applySettings();
    } else {
      this.fetchSettings();
    }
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
        if (fetchedSettings) {
          this.settings = fetchedSettings;
          this.applySettings();
          this.settingsChange.emit(this.settings);
        }
      }
    } catch (error) {
      console.error('Error fetching settings:', error);
    }
  }

  async saveSettings(newSettings: Settings) {
    this.saving = true;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000); // 5 second timeout

    try {
      const token = this.authService.accessTokenValue;
      const response = await fetch(
        `${API_BASE_URL}/settings`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(newSettings),
          signal: controller.signal
        }
      );

      if (response.ok) {
        this.settings = newSettings;
        this.applySettings();
        this.settingsChange.emit(this.settings);
      }
    } catch (error) {
      console.error('Error saving settings:', error);
    } finally {
      clearTimeout(timeoutId);
      this.saving = false;
    }
  }

  updateSetting(key: keyof Settings, value: any) {
    console.log('Updating setting:', key, value);
    const newSettings = { ...this.settings, [key]: value };
    this.settings = newSettings;
    this.applySettings();
    this.settingsChange.emit(this.settings);
    this.saveSettings(newSettings);
  }

  applySettings() {
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-text-size', this.settings.textSize);
      document.documentElement.setAttribute('data-high-contrast', String(this.settings.highContrast));
    }
  }
}
