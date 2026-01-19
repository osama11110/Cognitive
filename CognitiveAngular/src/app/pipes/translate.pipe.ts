import { Pipe, PipeTransform, inject } from '@angular/core';
import { LanguageService } from '../services/language.service';

@Pipe({
    name: 'translate',
    standalone: true,
    pure: false // Impure to react to signal changes if needed, though signals might handle it. 
    // Using pure: false ensuring updates when signal inside service changes if we don't pass the signal directly.
})
export class TranslatePipe implements PipeTransform {
    private languageService = inject(LanguageService);

    transform(key: string): string {
        return this.languageService.translate(key);
    }
}
