import { Injectable, signal, computed, effect } from '@angular/core';
import { TRANSLATIONS, TranslationKey } from './translations';

export type Language = 'en' | 'de';

@Injectable({
    providedIn: 'root'
})
export class LanguageService {
    currentLang = signal<Language>('en');

    constructor() {
        // Load saved language or default to browser/en
        const saved = localStorage.getItem('app_language') as Language;
        if (saved && (saved === 'en' || saved === 'de')) {
            this.currentLang.set(saved);
        }

        // Save on change
        effect(() => {
            localStorage.setItem('app_language', this.currentLang());
        });
    }

    setLanguage(lang: Language) {
        this.currentLang.set(lang);
    }

    toggleLanguage() {
        this.currentLang.update(current => current === 'en' ? 'de' : 'en');
    }

    translate(key: string): string {
        const lang = this.currentLang();
        // @ts-ignore
        return TRANSLATIONS[lang][key] || key;
    }
}
