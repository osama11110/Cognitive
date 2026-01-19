import { Component, Input, computed, input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from './utils';

const buttonVariants = cva(
    "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-all disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0 outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[4px] aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive",
    {
        variants: {
            variant: {
                default: "bg-primary text-primary-foreground hover:bg-primary/90",
                destructive:
                    "bg-destructive text-white hover:bg-destructive/90 focus-visible:ring-destructive/20 dark:focus-visible:ring-destructive/40 dark:bg-destructive/60",
                outline:
                    "border-2 bg-card text-foreground hover:bg-accent hover:text-accent-foreground dark:bg-input/30 dark:border-input dark:hover:bg-input/50",
                secondary:
                    "bg-secondary text-secondary-foreground hover:bg-secondary/80",
                ghost:
                    "hover:bg-accent hover:text-accent-foreground dark:hover:bg-accent/50",
                link: "text-primary underline-offset-4 hover:underline",
            },
            size: {
                default: "h-11 px-6 py-3 has-[>svg]:px-4 text-base",
                sm: "h-9 rounded-md gap-1.5 px-4 has-[>svg]:px-3 text-sm",
                lg: "h-14 rounded-md px-8 has-[>svg]:px-6 text-lg",
                xl: "h-16 rounded-lg px-10 has-[>svg]:px-8 text-xl",
                icon: "size-11 rounded-md",
            },
        },
        defaultVariants: {
            variant: "default",
            size: "default",
        },
    },
);

type ButtonVariants = VariantProps<typeof buttonVariants>;

@Component({
    selector: 'button[ui-button], a[ui-button]',
    standalone: true,
    imports: [CommonModule],
    template: '<ng-content></ng-content>',
    host: {
        '[class]': 'computedClass()'
    }
})
export class ButtonComponent {
    readonly variant = input<ButtonVariants['variant']>('default');
    readonly size = input<ButtonVariants['size']>('default');
    readonly class = input<string>('');

    computedClass = computed(() => {
        return cn(buttonVariants({ variant: this.variant(), size: this.size(), className: this.class() }));
    });
}
