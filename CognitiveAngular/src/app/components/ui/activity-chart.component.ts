import { Component, Input, NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule, CheckCircle2, ListTodo, BookOpen, MessageSquare, Star, Trophy } from 'lucide-angular';
import { TranslatePipe } from '../../pipes/translate.pipe';

export interface ActivityItem {
  label: string;
  value: number;
  total?: number;
  max?: number;
  color: string;
  iconName: string;
}

@NgModule({
  imports: [LucideAngularModule.pick({ CheckCircle2, ListTodo, BookOpen, MessageSquare, Star, Trophy })],
  exports: [LucideAngularModule]
})
export class IconsModule { }

@Component({
  selector: 'ui-activity-chart',
  standalone: true,
  imports: [
    CommonModule,
    IconsModule,
    TranslatePipe
  ],
  template: `
    <div class="space-y-6">
      <div *ngFor="let item of items" class="bg-card/50 border border-border/50 rounded-xl p-4 transition-all hover:bg-card/80 relative overflow-hidden">
        
        <!-- Header -->
        <div class="flex items-center justify-between mb-4 relative z-10">
          <div class="flex items-center gap-3">
            <div [style.background-color]="item.color + '20'" [style.color]="item.color" class="p-2.5 rounded-xl shadow-sm">
              <lucide-icon [name]="item.iconName" class="w-6 h-6"></lucide-icon>
            </div>
            <div>
              <h4 class="font-bold text-lg leading-none tracking-tight">{{ item.label | translate }}</h4>
              <p class="text-sm text-muted-foreground mt-1.5 font-medium">
                <span class="text-foreground text-base">{{ item.value }}</span> 
                {{ 'completed_lower' | translate }}
              </p>
            </div>
          </div>
          
          <!-- Star Counter (Prestige) -->
          <div *ngIf="getStarCount(item) > 0" 
               class="flex items-center gap-1 bg-yellow-100/80 text-yellow-700 px-3 py-1.5 rounded-full border border-yellow-200 shadow-sm animate-in fade-in zoom-in duration-500">
            <div class="flex">
               <!-- Show up to 3 stars visually, then +N -->
               <lucide-icon *ngFor="let s of getVisibleStars(item)" name="star" class="w-4 h-4 fill-yellow-500 text-yellow-600"></lucide-icon>
            </div>
            <span *ngIf="getStarCount(item) > 3" class="text-xs font-bold pl-1">+{{ getStarCount(item) - 3 }}</span>
            <span *ngIf="getStarCount(item) <= 3" class="text-xs font-bold ml-1">Prestige</span>
          </div>
        </div>

        <!-- Progress Area -->
        <div class="p-3 bg-muted/20 rounded-xl border border-border/50 relative">
            <!-- Background "Trophy Case" hint if they have stars -->
            <div *ngIf="getStarCount(item) > 0 && getCycleProgress(item) === 0" class="absolute inset-0 flex items-center justify-center opacity-10 pointer-events-none">
                <lucide-icon name="trophy" class="w-24 h-24"></lucide-icon>
            </div>

            <!-- Ten-Frame Grid -->
            <div class="flex flex-wrap gap-2 relative z-10">
                <ng-container *ngFor="let active of getGridArray(item); let i = index">
                <div 
                    class="w-10 h-10 rounded-lg flex items-center justify-center transition-all duration-500 relative group"
                    [style.background-color]="active ? item.color : 'transparent'"
                    [style.border]="active ? 'none' : '2px dashed ' + item.color + '30'"
                    [class.shadow-md]="active"
                    [class.scale-105]="active"
                >
                    <lucide-icon 
                    [name]="item.iconName" 
                    class="w-5 h-5 transition-transform duration-300 group-hover:scale-110"
                    [style.color]="active ? '#ffffff' : item.color + '40'"
                    [style.opacity]="active ? '1' : '0.5'"
                    ></lucide-icon>

                    <!-- Connector Line -->
                    <div *ngIf="i < 9" 
                         class="absolute -right-2 top-1/2 w-2 h-0.5 -translate-y-1/2 z-0"
                         [style.background-color]="active && getGridArray(item)[i+1] ? item.color : 'transparent'">
                    </div>
                </div>
                </ng-container>
            </div>
        </div>
      </div>
    </div>
  `
})
export class ActivityChartComponent {
  @Input() items: ActivityItem[] = [];

  getStarCount(item: ActivityItem): number {
    return Math.floor(item.value / 10);
  }

  getCycleProgress(item: ActivityItem): number {
    return item.value % 10;
  }

  getVisibleStars(item: ActivityItem): number[] {
    const count = Math.min(this.getStarCount(item), 3); // Max 3 visible stars
    return Array(count).fill(0);
  }

  getGridArray(item: ActivityItem): boolean[] {
    // Always 10 slots
    const totalSlots = 10;

    // Fill based on remainder (cycle)
    // If value is 10, remainder is 0 -> empty grid (ready for next star)
    // Wait, if value is 10, they JUST got a star. It might be satisfying to see a full grid?
    // User logic: "37 entries = 3 Stars + 7 Icons".
    // So 10 entries = 1 Star + 0 Icons.
    // This implies an empty grid immediately after the star.
    // To allow the user to "savor" the completion, maybe we can say if value > 0 and value % 10 == 0, show full grid?
    // But then when do they get the star?
    // Let's stick to the user's explicit request: 37 = 3 stars + 7 icons.

    const filledCount = item.value % 10;

    // Special Case: Perfect 10/20/30...
    // If they have > 0 and remainder is 0, it means they just finished a cycle.
    // We display an empty grid to show they are starting the NEXT cycle.
    // The "Star" count handles the reward.

    return Array(totalSlots).fill(false).map((_, i) => i < filledCount);
  }
}
