import { Component, Input, OnChanges, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';

export interface BarChartItem {
  label: string;
  value: number;
  color?: string;
}

@Component({
  selector: 'ui-bar-chart',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="bar-chart-container">
      <!-- Y-Axis -->
      <div class="y-axis">
        <span>{{ maxValue }}</span>
        <span>{{ Math.round(maxValue / 2) }}</span>
        <span>0</span>
      </div>

      <!-- Chart -->
      <div class="chart-area">
        <div class="bars-row">
          <div *ngFor="let item of data; let i = index" class="bar-column">
            <div class="bar-wrapper" [class.active]="selectedIndex === i" (click)="$event.stopPropagation()">
              <div class="tooltip" [class.show]="selectedIndex === i">{{ item.value }}</div>
              <div class="bar" 
                   (click)="toggleTooltip(i, $event)"
                   [style.height.%]="getBarHeight(item.value)"
                   [style.backgroundColor]="item.color || '#3b82f6'">
              </div>
            </div>
          </div>
        </div>
        <div class="labels-row">
          <div *ngFor="let item of data" class="label">{{ item.label }}</div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .bar-chart-container {
      display: flex;
      gap: 8px;
      width: 100%;
    }

    .y-axis {
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      height: 150px;
      font-size: 12px;
      color: #666;
      text-align: right;
      padding-right: 4px;
    }

    .chart-area {
      flex: 1;
      display: flex;
      flex-direction: column;
    }

    .bars-row {
      display: flex;
      align-items: flex-end;
      height: 150px;
      border-left: 1px solid #ddd;
      border-bottom: 1px solid #ddd;
      gap: 8px;
      padding: 0 8px;
    }

    .bar-column {
      flex: 1;
      display: flex;
      justify-content: center;
      height: 100%;
      align-items: flex-end;
    }

    .bar {
      width: 24px;
      border-radius: 4px 4px 0 0;
      transition: height 0.3s ease, opacity 0.2s;
      min-height: 2px;
      cursor: pointer;
    }

    .bar-wrapper {
      position: relative;
      display: flex;
      flex-direction: column;
      align-items: center;
      height: 100%;
      justify-content: flex-end;
    }

    .tooltip {
      position: absolute;
      top: -24px;
      background: #1a1a1a;
      color: white;
      padding: 4px 8px;
      border-radius: 4px;
      font-size: 12px;
      opacity: 0;
      transition: opacity 0.2s;
      pointer-events: none;
      white-space: nowrap;
      z-index: 10;
    }

    /* Show on hover (desktop) */
    .bar-wrapper:hover .tooltip {
      opacity: 1;
    }

    .bar-wrapper:hover .bar {
      opacity: 0.8;
    }

    /* Show on tap (mobile) - using .show class */
    .tooltip.show {
      opacity: 1;
    }

    .bar-wrapper.active .bar {
      opacity: 0.8;
    }

    .labels-row {
      display: flex;
      gap: 8px;
      padding: 8px 8px 0;
    }

    .label {
      flex: 1;
      text-align: center;
      font-size: 12px;
      color: #666;
    }
  `]
})
export class BarChartComponent implements OnChanges {
  @Input() data: BarChartItem[] = [];

  maxValue = 5;
  Math = Math;
  selectedIndex: number | null = null;

  ngOnChanges() {
    const dataMax = Math.max(...this.data.map(d => d.value), 0);
    this.maxValue = dataMax < 5 ? 5 : Math.ceil(dataMax);
  }

  getBarHeight(value: number): number {
    if (this.maxValue === 0) return 0;
    return (value / this.maxValue) * 100;
  }

  toggleTooltip(index: number, event: Event) {
    event.stopPropagation();
    this.selectedIndex = this.selectedIndex === index ? null : index;
  }

  // Click outside to close tooltip
  @HostListener('document:click')
  onDocumentClick() {
    this.selectedIndex = null;
  }
}
