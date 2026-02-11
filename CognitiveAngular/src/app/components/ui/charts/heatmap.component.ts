import { Component, Input, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule, Info } from 'lucide-angular';

export interface HeatmapItem {
    date: Date;
    value: number; // 0-1 density or count
    label?: string;
}

@Component({
    selector: 'ui-heatmap',
    standalone: true,
    imports: [CommonModule, LucideAngularModule],
    template: `
    <div class="w-full overflow-x-auto">
      <!-- Calendar Mode (Streaks) -->
      <div *ngIf="mode === 'calendar'" class="min-w-[300px]">
        <div class="flex gap-1 mb-2 text-xs text-muted-foreground">
          <span *ngFor="let day of weekDays" class="w-8 text-center">{{ day }}</span>
        </div>
        <div class="grid grid-cols-7 gap-1">
          <div *ngFor="let day of calendarGrid" 
               class="aspect-square rounded-md flex items-center justify-center text-xs relative group transition-all duration-300"
               [style.background-color]="day.hasData ? getColor(day.value) : 'var(--muted)'"
               [class.opacity-30]="!day.inMonth"
               [class.cursor-pointer]="day.hasData">
            
            <span [class.text-white]="day.value > 0.5" [class.font-bold]="day.hasData">
              {{ day.date | date:'d' }}
            </span>

            <!-- Tooltip -->
            <div *ngIf="day.hasData" 
                 class="absolute bottom-full mb-2 bg-popover text-popover-foreground text-xs px-2 py-1 rounded shadow-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50">
              {{ day.label || (day.value * 100 | number:'1.0-0') + '% Activity' }}
            </div>
          </div>
        </div>
      </div>

      <!-- Density Mode (Day x Hour) -->
      <div *ngIf="mode === 'density'" class="min-w-[500px]">
        <div class="flex">
          <div class="w-16 flex-shrink-0"></div> <!-- Spacer for row labels -->
          <div class="flex-1 flex justify-between text-xs text-muted-foreground mb-2 px-1">
            <span *ngFor="let h of hours">{{ h }}</span>
          </div>
        </div>
        <div class="space-y-1">
          <div *ngFor="let day of weekDays; let i = index" class="flex items-center gap-2">
            <span class="w-16 text-xs text-muted-foreground font-medium">{{ day }}</span>
            <div class="flex-1 grid grid-cols-24 gap-px h-8 bg-muted/20 rounded-md overflow-hidden">
               <!-- 24 Hours -->
               <div *ngFor="let hour of getHoursForDay(i)"
                    class="h-full w-full transition-colors hover:opacity-80 relative group"
                    [style.background-color]="getColor(hour.value)">
                  
                  <div *ngIf="hour.value > 0" 
                       class="absolute bottom-full mb-1 left-1/2 -translate-x-1/2 bg-popover text-popover-foreground text-[10px] px-1.5 py-0.5 rounded shadow opacity-0 group-hover:opacity-100 pointer-events-none z-10">
                    {{ hour.value | number:'1.0-1' }}
                  </div>
               </div>
            </div>
          </div>
        </div>
        <div class="flex items-center gap-2 mt-4 text-xs text-muted-foreground justify-end">
            <span>Less</span>
            <div class="flex gap-0.5">
                <div class="w-3 h-3 rounded-sm bg-muted"></div>
                <div class="w-3 h-3 rounded-sm" [style.background-color]="baseColor + '40'"></div>
                <div class="w-3 h-3 rounded-sm" [style.background-color]="baseColor + '80'"></div>
                <div class="w-3 h-3 rounded-sm" [style.background-color]="baseColor"></div>
            </div>
            <span>More</span>
        </div>
      </div>
    </div>
  `,
    styles: [`
    .grid-cols-24 { grid-template-columns: repeat(24, minmax(0, 1fr)); }
  `]
})
export class HeatmapComponent implements OnChanges {
    @Input() mode: 'calendar' | 'density' = 'calendar';
    @Input() data: HeatmapItem[] = []; // For calendar: list of dates with values.
    @Input() densityData: number[][] = []; // 7x24 array for density mode
    @Input() color: string = 'var(--primary)';
    @Input() month: Date = new Date();

    weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    hours = ['12am', '4am', '8am', '12pm', '4pm', '8pm'];
    calendarGrid: any[] = [];

    get baseColor() {
        return this.color;
    }

    ngOnChanges(changes: SimpleChanges) {
        if (this.mode === 'calendar') {
            this.generateCalendarGrid();
        }
    }

    generateCalendarGrid() {
        const year = this.month.getFullYear();
        const month = this.month.getMonth(); // 0-indexed

        // Get the first day of the month
        const firstDay = new Date(year, month, 1);
        const lastDay = new Date(year, month + 1, 0); // Last day of current month

        const startingDayOfWeek = firstDay.getDay(); // 0 = Sun
        const totalDays = lastDay.getDate();

        let grid = [];

        // Previous month padding
        for (let i = 0; i < startingDayOfWeek; i++) {
            grid.push({ date: null, inMonth: false, value: 0, hasData: false });
        }

        // Current month
        for (let i = 1; i <= totalDays; i++) {
            const currentDate = new Date(year, month, i);
            // Find data for this specific day
            const item = this.data.find(d => this.isSameDay(d.date, currentDate));
            grid.push({
                date: currentDate,
                inMonth: true,
                value: item ? item.value : 0,
                hasData: !!item,
                label: item?.label
            });
        }

        this.calendarGrid = grid;
    }

    isSameDay(d1: Date, d2: Date) {
        if (!d1 || !d2) return false;
        const date1 = new Date(d1);
        const date2 = new Date(d2);
        return date1.getFullYear() === date2.getFullYear() &&
            date1.getMonth() === date2.getMonth() &&
            date1.getDate() === date2.getDate();
    }

    getHoursForDay(dayIndex: number) {
        // Return 24 items for the given day index from densityData
        // densityData should be [7][24] (7 days, 24 hours)
        if (!this.densityData || !this.densityData[dayIndex]) {
            return Array(24).fill({ value: 0 });
        }
        return this.densityData[dayIndex].map(v => ({ value: v }));
    }

    getColor(value: number) {
        const intensity = Math.max(0.1, value);
        if (value === 0) return 'transparent';
        // Using color-mix for opacity scaling
        return `color-mix(in srgb, ${this.color} ${value * 100}%, transparent)`;
    }
}
