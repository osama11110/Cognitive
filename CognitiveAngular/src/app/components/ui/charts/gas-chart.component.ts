import { Component, Input, OnChanges } from '@angular/core';
import { CommonModule } from '@angular/common';

export interface GasItem {
    date: Date;
    score: number; // -2 to +2
    note?: string;
}

@Component({
    selector: 'ui-gas-chart',
    standalone: true,
    imports: [CommonModule],
    template: `
    <div class="w-full relative py-6 select-none">
       <!-- Grid Background -->
       <div class="absolute inset-0 flex flex-col justify-between text-[10px] text-muted-foreground opacity-50 pointer-events-none">
          <div class="flex items-center gap-2 border-b border-dashed border-border/50 h-1/5"><span class="w-8 text-right">+2</span> Exceptionally More</div>
          <div class="flex items-center gap-2 border-b border-dashed border-border/50 h-1/5"><span class="w-8 text-right">+1</span> More than Expected</div>
          <div class="flex items-center gap-2 border-b border-dashed border-border/50 h-1/5"><span class="w-8 text-right">0</span> Expected Outcome</div>
          <div class="flex items-center gap-2 border-b border-dashed border-border/50 h-1/5"><span class="w-8 text-right">-1</span> Less than Expected</div>
          <div class="flex items-center gap-2 h-1/5"><span class="w-8 text-right">-2</span> Much Less</div>
       </div>

       <!-- Data Points & Line -->
       <!-- Simple SVG line implementation for robustness -->
       <svg class="w-full h-[200px] relative z-10" preserveAspectRatio="none">
          <!-- Baseline 0 -->
          <line x1="0" y1="50%" x2="100%" y2="50%" stroke="var(--primary)" stroke-width="2" stroke-dasharray="4" opacity="0.3"></line>

          <!-- Path -->
          <path [attr.d]="pathData" fill="none" stroke="var(--primary)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" class="drop-shadow-md"></path>

          <!-- Points -->
          <circle *ngFor="let p of points" 
                  [attr.cx]="p.x + '%'" 
                  [attr.cy]="p.y + '%'" 
                  r="5" 
                  fill="var(--background)" 
                  stroke="var(--primary)" 
                  stroke-width="2"
                  class="transition-all hover:r-7 cursor-pointer">
              <title>{{ p.original.date | date }} : {{ p.original.score }}</title>
          </circle>
       </svg>
       
       <!-- X Axis Labels -->
       <div class="flex justify-between mt-2 text-[10px] text-muted-foreground px-8">
          <span *ngFor="let p of points">{{ p.original.date | date:'MM/dd' }}</span>
       </div>
    </div>
  `
})
export class GasChartComponent implements OnChanges {
    @Input() data: GasItem[] = [];

    points: { x: number, y: number, original: GasItem }[] = [];
    pathData: string = '';

    ngOnChanges() {
        this.calculatePath();
    }

    calculatePath() {
        if (!this.data || this.data.length === 0) {
            this.pathData = '';
            return;
        }

        // Sort by date
        const sorted = [...this.data].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

        // Map scores (-2 to +2) to Y usage (100% to 0%)
        // -2 => 90% (bottom)
        // +2 => 10% (top)
        // 0 => 50%
        const getY = (score: number) => {
            // Clamp score between -2 and 2
            const clamped = Math.max(-2, Math.min(2, score));
            // -2 mapped to 1 (bottom), 2 mapped to 0 (top)
            // Range is 4. 
            // Formula: 1 - ((score + 2) / 4)
            // Let's use 10% padding top/bottom. So 10% to 90%.
            const normalized = (clamped + 2) / 4; // 0 to 1
            // Invert for SVG Y (0 is top)
            return 90 - (normalized * 80);
        };

        const count = sorted.length;
        this.points = sorted.map((item, index) => {
            // Distribute X evenly
            // If 1 item, center it (50%). Else start 5% end 95%
            const x = count === 1 ? 50 : 5 + (index / (count - 1)) * 90;
            return {
                x,
                y: getY(item.score),
                original: item
            };
        });

        // Generate Path D
        if (this.points.length > 0) {
            // "M x1 y1 L x2 y2 ..."
            // Can add bezier smoothing if needed, but linear is fine for GAS
            this.pathData = `M ${this.points[0].x}% ${this.points[0].y}% ` +
                this.points.slice(1).map(p => `L ${p.x}% ${p.y}%`).join(' ');
        }
    }
}
