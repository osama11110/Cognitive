import { Component, Input, Output, EventEmitter, ContentChild, TemplateRef, Directive, ElementRef, ViewChild, input, model, computed, inject, forwardRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { cn } from './utils';
import { ChevronDown, Check, ChevronUp } from 'lucide-angular';
import { LucideAngularModule } from 'lucide-angular';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

@Component({
    selector: 'ui-select',
    standalone: true,
    imports: [CommonModule],
    template: `<ng-content></ng-content>`,
    providers: [
        {
            provide: NG_VALUE_ACCESSOR,
            useExisting: forwardRef(() => SelectComponent),
            multi: true
        }
    ]
})
export class SelectComponent implements ControlValueAccessor {
    readonly value = model<string>('');
    readonly open = model<boolean>(false);
    readonly disabled = model<boolean>(false);

    onChange: any = () => { };
    onTouched: any = () => { };

    writeValue(value: any): void {
        this.value.set(value);
    }

    registerOnChange(fn: any): void {
        this.onChange = fn;
    }

    registerOnTouched(fn: any): void {
        this.onTouched = fn;
    }

    setDisabledState(isDisabled: boolean): void {
        this.disabled.set(isDisabled);
    }

    select(value: string) {
        if (this.disabled()) return;
        this.value.set(value);
        this.onChange(value);
        this.open.set(false);
    }

    toggle() {
        if (this.disabled()) return;
        this.open.update(v => !v);
        this.onTouched();
    }
}

@Component({
    selector: 'ui-select-trigger',
    standalone: true,
    imports: [CommonModule, LucideAngularModule],
    template: `
    <button
      type="button"
      [class]="computedClass()"
      (click)="select.toggle()"
      [disabled]="select.disabled()"
    >
      <ng-content></ng-content>
      <lucide-icon name="chevron-down" class="h-4 w-4 opacity-50"></lucide-icon>
    </button>
  `
})
export class SelectTriggerComponent {
    readonly class = input<string>('');

    constructor(public select: SelectComponent) { }

    computedClass = computed(() => {
        return cn(
            "flex h-9 w-full items-center justify-between rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring disabled:cursor-not-allowed disabled:opacity-50",
            this.class()
        );
    });
}

@Component({
    selector: 'ui-select-value',
    standalone: true,
    imports: [CommonModule],
    template: `
    <span class="block truncate">
      {{ displayValue() || placeholder() }}
    </span>
  `
})
export class SelectValueComponent {
    readonly placeholder = input<string>('');

    constructor(public select: SelectComponent) { }

    displayValue = computed(() => {
        // Ideally this would look up the label from the selected item
        // For now, just return the value or placeholder
        return this.select.value();
    });
}

@Component({
    selector: 'ui-select-content',
    standalone: true,
    imports: [CommonModule],
    template: `
    <div *ngIf="select.open()" [class]="computedClass()">
      <div class="p-1">
        <ng-content></ng-content>
      </div>
    </div>
  `
})
export class SelectContentComponent {
    readonly class = input<string>('');

    constructor(public select: SelectComponent) { }

    computedClass = computed(() => {
        return cn(
            "absolute z-50 min-w-[8rem] overflow-hidden rounded-md border bg-popover text-popover-foreground shadow-md animate-in fade-in-80",
            this.class()
        );
    });
}

@Component({
    selector: 'ui-select-item',
    standalone: true,
    imports: [CommonModule, LucideAngularModule],
    template: `
    <div
      [class]="computedClass()"
      (click)="select.select(value())"
    >
      <span class="absolute left-2 flex h-3.5 w-3.5 items-center justify-center" *ngIf="isSelected()">
        <lucide-icon name="check" class="h-4 w-4"></lucide-icon>
      </span>
      <ng-content></ng-content>
    </div>
  `
})
export class SelectItemComponent {
    readonly value = input.required<string>();
    readonly class = input<string>('');

    constructor(public select: SelectComponent) { }

    isSelected = computed(() => this.select.value() === this.value());

    computedClass = computed(() => {
        return cn(
            "relative flex w-full cursor-default select-none items-center rounded-sm py-1.5 pl-8 pr-2 text-sm outline-none focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50",
            this.isSelected() ? "bg-accent text-accent-foreground" : "",
            this.class()
        );
    });
}

export const SELECT_COMPONENTS = [
    SelectComponent,
    SelectTriggerComponent,
    SelectValueComponent,
    SelectContentComponent,
    SelectItemComponent
] as const;
