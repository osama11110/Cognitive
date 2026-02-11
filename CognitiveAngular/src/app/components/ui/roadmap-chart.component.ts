import { Component, Input, NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule, Check, Circle, Star, ArrowRight } from 'lucide-angular';
import { TranslatePipe } from '../../pipes/translate.pipe';

export interface RoadmapStep {
  label: string;
  completed: boolean;
  current?: boolean;
  iconName?: string;
}

@NgModule({
  imports: [LucideAngularModule.pick({ Check, Circle, Star, ArrowRight })],
  exports: [LucideAngularModule]
})
export class IconsModule { }

@Component({
  selector: 'ui-roadmap-chart',
  standalone: true,
  imports: [CommonModule, IconsModule, TranslatePipe],
  template: `
    <div class="w-full overflow-x-auto py-6">
      <div class="flex items-center min-w-max px-4">
        <ng-container *ngFor="let step of steps; let i = index; let last = last">
          <!-- Step Node -->
          <div class="flex flex-col items-center relative group">
            
            <!-- Node Circle -->
            <div 
              class="relative z-10 w-16 h-16 rounded-full flex items-center justify-center border-4 transition-all duration-300"
              [class.bg-primary]="step.completed"
              [class.border-primary]="step.completed || step.current"
              [class.bg-card]="!step.completed"
              [class.border-muted]="!step.completed && !step.current"
              [class.scale-110]="step.current"
              [class.shadow-lg]="step.current"
            >
              <lucide-icon 
                *ngIf="step.completed" 
                name="check" 
                class="w-8 h-8 text-primary-foreground" 
                [strokeWidth]="3">
              </lucide-icon>
              
              <lucide-icon 
                *ngIf="step.current && !step.completed" 
                [name]="step.iconName || 'star'" 
                class="w-8 h-8 text-primary animate-pulse" 
                [strokeWidth]="2">
              </lucide-icon>

              <span *ngIf="!step.completed && !step.current" class="text-muted-foreground font-bold text-lg">
                {{ i + 1 }}
              </span>
            </div>

            <!-- Label -->
            <div class="mt-3 text-center w-32">
              <span 
                class="block font-bold text-sm"
                [class.text-primary]="step.current || step.completed"
                [class.text-muted-foreground]="!step.current && !step.completed"
              >
                {{ step.label | translate }}
              </span>
              <span *ngIf="step.current" class="text-xs text-primary font-medium animate-bounce block mt-1">
                {{ 'next_step' | translate }}
              </span>
            </div>
          </div>

          <!-- Connector Line (After) -->
          <div *ngIf="!last" class="flex-1 w-16 h-2 mx-2 rounded-full relative overflow-hidden bg-muted">
             <div 
              class="absolute inset-0 bg-primary transition-all duration-1000"
              [style.width.%]="step.completed ? 100 : 0">
            </div>
          </div>
        </ng-container>

        <!-- Final Reward/Finish Node -->
        <div class="ml-4 flex flex-col items-center opacity-50">
           <div class="w-12 h-12 rounded-full border-2 border-dashed border-muted flex items-center justify-center">
             <lucide-icon name="star" class="w-6 h-6 text-muted-foreground"></lucide-icon>
           </div>
           <span class="mt-2 text-xs font-medium text-muted-foreground uppercase tracking-widest">{{ 'finish' | translate }}</span>
        </div>
      </div>
    </div>
  `
})
export class RoadmapChartComponent {
  @Input() steps: RoadmapStep[] = [];
}
