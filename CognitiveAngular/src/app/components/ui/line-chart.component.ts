import { Component, Input, OnChanges } from '@angular/core';
import { CommonModule } from '@angular/common';

export interface Point {
  label: string;
  value: number;
  timestamp?: number; // Optional: Unix timestamp for accurate date-based positioning
}

@Component({
  selector: 'ui-line-chart',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="w-full" style="height: 180px; position: relative;">
      <!-- Grid Lines -->
      <div style="position: absolute; inset: 0; display: flex; flex-direction: column; justify-content: space-between; pointer-events: none; opacity: 0.2; padding-bottom: 24px;">
        <div style="border-top: 1px solid var(--muted); width: 100%;"></div>
        <div style="border-top: 1px solid var(--muted); width: 100%;"></div>
        <div style="border-top: 1px solid var(--muted); width: 100%;"></div>
        <div style="border-top: 1px solid var(--muted); width: 100%;"></div>
        <div style="border-top: 1px solid var(--muted); width: 100%;"></div>
      </div>

      <!-- Chart SVG -->
      <svg viewBox="0 0 500 100" preserveAspectRatio="none" 
           style="position: absolute; top: 0; left: 0; width: 100%; height: 156px; overflow: visible;">
        <defs>
          <linearGradient id="areaGradient" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" [attr.stop-color]="color" stop-opacity="0.2"></stop>
            <stop offset="100%" [attr.stop-color]="color" stop-opacity="0"></stop>
          </linearGradient>
        </defs>
        
        <!-- Area fill -->
        <polygon *ngIf="data.length > 0"
          [attr.points]="areaPoints"
          [attr.fill]="'url(#areaGradient)'"
        />
        
        <!-- Line -->
        <polyline *ngIf="data.length > 0"
          [attr.points]="linePoints"
          fill="none"
          [attr.stroke]="color"
          stroke-width="0.3"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
        
        <!-- Data points -->
        <circle *ngFor="let point of svgPoints"
          [attr.cx]="point.x"
          [attr.cy]="point.y"
          r="1.5"
          [attr.fill]="color"
          style="cursor: pointer;"
        >
          <title>{{ point.label }}: {{ point.value }}</title>
        </circle>
      </svg>

      <!-- X-axis labels -->
      <div style="position: absolute; bottom: 0; left: 0; right: 0; height: 24px; font-size: 0.75rem; color: var(--muted-foreground); padding: 0 4px;">
        <span *ngFor="let label of labelPositions" 
              [style.position]="'absolute'" 
              [style.left.%]="label.position"
              [style.transform]="'translateX(-50%)'"
        >{{ label.text }}</span>
      </div>
    </div>
  `
})
export class LineChartComponent implements OnChanges {
  @Input() data: Point[] = [];
  @Input() color: string = 'var(--primary)';

  linePoints = '';
  areaPoints = '';
  svgPoints: { x: number; y: number; label: string; value: number }[] = [];
  labelPositions: { text: string; position: number }[] = [];

  ngOnChanges() {
    this.updateChart();
  }

  updateChart() {
    if (!this.data || this.data.length === 0) {
      this.linePoints = '';
      this.areaPoints = '';
      this.svgPoints = [];
      this.labelPositions = [];
      return;
    }


    // Use fixed scale for sentiment data (1-5) to show realistic proportions
    const maxValue = 5;
    const minValue = 1;

    // Parse dates to calculate proportional x positions
    const dataWithDates = this.data.map(point => {
      let parsedDate: Date;

      // Use timestamp if provided (most accurate)
      if (point.timestamp) {
        parsedDate = new Date(point.timestamp);
      } else {
        // Otherwise parse the label
        const currentYear = new Date().getFullYear();

        try {
          // Try multiple parsing strategies
          let dateStr = `${point.label} ${currentYear}`;
          parsedDate = new Date(dateStr);

          // If that didn't work, try swapping day/month
          if (isNaN(parsedDate.getTime())) {
            const parts = point.label.split(' ');
            if (parts.length === 2) {
              dateStr = `${parts[1]} ${parts[0]} ${currentYear}`;
              parsedDate = new Date(dateStr);
            }
          }

          // Still invalid? Use today as fallback
          if (isNaN(parsedDate.getTime())) {
            console.warn(`Failed to parse date label: "${point.label}"`);
            parsedDate = new Date();
          }
        } catch (error) {
          console.error(`Error parsing date "${point.label}":`, error);
          parsedDate = new Date();
        }
      }

      return { ...point, date: parsedDate };
    });

    console.log('Data with parsed dates:', dataWithDates.map(d => ({
      label: d.label,
      date: d.date.toDateString(),
      value: d.value,
      hadTimestamp: !!d.timestamp
    })));

    // Sort by date
    dataWithDates.sort((a, b) => a.date.getTime() - b.date.getTime());

    const firstDate = dataWithDates[0].date.getTime();
    const today = new Date().getTime(); // Use today instead of last data point
    const dateRange = today - firstDate || 1; // Avoid division by zero

    // Generate points with date-based x positions
    const points: string[] = [];
    this.svgPoints = [];

    dataWithDates.forEach((point) => {
      // X position based on date proportion (0 to 500 for wide viewBox)
      const x = ((point.date.getTime() - firstDate) / dateRange) * 500;
      const y = 100 - ((point.value - minValue) / (maxValue - minValue || 1)) * 100;

      points.push(`${x},${y}`);
      this.svgPoints.push({ x, y, label: point.label, value: point.value });
    });

    console.log('SVG Points with positions:', this.svgPoints.map(p => ({
      label: p.label,
      x: p.x.toFixed(1) + '%',
      y: p.y.toFixed(1) + '%',
      value: p.value
    })));

    this.linePoints = points.join(' ');

    // Area points: line + bottom corners
    const areaPointsArray = [...points];
    areaPointsArray.push(`500,100`); // Right corner
    areaPointsArray.push(`0,100`);   // Left corner
    this.areaPoints = areaPointsArray.join(' ');

    // Simple labels: show only start and end dates
    this.labelPositions = [
      {
        text: dataWithDates[0].label,
        position: ((dataWithDates[0].date.getTime() - firstDate) / dateRange) * 100
      },
      {
        text: dataWithDates[dataWithDates.length - 1].label,
        position: ((dataWithDates[dataWithDates.length - 1].date.getTime() - firstDate) / dateRange) * 100
      }
    ];
  }
}
