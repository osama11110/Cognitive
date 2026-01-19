import { Directive, Input, computed, input } from '@angular/core';
import { cn } from './utils';

@Directive({
    selector: '[ui-label]',
    standalone: true,
    host: {
        '[class]': 'computedClass()'
    }
})
export class LabelDirective {
    readonly class = input<string>('');

    computedClass = computed(() => {
        return cn(
            "flex items-center gap-2 text-sm leading-none font-medium select-none group-data-[disabled=true]:pointer-events-none group-data-[disabled=true]:opacity-50 peer-disabled:cursor-not-allowed peer-disabled:opacity-50",
            this.class()
        );
    });
}
