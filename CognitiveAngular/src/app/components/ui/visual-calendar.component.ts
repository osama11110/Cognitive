import { Component, Input, NgModule, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule, Star, Heart, Smile, Sun, Trophy } from 'lucide-angular';
import { TranslatePipe } from '../../pipes/translate.pipe';
import { FileUrlPipe } from '../../pipes/file-url.pipe';

export interface CalendarDay {
  date: Date;
  status: 'completed' | 'partial' | 'missed' | 'none';
  icon?: string; // 'star', 'heart', 'smile' etc.
  imageUrl?: string; // If user wants photos
}

@NgModule({
  imports: [LucideAngularModule.pick({ Star, Heart, Smile, Sun, Trophy })],
  exports: [LucideAngularModule]
})
export class IconsModule { }

@Component({
  selector: 'ui-visual-calendar',
  standalone: true,
  imports: [CommonModule, IconsModule, TranslatePipe, FileUrlPipe],
  template: `
    <div class="bg-card rounded-xl p-4 md:p-6 border shadow-sm">
      <div class="flex items-center justify-between mb-6">
        <h3 class="font-bold text-xl">{{ monthName | translate }}</h3>
        <div class="flex gap-1 text-sm text-muted-foreground">
           <span class="flex items-center gap-1"><lucide-icon name="star" class="w-4 h-4 text-yellow-500 fill-yellow-500"></lucide-icon> {{ 'great_day' | translate }}</span>
        </div>
      </div>

      <div class="grid grid-cols-7 gap-2 sm:gap-4 table-fixed" style="display: grid; grid-template-columns: repeat(7, 1fr);">
        <!-- Weekday Headers -->
        <div *ngFor="let day of weekDays" class="text-center text-sm font-semibold text-muted-foreground mb-2">
          {{ day | translate }}
        </div>

        <!-- Days -->
        <div *ngFor="let day of calendarCells" 
             class="relative rounded-xl border-2 flex items-center justify-center transition-all w-full aspect-square"
             [class.border-transparent]="!day.isToday"
             [class.border-primary]="day.isToday"
             [class.opacity-30]="!day.inMonth"
             [class.bg-muted]="!day.inMonth"
             [class.bg-card]="day.inMonth"
        >
          <!-- Date Number -->
          <span class="absolute top-1 left-2 text-xs font-bold text-muted-foreground">{{ day.dayNumber }}</span>

          <!-- Content (Stamp) -->
          <div *ngIf="day.inMonth && day.data" class="w-full h-full flex items-center justify-center p-2">
            
            <!-- Photo Stamp -->
            <img *ngIf="day.data.imageUrl" [src]="day.data.imageUrl | fileUrl" class="w-full h-full object-cover rounded-full border-2 border-white shadow-md">
            
            <!-- Icon Stamp -->
            <div *ngIf="!day.data.imageUrl && day.data.status === 'completed'" class="transform hover:scale-125 transition-transform duration-300">
               <lucide-icon name="star" class="w-8 h-8 sm:w-10 sm:h-10 text-yellow-500 fill-yellow-500 drop-shadow-md"></lucide-icon>
            </div>

             <div *ngIf="!day.data.imageUrl && day.data.status === 'partial'" class="transform hover:scale-125 transition-transform duration-300">
               <lucide-icon name="smile" class="w-8 h-8 sm:w-10 sm:h-10 text-blue-500 fill-blue-100"></lucide-icon>
            </div>
          </div>
          
          <!-- Empty State (Optional placeholder) -->
          <div *ngIf="day.inMonth && !day.data" class="w-2 h-2 rounded-full bg-muted-foreground/20"></div>

        </div>
      </div>
    </div>
  `
})
export class VisualCalendarComponent implements OnChanges {
  @Input() data: CalendarDay[] = []; // List of days with data
  @Input() currentMonth: Date = new Date();

  weekDays = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
  monthName = '';
  calendarCells: any[] = [];

  ngOnChanges(changes: SimpleChanges) {
    if (changes['data'] || changes['currentMonth']) {
      this.generateCalendar();
    }
  }

  generateCalendar() {
    const year = this.currentMonth.getFullYear();
    const month = this.currentMonth.getMonth();

    // Month Name for display
    this.monthName = this.currentMonth.toLocaleString('default', { month: 'long' });

    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);

    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay(); // 0 = Sun

    this.calendarCells = [];

    // Previous Month padding
    const prevMonthLastDay = new Date(year, month, 0).getDate();
    for (let i = startingDayOfWeek - 1; i >= 0; i--) {
      this.calendarCells.push({
        dayNumber: prevMonthLastDay - i,
        inMonth: false,
        isToday: false,
        data: null
      });
    }

    // Current Month
    const today = new Date();
    for (let i = 1; i <= daysInMonth; i++) {
      const date = new Date(year, month, i);
      const isToday = date.toDateString() === today.toDateString();

      // Find matching data
      const dayData = this.data.find(d =>
        d.date.getDate() === i &&
        d.date.getMonth() === month &&
        d.date.getFullYear() === year
      );

      this.calendarCells.push({
        dayNumber: i,
        inMonth: true,
        isToday,
        data: dayData || null
      });
    }

    // Next Month padding (to fill grid)
    const remainingCells = 42 - this.calendarCells.length; // 6 rows * 7 cols
    for (let i = 1; i <= remainingCells; i++) {
      this.calendarCells.push({
        dayNumber: i,
        inMonth: false,
        isToday: false,
        data: null
      });
    }
  }
}
