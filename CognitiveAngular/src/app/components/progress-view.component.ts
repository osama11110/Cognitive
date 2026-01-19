import { Component, Input, inject, OnInit, input, NgModule, effect, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AuthService } from '../services/auth.service';
import { CardComponent } from './ui/card.component';
import { ProgressComponent } from './ui/progress.component';
import { DonutChartComponent } from './ui/donut-chart.component';
import { ActivityChartComponent, ActivityItem } from './ui/activity-chart.component';
import { LucideAngularModule, CheckCircle2, ListTodo, BookOpen, MessageSquare, Trophy } from 'lucide-angular';
import { TranslatePipe } from '../pipes/translate.pipe';
import { LanguageService } from '../services/language.service';
import { API_BASE_URL } from '../config';

@NgModule({
  imports: [LucideAngularModule.pick({ CheckCircle2, ListTodo, BookOpen, MessageSquare, Trophy })],
  exports: [LucideAngularModule]
})
export class IconsModule { }

interface ProgressStats {
  totalTasks: number;
  completedTasks: number;
  journalEntries: number;
  feedbackPractices: number;
  completionRate: number;
}

@Component({
  selector: 'app-progress-view',
  standalone: true,
  imports: [
    CommonModule,
    CardComponent,
    ProgressComponent,
    DonutChartComponent,
    ActivityChartComponent,
    IconsModule,
    TranslatePipe
  ],
  template: `
    <div class="space-y-8">
      <div class="flex items-center justify-between">
        <h2>{{ 'my_progress' | translate }}</h2>
        <div *ngIf="levelInfo" class="flex items-center gap-2 bg-primary/10 px-4 py-2 rounded-full border border-primary/20">
          <lucide-icon name="trophy" class="w-5 h-5 text-primary"></lucide-icon>
          <span class="font-bold text-primary">{{ 'level' | translate }} {{ levelInfo.level }}</span>
        </div>
      </div>

      <div *ngIf="loading" class="p-8 bg-card text-center rounded-xl border">
        <p class="text-muted-foreground">{{ 'loading_progress' | translate }}</p>
      </div>

      <div *ngIf="!loading && !stats" class="p-8 bg-card text-center rounded-xl border">
        <p class="text-muted-foreground">{{ 'unable_load_progress' | translate }}</p>
      </div>

      <div *ngIf="!loading && stats" class="space-y-8">
        
        <!-- Level Progress -->
        <ui-card *ngIf="levelInfo" class="p-6 bg-card border-2 border-primary/20 overflow-hidden relative">
          <div class="absolute top-0 right-0 p-4 opacity-10">
            <lucide-icon name="trophy" class="w-32 h-32"></lucide-icon>
          </div>
          
          <div class="relative z-10">
            <div class="flex justify-between items-end mb-2">
              <div>
                <h3 class="text-2xl font-bold mb-1">{{ 'current_level' | translate }} {{ levelInfo.level }}</h3>
                <p class="text-muted-foreground">{{ levelInfo.currentXP }} / {{ levelInfo.xpForNextLevel }} XP {{ 'to_next_level' | translate }}</p>
              </div>
              <div class="text-right">
                <span class="text-primary font-bold text-xl">{{ levelInfo.progress }}%</span>
              </div>
            </div>
            <ui-progress [value]="levelInfo.progress" class="h-4 bg-muted"></ui-progress>
            <p class="mt-4 text-sm text-muted-foreground">
              💡 {{ 'tip' | translate }}: {{ 'earn_xp_tip' | translate }}
            </p>
          </div>
        </ui-card>

        <div class="grid md:grid-cols-2 gap-6">
          <!-- Task Completion Donut -->
          <ui-card class="p-6 bg-card flex flex-col items-center justify-center min-h-[300px]">
            <h3 class="mb-6 text-xl font-semibold">{{ 'task_completion' | translate }}</h3>
            <ui-donut-chart 
              [value]="stats.completionRate" 
              [size]="220" 
              [thickness]="16"
              color="var(--chart-2)"
              [label]="'done' | translate">
            </ui-donut-chart>
            <p class="mt-6 text-center text-muted-foreground">
              {{ stats.completedTasks }} / {{ stats.totalTasks }} {{ 'tasks_completed' | translate }}
            </p>
          </ui-card>

          <!-- Activity Breakdown -->
          <ui-card class="p-6 bg-card min-h-[300px]">
            <h3 class="mb-6 text-xl font-semibold">{{ 'activity_breakdown' | translate }}</h3>
            <ui-activity-chart [items]="activityItems"></ui-activity-chart>
          </ui-card>
        </div>

        <!-- Encouragement Card -->
        <ui-card class="p-6 bg-gradient-to-r from-primary/10 to-transparent border-primary/20 mt-6">
          <div class="flex gap-4 items-center">
            <div class="text-4xl animate-bounce">🎉</div>
            <div>
              <h3 class="text-xl font-bold mb-1">{{ 'doing_great' | translate }}</h3>
              <p class="text-muted-foreground text-lg">
                <span *ngIf="stats.completedTasks > 0">{{ 'keep_completing_tasks' | translate }} </span>
                <span *ngIf="stats.journalEntries > 0">{{ 'journal_benefits' | translate }} </span>
              </p>
            </div>
          </div>
        </ui-card>
      </div>
    </div>
  `
})
export class ProgressViewComponent {
  readonly userId = input<string>('');
  readonly textSize = input<string>('medium');
  @Input() onSpeak: (text: string) => void = () => { };

