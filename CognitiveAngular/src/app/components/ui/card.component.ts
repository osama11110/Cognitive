import { Component, Input, Directive, input, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { cn } from './utils';

@Component({
    selector: 'ui-card',
    standalone: true,
    imports: [CommonModule],
    template: '<ng-content></ng-content>',
    host: {
        '[class]': 'computedClass()'
    }
})
export class CardComponent {
    readonly class = input<string>('');

    computedClass = computed(() => {
        return cn(
            "bg-card text-card-foreground flex flex-col gap-6 rounded-xl border",
            this.class()
        );
    });
}

@Component({
    selector: 'ui-card-header',
    standalone: true,
    imports: [CommonModule],
    template: '<ng-content></ng-content>',
    host: {
        '[class]': 'computedClass()'
    }
})
export class CardHeaderComponent {
    readonly class = input<string>('');

    computedClass = computed(() => {
        return cn(
            "@container/card-header grid auto-rows-min grid-rows-[auto_auto] items-start gap-1.5 px-6 pt-6 has-data-[slot=card-action]:grid-cols-[1fr_auto] [.border-b]:pb-6",
            this.class()
        );
    });
}

@Component({
    selector: 'ui-card-title',
    standalone: true,
    imports: [CommonModule],
    template: '<ng-content></ng-content>',
    host: {
        '[class]': 'computedClass()'
    }
})
export class CardTitleComponent {
    readonly class = input<string>('');

    computedClass = computed(() => {
        return cn("leading-none", this.class());
    });
}

@Component({
    selector: 'ui-card-description',
    standalone: true,
    imports: [CommonModule],
    template: '<ng-content></ng-content>',
    host: {
        '[class]': 'computedClass()'
    }
})
export class CardDescriptionComponent {
    readonly class = input<string>('');

    computedClass = computed(() => {
        return cn("text-muted-foreground", this.class());
    });
}

@Component({
    selector: 'ui-card-content',
    standalone: true,
    imports: [CommonModule],
    template: '<ng-content></ng-content>',
    host: {
        '[class]': 'computedClass()'
    }
})
export class CardContentComponent {
    readonly class = input<string>('');

    computedClass = computed(() => {
        return cn("px-6 [&:last-child]:pb-6", this.class());
    });
}

@Component({
    selector: 'ui-card-footer',
    standalone: true,
    imports: [CommonModule],
    template: '<ng-content></ng-content>',
    host: {
        '[class]': 'computedClass()'
    }
})
export class CardFooterComponent {
    readonly class = input<string>('');

    computedClass = computed(() => {
        return cn("flex items-center px-6 pb-6 [.border-t]:pt-6", this.class());
    });
}

export const CARD_COMPONENTS = [
    CardComponent,
    CardHeaderComponent,
    CardTitleComponent,
    CardDescriptionComponent,
    CardContentComponent,
    CardFooterComponent
] as const;
