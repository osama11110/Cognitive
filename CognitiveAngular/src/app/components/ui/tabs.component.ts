import { Component, Input, computed, input, model, ContentChildren, QueryList, AfterContentInit, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { cn } from './utils';

@Component({
    selector: 'ui-tabs',
    standalone: true,
    imports: [CommonModule],
    template: `<ng-content></ng-content>`,
    host: {
        '[class]': 'computedClass()'
    }
})
export class TabsComponent implements OnInit {
    readonly value = model<string>('');
    readonly defaultValue = input<string>('');
    readonly class = input<string>('');

    computedClass = computed(() => {
        return cn("flex flex-col gap-2", this.class());
    });

    ngOnInit() {
        if (this.defaultValue() && !this.value()) {
            this.value.set(this.defaultValue());
        }
    }

    setValue(val: string) {
        this.value.set(val);
    }
}

@Component({
    selector: 'ui-tabs-list',
    standalone: true,
    imports: [CommonModule],
    template: `<ng-content></ng-content>`,
    host: {
        '[class]': 'computedClass()'
    }
})
export class TabsListComponent {
    readonly class = input<string>('');

    computedClass = computed(() => {
        return cn(
            "inline-flex h-auto w-full flex-wrap items-center justify-center rounded-md bg-muted p-1 text-muted-foreground",
            this.class()
        );
    });
}

@Component({
    selector: 'ui-tabs-trigger',
    standalone: true,
    imports: [CommonModule],
    template: `<ng-content></ng-content>`,
    host: {
        '[class]': 'computedClass()',
        '(click)': 'activate()'
    }
})
export class TabsTriggerComponent {
    readonly value = input.required<string>();
    readonly class = input<string>('');

    constructor(public tabs: TabsComponent) { }

    isActive = computed(() => this.tabs.value() === this.value());

    computedClass = computed(() => {
        return cn(
            "inline-flex items-center justify-center whitespace-nowrap rounded-sm px-3 py-1.5 text-sm font-medium ring-offset-background transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50",
            this.isActive() ? "text-primary [&_svg]:fill-current shadow-none bg-transparent" : "text-muted-foreground",
            this.class()
        );
    });

    activate() {
        this.tabs.setValue(this.value());
    }
}

@Component({
    selector: 'ui-tabs-content',
    standalone: true,
    imports: [CommonModule],
    template: `
    <div *ngIf="isActive()" [class]="computedClass()">
      <ng-content></ng-content>
    </div>
  `
})
export class TabsContentComponent {
    readonly value = input.required<string>();
    readonly class = input<string>('');

    constructor(public tabs: TabsComponent) { }

    isActive = computed(() => this.tabs.value() === this.value());

    computedClass = computed(() => {
        return cn(
            "mt-2 ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
            this.class()
        );
    });
}

export const TABS_COMPONENTS = [
    TabsComponent,
    TabsListComponent,
    TabsTriggerComponent,
    TabsContentComponent
] as const;
