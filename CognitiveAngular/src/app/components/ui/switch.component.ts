import { Component, Input, computed, input, model, forwardRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { cn } from './utils';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

@Component({
    selector: 'ui-switch',
    standalone: true,
    imports: [CommonModule],
    template: `
    <button
      type="button"
      role="switch"
      [attr.aria-checked]="checked()"
      [disabled]="disabled()"
      (click)="toggle()"
      [class]="computedClass()"
    >
      <span
        [class]="thumbClass()"
      ></span>
    </button>
  `,
    providers: [
        {
            provide: NG_VALUE_ACCESSOR,
            useExisting: forwardRef(() => SwitchComponent),
            multi: true
        }
    ]
})
export class SwitchComponent implements ControlValueAccessor {
    readonly class = input<string>('');
    readonly checked = model<boolean>(false);
    readonly disabled = model<boolean>(false);

    onChange: any = () => { };
    onTouched: any = () => { };

    writeValue(value: any): void {
        this.checked.set(!!value);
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

    toggle() {
        if (this.disabled()) return;
        console.log('Switch toggled. New value:', !this.checked());
        this.checked.update(v => !v);
        this.onChange(this.checked());
        this.onTouched();
    }

    computedClass = computed(() => {
        return cn(
            "peer inline-flex h-[24px] w-[44px] shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:bg-primary data-[state=unchecked]:bg-input",
            this.checked() ? "bg-primary" : "bg-input",
            this.class()
        );
    });

    thumbClass = computed(() => {
        return cn(
            "pointer-events-none block h-5 w-5 rounded-full bg-background shadow-lg ring-0 transition-transform data-[state=checked]:translate-x-5 data-[state=unchecked]:translate-x-0",
            this.checked() ? "translate-x-5" : "translate-x-0"
        );
    });
}
