import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

export interface BarChartItem {
    label: string;
    value: number; // Raw value
    total: number; // Max value (for percentage calc)
    color: string;
    iconName?: string;
    formattedValue?: string;
}

@Component({
    selector: 'ui-gamified-bar-chart',
    standalone: true,
    imports: [CommonModule],
    template: `
    <div class="space-y-4 w-full">
      <div *ngFor="let item of items" class="relative">
        <div class="flex justify-between items-end mb-1 px-1">
          <span class="font-bold text-sm">{{ item.label }}</span>
          <span class="text-xs font-mono opacity-80" [style.color]="item.color">
             {{ item.formattedValue || item.value + '/' + item.total }}
          </span>
        </div>
        
        <!-- Bar Container -->
        <div class="h-4 sm:h-5 w-full bg-muted/30 rounded-full overflow-hidden relative shadow-inner border border-white/5">
          <!-- The Bar -->
          <div class="h-full rounded-full relative transition-all duration-1000 ease-out"
               [style.width]="(item.value / item.total * 100) + '%'"
               [style.background-color]="item.color"
               [style.box-shadow]="'0 0 10px ' + item.color + '80'">
               
             <!-- Shine Effect -->
             <div class="absolute top-0 left-0 w-full h-[40%] bg-white/30 rounded-t-full"></div>
             
             <!-- Stripe Pattern -->
             <div class="absolute inset-0 opacity-20" 
                  style="background-image: linear-gradient(45deg,rgba(255,255,255,.15) 25%,transparent 25%,transparent 50%,rgba(255,255,255,.15) 50%,rgba(255,255,255,.15) 75%,transparent 75%,transparent); background-size: 1rem 1rem;">
             </div>
          </div>
        </div>
      </div>
    </div>
  `
})
export class GamifiedBarChartComponent {
    @Input() items: BarChartItem[] = [];
}