  stats: ProgressStats | null = null;
  loading = true;

  // New visual data
  levelInfo: { level: number; currentXP: number; xpForNextLevel: number; progress: number } | null = null;
  activityItems: ActivityItem[] = [];

  private authService = inject(AuthService);
  private cdr = inject(ChangeDetectorRef);
  public languageService = inject(LanguageService);

  constructor() {
    effect(() => {
      const id = this.userId();
      if (id) {
        this.loading = true;
        this.fetchProgress(id);
      } else {
        this.loading = false;
      }
    });
  }

  async fetchProgress(id: string) {
    try {
      console.log('Fetching progress for user:', id);
      const token = this.authService.accessTokenValue;
      const response = await fetch(
        `${API_BASE_URL}/progress/${id}`,
        {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        }
      );

      if (response.ok) {
        const data = await response.json();
        console.log('Progress data loaded:', data);
        this.stats = data;

        if (this.stats) {
          this.calculateLevel(this.stats);
          this.prepareCharts(this.stats);
        }
      } else {
        console.error('Failed to load progress:', response.status);
      }
    } catch (error) {
      console.error('Error fetching progress:', error);
    } finally {
      this.loading = false;
      this.cdr.detectChanges();
    }
  }

  calculateLevel(stats: ProgressStats) {
    // Realistic XP Basis:
    // - Tasks (15 XP): Routine actions, lower effort but frequent.
    // - Journaling (50 XP): Requires cognitive effort and reflection.
    // - Feedback/Practice (75 XP): Involves social/speech practice, highest friction/effort.

    const XP_PER_TASK = 15;
    const XP_PER_JOURNAL = 50;
    const XP_PER_PRACTICE = 75;

    const taskXP = stats.completedTasks * XP_PER_TASK;
    const journalXP = stats.journalEntries * XP_PER_JOURNAL;
    const practiceXP = stats.feedbackPractices * XP_PER_PRACTICE;

    const totalXP = taskXP + journalXP + practiceXP;

    // Leveling Curve: Progressive difficulty
    // Level 1: 0-200 XP
    // Level 2: 200-500 XP
    // Level 3: 500-900 XP
    // Formula approximation: tailored thresholds

    let level = 1;
    let nextLevelXP = 200;
    let xpInCurrentLevel = totalXP;

    // Simple progressive tiers (XP thresholds)
    // 1 -> 2: 200
    // 2 -> 3: 500 (+300)
    // 3 -> 4: 900 (+400)
    // 4 -> 5: 1400 (+500)
    const levels = [0, 200, 500, 900, 1400, 2000, 2700, 3500];

    for (let i = 0; i < levels.length - 1; i++) {
      if (totalXP >= levels[i]) {
        level = i + 1;
        xpInCurrentLevel = totalXP - levels[i];
        nextLevelXP = levels[i + 1] - levels[i];
      } else {
        break;
      }
    }

    // Max level logic
    if (totalXP >= levels[levels.length - 1]) {
      level = levels.length;
      xpInCurrentLevel = totalXP - levels[levels.length - 1];
      nextLevelXP = 2000; // Fixed amount for high levels
    }

    const progress = Math.min((xpInCurrentLevel / nextLevelXP) * 100, 100);

    this.levelInfo = {
      level,
      currentXP: Math.floor(xpInCurrentLevel),
      xpForNextLevel: nextLevelXP,
      progress
    };
  }

  prepareCharts(stats: ProgressStats) {
    // Logic for "Realistic" Bars:
    // Instead of scaling bars relative to each other (which makes the highest always look "full"),
    // we use a "Recommended Goal" or "Milestone".
    // Goal: 10 entries is a good initial milestone for motivation.
    const GOAL_JOURNAL = 10;
    const GOAL_PRACTICE = 10;

    this.activityItems = [
      {
        label: 'Tasks',
        value: stats.completedTasks,
        total: stats.totalTasks, // Display: "5 / 10", Max: 10 (implicit from total)
        color: 'var(--chart-2)', // Green/Teal
        iconName: 'check-circle-2'
      },
      {
        label: 'Journal',
        value: stats.journalEntries,
        // Max = Goal (10). If value > 10, the grid stays 10 (full) and badge appears.
        max: GOAL_JOURNAL,
        color: 'var(--chart-4)', // Purple
        iconName: 'book-open'
      },
      {
        label: 'Feedback',
        value: stats.feedbackPractices,
        // Max = Goal (10)
        max: GOAL_PRACTICE,
        color: 'var(--chart-5)', // Pink/Orange
        iconName: 'message-square'
      }
    ];
  }

  textSizeClass(size: string) {
    return size === 'xl' ? 'text-2xl' :
      size === 'large' ? 'text-xl' :
        size === 'medium' ? 'text-lg' : 'text-base';
  }
}
