import { Component, Input, computed, input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { cn } from './utils';

@Component({
    selector: 'ui-progress',
    standalone: true,
    imports: [CommonModule],
    template: `
    <div 
      [class]="computedClass()"
      role="progressbar"
      [attr.aria-valuenow]="value()"
      aria-valuemin="0"
      aria-valuemax="100"
    >
      <div 
        class="bg-primary h-full w-full flex-1 transition-all"
        [style.transform]="'translateX(-' + (100 - (value() || 0)) + '%)'"
      ></div>
    </div>
  `
})
export class ProgressComponent {
    readonly value = input<number>(0);
    readonly class = input<string>('');

    computedClass = computed(() => {
        return cn(
            "bg-primary/20 relative h-2 w-full overflow-hidden rounded-full",
            this.class()
        );
    });
}
