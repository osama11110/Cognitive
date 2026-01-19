import { Component, Input, computed, input, model, forwardRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { cn } from './utils';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

@Component({
    selector: 'ui-slider',
    standalone: true,
    imports: [CommonModule],
    template: `
    <div [class]="computedClass()">
      <input
        type="range"
        [min]="min()"
        [max]="max()"
        [step]="step()"
        [value]="value()"
        (input)="onInput($event)"
        [disabled]="disabled()"
        class="absolute w-full h-full opacity-0 cursor-pointer z-10"
      />
      <div class="relative h-2 w-full grow overflow-hidden rounded-full bg-secondary">
        <div 
          class="absolute h-full bg-primary" 
          [style.width.%]="percentage()"
        ></div>
      </div>
      <div 
        class="block h-5 w-5 rounded-full border-2 border-primary bg-background ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50"
        [style.left.%]="percentage()"
        style="position: absolute; transform: translateX(-50%); top: 50%; margin-top: -10px;"
      ></div>
    </div>
  `,
    providers: [
        {
            provide: NG_VALUE_ACCESSOR,
            useExisting: forwardRef(() => SliderComponent),
            multi: true
        }
    ]
})
export class SliderComponent implements ControlValueAccessor {
    readonly min = input<number>(0);
    readonly max = input<number>(100);
    readonly step = input<number>(1);
    readonly class = input<string>('');

    readonly value = model<number>(0);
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

    onInput(event: any) {
        const val = Number(event.target.value);
        this.value.set(val);
        this.onChange(val);
    }

    computedClass = computed(() => {
        return cn(
            "relative flex w-full touch-none select-none items-center",
            this.class()
        );
    });

    percentage = computed(() => {
        const val = this.value();
        const min = this.min();
        const max = this.max();
        return ((val - min) * 100) / (max - min);
    });
}
