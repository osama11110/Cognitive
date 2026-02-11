import { Component, Input, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'ui-donut-chart',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="relative flex items-center justify-center" [style.width.px]="size" [style.height.px]="size">
      <svg [attr.width]="size" [attr.height]="size" viewBox="0 0 100 100" class="transform -rotate-90">
        <!-- Background Circle -->
        <circle
          cx="50"
          cy="50"
          r="40"
          fill="transparent"
          stroke="currentColor"
          class="text-muted/20"
          [attr.stroke-width]="thickness"
        />
        <!-- Progress Circle -->
        <circle
          cx="50"
          cy="50"
          r="40"
          fill="transparent"
          [attr.stroke]="color"
          [attr.stroke-width]="thickness"
          stroke-linecap="round"
          [attr.stroke-dasharray]="circumference"
          [attr.stroke-dashoffset]="dashOffset"
          class="transition-all duration-1000 ease-out"
        />
      </svg>
      
      <!-- Center Text -->
      <div class="absolute inset-0 flex flex-col items-center justify-center">
        <span class="text-3xl font-bold" [style.color]="color">
            <ng-container *ngIf="displayValue">{{ displayValue }}</ng-container>
            <ng-container *ngIf="!displayValue">{{ value | number:'1.0-0' }}%</ng-container>
        </span>
        <span *ngIf="label" class="text-xs text-muted-foreground font-medium uppercase tracking-wider">{{ label }}</span>
      </div>
    </div>
  `,
  styles: [`
    :host {
      display: block;
    }
  `]
})
export class DonutChartComponent implements OnChanges {
  @Input() value: number = 0;
  @Input() displayValue: string = '';
  @Input() size: number = 200;
  @Input() thickness: number = 12;
  @Input() color: string = 'var(--primary)';
  @Input() label: string = '';

  circumference: number = 2 * Math.PI * 40; // r=40
  dashOffset: number = 0;

  ngOnChanges(changes: SimpleChanges) {
    if (changes['value']) {
      this.updateProgress();
    }
  }

  private updateProgress() {
    const progress = Math.min(Math.max(this.value, 0), 100);
    this.dashOffset = this.circumference - (progress / 100) * this.circumference;
  }
}
