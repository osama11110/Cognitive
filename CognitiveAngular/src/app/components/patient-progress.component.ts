import { Component, Input, inject, OnInit, OnChanges, SimpleChanges, NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DataService, Patient, ProgressStats, Feedback, Task } from '../services/data.service';
import { CardComponent } from './ui/card.component';
import { ProgressComponent } from './ui/progress.component';
import { ButtonComponent } from './ui/button.component';
import { TabsComponent, TabsListComponent, TabsTriggerComponent, TabsContentComponent } from './ui/tabs.component';
import { BarChartComponent, BarChartItem } from './ui/bar-chart.component';
import { DonutChartComponent } from './ui/donut-chart.component';
import { LineChartComponent, Point } from './ui/line-chart.component';
import { LucideAngularModule, CheckCircle2, BookOpen, MessageSquare, ListTodo, Calendar, TrendingUp, Award, Clock } from 'lucide-angular';
import { TranslatePipe } from '../pipes/translate.pipe';
import { FileUrlPipe } from '../pipes/file-url.pipe';
import { LanguageService } from '../services/language.service';

@NgModule({
  imports: [LucideAngularModule.pick({ CheckCircle2, BookOpen, MessageSquare, ListTodo, Calendar, TrendingUp, Award, Clock })],
  exports: [LucideAngularModule]
})
export class IconsModule { }

@Component({
  selector: 'app-patient-progress',
  standalone: true,
  imports: [
    CommonModule,
    CardComponent,
    ProgressComponent,
    ButtonComponent,
    TabsComponent,
    TabsListComponent,
    TabsTriggerComponent,
    TabsContentComponent,
    TabsContentComponent,
    BarChartComponent,
    DonutChartComponent,
    LineChartComponent,
    IconsModule,
    IconsModule,
    TranslatePipe,
    FileUrlPipe
  ],
  template: `
    <div class="space-y-6" *ngIf="patient">
      <div>
        <h2 style="color: var(--foreground)">{{ 'progress_for' | translate }} {{ patient.name }}</h2>
        <p style="color: var(--muted-foreground)" class="mt-1">
          {{ 'tracking_desc' | translate }}
        </p>
      </div>

      <ui-tabs defaultValue="overview" class="w-full">
        <ui-tabs-list style="background-color: var(--card)">
          <ui-tabs-trigger value="overview">{{ 'overview' | translate }}</ui-tabs-trigger>
          <ui-tabs-trigger value="tasks">{{ 'all_tasks' | translate }}</ui-tabs-trigger>
          <ui-tabs-trigger value="shared">{{ 'shared_messages' | translate }}</ui-tabs-trigger>
          <ui-tabs-trigger value="insights">{{ 'insights' | translate }}</ui-tabs-trigger>
        </ui-tabs-list>

        <ui-tabs-content value="overview" class="space-y-6">
          <div *ngIf="loading" class="p-8 bg-card text-center rounded-xl border">
            <p class="text-muted-foreground">{{ 'loading_progress' | translate }}</p>
          </div>

          <div *ngIf="!loading && stats">
            <!-- Weekly Activity Bar Chart -->
            <ui-card style="background-color: var(--card)" class="p-6">
              <div class="flex items-center gap-3 mb-6">
                <div class="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                  <lucide-icon name="calendar" class="w-5 h-5 text-primary"></lucide-icon>
                </div>
                <div>
                    <h3 style="color: var(--foreground)">{{ 'weekly_activity' | translate }}</h3>
                    <p class="text-sm text-muted-foreground">{{ 'activity_graph_desc' | translate }}</p>
                </div>
              </div>
              
              <ui-bar-chart [data]="weeklyBarData"></ui-bar-chart>
              
              <!-- Weekly Goal Meter -->
              <div class="mt-6 pt-6 border-t border-border">
                  <div class="flex justify-between items-end mb-2">
                       <div>
                           <span class="text-sm font-semibold text-foreground">{{ 'weekly_goal' | translate }}</span>
                           <span class="text-xs text-muted-foreground ml-2">(Target: 10 Tasks)</span>
                       </div>
                       <span class="font-bold" [class.text-chart-2]="weeklyStats.weeklyCompletedTasks >= 10" [class.text-muted-foreground]="weeklyStats.weeklyCompletedTasks < 10">
                           {{ weeklyStats.weeklyCompletedTasks }} / 10
                       </span>
                  </div>
                  <div class="h-4 w-full bg-muted rounded-full overflow-hidden relative">
                      <!-- Progress -->
                      <div class="h-full bg-chart-2 transition-all duration-500" [style.width.%]="(weeklyStats.weeklyCompletedTasks / 10) * 100"></div>
                      <!-- Goal Marker Line -->
                      <div class="absolute top-0 bottom-0 w-0.5 bg-foreground/50 z-10" style="left: 100%"></div> 
                  </div>
                  <p class="text-xs text-muted-foreground mt-2" *ngIf="weeklyStats.weeklyCompletedTasks >= 10">🎉 {{ 'goal_met_week' | translate }}</p>
                  <p class="text-xs text-muted-foreground mt-2" *ngIf="weeklyStats.weeklyCompletedTasks < 10">{{ 'keep_going_goal' | translate }}</p>
              </div>
            </ui-card>

            <!-- Task Completion -->
            <ui-card style="background-color: var(--card)" class="p-6">
              <div class="flex items-start gap-4 mb-4">
                <div style="background-color: color-mix(in srgb, var(--chart-2), transparent 80%)" class="w-12 h-12 rounded-full flex items-center justify-center flex-shrink-0">
                  <lucide-icon name="check-circle-2" style="color: var(--chart-2)" class="w-6 h-6"></lucide-icon>
                </div>
                <div class="flex-1">
                  <h3 style="color: var(--foreground)" class="mb-2">{{ 'task_completion_rate' | translate }}</h3>
                  <p style="color: var(--muted-foreground)" class="mb-4">
                    {{ stats.completedTasks }} {{ 'of' | translate }} {{ stats.totalTasks }} {{ 'tasks' | translate }} {{ 'completed_lower' | translate }}
                  </p>
                  <ui-progress [value]="getPercentage(stats.completedTasks, stats.totalTasks)" class="h-3"></ui-progress>
                  <p style="color: var(--muted-foreground)" class="mt-2">
                    {{ getPercentage(stats.completedTasks, stats.totalTasks) | number:'1.0-0' }}{{ 'percent_complete' | translate }}
                  </p>
                </div>
              </div>
            </ui-card>

                <div class="mb-6 space-y-3">
                  <h3 class="text-sm font-bold text-foreground capitalize tracking-tight flex items-center gap-2">
                    <lucide-icon name="calendar" class="w-4 h-4 text-primary"></lucide-icon>
                    {{ 'timeframe' | translate }}
                  </h3>
                  <div class="inline-flex items-center gap-3 p-1.5 rounded-2xl bg-card border border-border shadow-sm">
                    <button 
                      (click)="setTimeframe('week')"
                      class="px-6 py-2.5 text-sm font-semibold rounded-xl transition-all duration-300 min-w-[100px]"
                      [class.bg-primary]="timeframe === 'week'"
                      [class.text-primary-foreground]="timeframe === 'week'"
                      [class.shadow-md]="timeframe === 'week'"
                      [class.hover:bg-primary/90]="timeframe === 'week'"
                      [class.bg-transparent]="timeframe !== 'week'"
                      [class.text-muted-foreground]="timeframe !== 'week'"
                      [class.hover:bg-muted]="timeframe !== 'week'"
                      [class.hover:text-foreground]="timeframe !== 'week'"
                    >
                      {{ 'week' | translate }}
                    </button>
                    <div class="w-px h-8 bg-border/50" *ngIf="timeframe !== 'week' && timeframe !== 'month'"></div>
                    <button 
                      (click)="setTimeframe('month')"
                      class="px-6 py-2.5 text-sm font-semibold rounded-xl transition-all duration-300 min-w-[100px]"
                      [class.bg-primary]="timeframe === 'month'"
                      [class.text-primary-foreground]="timeframe === 'month'"
                      [class.shadow-md]="timeframe === 'month'"
                      [class.hover:bg-primary/90]="timeframe === 'month'"
                      [class.bg-transparent]="timeframe !== 'month'"
                      [class.text-muted-foreground]="timeframe !== 'month'"
                      [class.hover:bg-muted]="timeframe !== 'month'"
                      [class.hover:text-foreground]="timeframe !== 'month'"
                    >
                      {{ 'month' | translate }}
                    </button>
                    <div class="w-px h-8 bg-border/50" *ngIf="timeframe !== 'month' && timeframe !== 'all'"></div>
                    <button 
                      (click)="setTimeframe('all')"
                      class="px-6 py-2.5 text-sm font-semibold rounded-xl transition-all duration-300 min-w-[100px]"
                      [class.bg-primary]="timeframe === 'all'"
                      [class.text-primary-foreground]="timeframe === 'all'"
                      [class.shadow-md]="timeframe === 'all'"
                      [class.hover:bg-primary/90]="timeframe === 'all'"
                      [class.bg-transparent]="timeframe !== 'all'"
                      [class.text-muted-foreground]="timeframe !== 'all'"
                      [class.hover:bg-muted]="timeframe !== 'all'"
                      [class.hover:text-foreground]="timeframe !== 'all'"
                    >
                      {{ 'all_time' | translate }}
                    </button>
                  </div>
                </div>

                <!-- Activity Stats Grid -->
                <div class="grid md:grid-cols-3 gap-4">
                  <ui-card style="background-color: var(--card); border-color: var(--border)" class="p-6 flex items-center justify-between">
                    <div>
                       <div class="flex items-center gap-3 mb-2">
                         <div style="background-color: color-mix(in srgb, var(--primary), transparent 85%)" class="w-8 h-8 rounded-full flex items-center justify-center">
                           <lucide-icon name="list-todo" style="color: var(--primary)" class="w-4 h-4"></lucide-icon>
                         </div>
                         <h4 style="color: var(--foreground)" class="font-semibold">{{ 'all_tasks' | translate }}</h4>
                       </div>
                       <p style="color: var(--muted-foreground)" class="text-sm">
                         {{ filteredStats.completedTasks }} / {{ filteredStats.totalTasks }} {{ 'completed_lower' | translate }}
                       </p>
                    </div>
                    <ui-donut-chart [value]="getPercentage(filteredStats.completedTasks, filteredStats.totalTasks)" [displayValue]="filteredStats.completedTasks + '/' + filteredStats.totalTasks" [size]="70" [thickness]="6" color="var(--primary)"></ui-donut-chart>
                  </ui-card>

               <ui-card style="background-color: var(--card); border-color: var(--border)" class="p-6 flex items-center justify-between">
                <div>
                  <div class="flex items-center gap-3 mb-2">
                    <div style="background-color: color-mix(in srgb, var(--chart-4), transparent 85%)" class="w-8 h-8 rounded-full flex items-center justify-center">
                      <lucide-icon name="book-open" style="color: var(--chart-4)" class="w-4 h-4"></lucide-icon>
                    </div>
                    <h4 style="color: var(--foreground)" class="font-semibold">{{ 'journal' | translate }}</h4>
                  </div>
                  <p style="color: var(--muted-foreground)" class="text-sm">
                    {{ filteredStats.journalEntries }} {{ 'entries' | translate }}
                  </p>
                </div>
                
                <ui-donut-chart 
                  [value]="timeframe === 'all' ? 100 : getPercentage(filteredStats.journalEntries, goalStats.journal)" 
                  [displayValue]="filteredStats.journalEntries + (timeframe === 'all' ? '' : ' / ' + goalStats.journal)" 
                  [size]="70" 
                  [thickness]="6" 
                  color="var(--chart-4)"
                ></ui-donut-chart>
              </ui-card>

               <ui-card style="background-color: var(--card); border-color: var(--border)" class="p-6 flex items-center justify-between">
                 <div>
                    <div class="flex items-center gap-3 mb-2">
                      <div style="background-color: color-mix(in srgb, var(--chart-5), transparent 85%)" class="w-8 h-8 rounded-full flex items-center justify-center">
                        <lucide-icon name="message-square" style="color: var(--chart-5)" class="w-4 h-4"></lucide-icon>
                      </div>
                      <h4 style="color: var(--foreground)" class="font-semibold">{{ 'feedback' | translate }}</h4>
                    </div>
                    <p style="color: var(--muted-foreground)" class="text-sm">
                      {{ filteredStats.feedbackPractices }} {{ 'total_sessions' | translate }}
                    </p>
                 </div>
                 
                 <ui-donut-chart 
                   [value]="timeframe === 'all' ? 100 : getPercentage(filteredStats.feedbackPractices, goalStats.practice)" 
                   [displayValue]="filteredStats.feedbackPractices + (timeframe === 'all' ? '' : ' / ' + goalStats.practice)" 
                   [size]="70" 
                   [thickness]="6" 
                   color="var(--chart-5)"
                 ></ui-donut-chart>
              </ui-card>
            </div>

            <!-- Recent Completed Tasks -->
            <ui-card *ngIf="recentTasks.length > 0" style="background-color: var(--card)" class="p-6">
              <h3 style="color: var(--foreground)" class="mb-4">{{ 'recently_completed_tasks' | translate }}</h3>
              <div class="space-y-3">
                <div *ngFor="let task of recentTasks" style="background-color: var(--card); border-color: var(--border)" class="p-4 rounded-lg border">
                  <div class="flex items-start justify-between">
                    <div class="flex-1">
                      <p style="color: var(--foreground)">{{ task.title }}</p>
                      <p style="color: var(--muted-foreground)" class="mt-1">
                        {{ 'completed' | translate }} {{ task.completedAt | date }}
                      </p>
                    </div>
                    <lucide-icon name="check-circle-2" style="color: var(--chart-2)" class="w-5 h-5 flex-shrink-0 ml-3"></lucide-icon>
                  </div>
                  <img *ngIf="task.photoUrl" [src]="task.photoUrl | fileUrl" alt="Task completion" class="mt-3 rounded-lg max-w-xs" style="border: 1px solid var(--border)" />
                </div>
              </div>
            </ui-card>
          </div>
        </ui-tabs-content>

        <ui-tabs-content value="tasks" class="space-y-4">
          <ui-card style="background-color: var(--card)" class="p-6">
            <h3 style="color: var(--foreground)" class="mb-4">{{ 'all_tasks' | translate }}</h3>
            <p *ngIf="tasks.length === 0" style="color: var(--muted-foreground)">{{ 'no_tasks_assigned' | translate }}</p>
            
            <div *ngIf="tasks.length > 0" class="space-y-3">
              <div *ngFor="let task of tasks" style="background-color: var(--card); border-color: var(--border)" class="p-4 rounded-lg border">
                <div class="flex items-start justify-between mb-2">
                  <div class="flex-1">
                    <p style="color: var(--foreground)">{{ task.title }}</p>
                    <p *ngIf="task.description" style="color: var(--muted-foreground)" class="mt-1">{{ task.description }}</p>
                  </div>
                  <lucide-icon *ngIf="task.completed" name="check-circle-2" style="color: var(--chart-2)" class="w-6 h-6 flex-shrink-0 ml-3"></lucide-icon>
                  <div *ngIf="!task.completed" style="color: var(--muted-foreground)" class="flex-shrink-0 ml-3">{{ 'in_progress' | translate }}</div>
                </div>
                
                <div *ngIf="task.subtasks && task.subtasks.length > 0" class="mt-3 space-y-2">
                  <div *ngFor="let subtask of task.subtasks" class="flex items-center gap-2 pl-4">
                    <lucide-icon *ngIf="subtask.completed" name="check-circle-2" style="color: var(--chart-2)" class="w-4 h-4"></lucide-icon>
                    <div *ngIf="!subtask.completed" style="color: var(--muted-foreground)" class="w-4 h-4 rounded-full border-2"></div>
                    <p [style.color]="subtask.completed ? 'var(--muted-foreground)' : 'var(--foreground)'" [class.line-through]="subtask.completed">
                      {{ subtask.title }}
                    </p>
                  </div>
                </div>
                
                <p *ngIf="task.completed && task.completedAt" style="color: var(--muted-foreground)" class="mt-3">
                  {{ 'completed' | translate }} {{ task.completedAt | date }}
                </p>
              </div>
            </div>
          </ui-card>
        </ui-tabs-content>

        <ui-tabs-content value="shared" class="space-y-4">
          <div class="flex justify-between items-center mb-4">
            <div>
              <p *ngIf="feedbacks.length > 0" style="color: var(--muted-foreground)">
                {{ feedbacks.length }} shared {{ (feedbacks.length === 1 ? 'message_singular' : 'message_plural') | translate }}
              </p>
            </div>
            <button ui-button variant="outline" (click)="fetchFeedbacks()">{{ 'refresh' | translate }}</button>
          </div>
          
          <ui-card *ngIf="feedbacks.length === 0" style="background-color: var(--card)" class="p-8 text-center space-y-4">
            <div>
              <lucide-icon name="message-square" class="w-12 h-12 mx-auto mb-3" style="color: var(--muted-foreground); opacity: 0.5"></lucide-icon>
              <p style="color: var(--foreground)" class="mb-2">{{ 'no_shared_messages' | translate }}</p>
              <p style="color: var(--muted-foreground)">
                {{ patient.name }} {{ 'shared_messages_help' | translate }}
              </p>
            </div>
            <div style="background-color: var(--muted); color: var(--muted-foreground)" class="p-4 rounded-lg">
              <p class="mb-2">💡 {{ 'how_it_works' | translate }}</p>
              <ol class="text-left space-y-1 list-decimal list-inside">
                <li>{{ 'step_1' | translate }}</li>
                <li>{{ 'step_2' | translate }}</li>
                <li>{{ 'step_3' | translate }}</li>
              </ol>
            </div>
          </ui-card>

          <ui-card *ngFor="let entry of feedbacks" style="background-color: var(--card); border-color: var(--border)" class="p-6 mb-4">
            <div class="flex items-start gap-3 mb-3">
              <div *ngIf="entry.type" style="background-color: var(--primary); color: var(--primary-foreground); border-color: var(--primary)" class="px-3 py-1 rounded-full border">
                <span>{{ entry.type }}</span>
              </div>
              <p style="color: var(--muted-foreground)" class="flex-1">
                {{ entry.createdAt | date:'fullDate' }} {{ entry.createdAt | date:'shortTime' }}
              </p>
            </div>

            <p *ngIf="entry.sentence" style="color: var(--foreground)" class="mb-3">{{ entry.sentence }}</p>

            <div *ngIf="entry.mediaUrl" class="mt-3">
              <div *ngIf="isAudio(entry.mediaUrl)" class="w-full">
                <audio [src]="entry.mediaUrl | fileUrl" controls class="w-full rounded-lg" style="background-color: var(--background)"></audio>
              </div>
              <div *ngIf="isVideo(entry.mediaUrl)" class="w-full">
                <video [src]="entry.mediaUrl | fileUrl" controls class="w-full rounded-lg" style="max-height: 400px; border: 1px solid var(--border)"></video>
              </div>
              <img *ngIf="!isAudio(entry.mediaUrl) && !isVideo(entry.mediaUrl)" [src]="entry.mediaUrl | fileUrl" alt="Shared media" class="rounded-lg w-full max-w-md" style="border: 1px solid var(--border)" />
            </div>
          </ui-card>
        </ui-tabs-content>

        <ui-tabs-content value="insights" class="space-y-6">
          <!-- Emotion Trends -->
          <!-- Emotion Trends (Line Chart) -->
          <ui-card style="background-color: var(--card)" class="p-6">
            <div class="flex items-center gap-3 mb-6">
              <div class="w-10 h-10 rounded-full bg-chart-4/10 flex items-center justify-center">
                <lucide-icon name="trending-up" class="w-5 h-5 text-chart-4"></lucide-icon>
              </div>
               <div>
                <h3 style="color: var(--foreground)">{{ 'emotional_trends' | translate }}</h3>
                <p class="text-sm text-muted-foreground">{{ 'sentiment_over_time' | translate }}</p>
              </div>
            </div>
            
            <div *ngIf="!hasEmotions" class="text-center py-8 text-muted-foreground">{{ 'no_emotion_data' | translate }}</div>
            <div *ngIf="hasEmotions" class="pb-2">
              <ui-line-chart [data]="emotionTrendData" color="var(--chart-4)"></ui-line-chart>
            </div>
          </ui-card>

            <!-- Communication Method Preference -->
            <ui-card style="background-color: var(--card)" class="p-6">
              <div class="flex items-center gap-3 mb-6">
                <div class="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                   <lucide-icon name="message-square" class="w-5 h-5 text-primary"></lucide-icon>
                </div>
                <div>
                  <h3 style="color: var(--foreground)">Communication Preference</h3>
                  <p class="text-sm text-muted-foreground">Usage of Voice vs Photo vs Text</p>
                </div>
              </div>
              
              <div class="flex flex-wrap justify-around gap-8">
                 <div class="flex flex-col items-center gap-2">
                    <ui-donut-chart [value]="methodStats.textPct" [size]="100" [thickness]="8" color="var(--primary)" label="Text"></ui-donut-chart>
                 </div>
                 <div class="flex flex-col items-center gap-2">
                    <ui-donut-chart [value]="methodStats.photoPct" [size]="100" [thickness]="8" color="var(--chart-2)" label="Photo"></ui-donut-chart>
                 </div>
                 <div class="flex flex-col items-center gap-2">
                    <ui-donut-chart [value]="methodStats.voicePct" [size]="100" [thickness]="8" color="var(--chart-4)" label="Voice/Video"></ui-donut-chart>
                 </div>
              </div>
            </ui-card>

            <!-- Timeline / Activity Feed -->
           <ui-card style="background-color: var(--card)" class="p-6">
              <div class="flex items-center gap-3 mb-6">
                 <lucide-icon name="clock" class="w-5 h-5 text-muted-foreground"></lucide-icon>
                 <h3 style="color: var(--foreground)">{{ 'activity_timeline' | translate }}</h3>
              </div>
              
              <div class="relative pl-6 border-l-2 border-muted space-y-8">
                  <div *ngFor="let item of timelineItems" class="relative">
                      <!-- Dot -->
                      <div class="absolute -left-[31px] top-1 w-4 h-4 rounded-full border-2 border-background"
                           [style.background-color]="item.color"></div>
                      
                      <div class="flex flex-col">
                          <span class="text-xs text-muted-foreground font-mono mb-1">{{ item.date | date:'short' }}</span>
                          <span class="font-medium text-foreground">{{ item.title }}</span>
                          <span *ngIf="item.description" class="text-sm text-muted-foreground">{{ item.description }}</span>
                      </div>
                  </div>
              </div>
           </ui-card>

          <!-- Achievements -->
          <ui-card style="background-color: var(--card)" class="p-6">
            <div class="flex items-center gap-3 mb-4">
              <div style="background-color: color-mix(in srgb, var(--chart-2), transparent 80%)" class="w-10 h-10 rounded-full flex items-center justify-center">
                <lucide-icon name="award" style="color: var(--chart-2)" class="w-5 h-5"></lucide-icon>
              </div>
              <h3 style="color: var(--foreground)">{{ 'achievements' | translate }}</h3>
            </div>
            
            <div class="space-y-4" *ngIf="stats">
              <div *ngIf="stats.completedTasks >= 5" style="background-color: var(--background); border-color: var(--chart-2)" class="p-4 rounded-lg border-2">
                <p style="color: var(--foreground)">🎯 {{ 'task_master' | translate }}</p>
                <p style="color: var(--muted-foreground)" class="mt-1">{{ 'task_master_desc' | translate }}</p>
              </div>
              
              <div *ngIf="stats.journalEntries >= 7" style="background-color: var(--background); border-color: var(--chart-4)" class="p-4 rounded-lg border-2">
                <p style="color: var(--foreground)">📖 {{ 'journal_keeper' | translate }}</p>
                <p style="color: var(--muted-foreground)" class="mt-1">{{ 'journal_keeper_desc' | translate }}</p>
              </div>
              
              <div *ngIf="stats.feedbackPractices >= 10" style="background-color: var(--background); border-color: var(--chart-5)" class="p-4 rounded-lg border-2">
                <p style="color: var(--foreground)">💬 {{ 'communication_star' | translate }}</p>
                <p style="color: var(--muted-foreground)" class="mt-1">{{ 'communication_star_desc' | translate }}</p>
              </div>
              
              <p *ngIf="stats.completedTasks === 0 && stats.journalEntries === 0 && stats.feedbackPractices === 0" style="color: var(--muted-foreground)">
                {{ 'achievements_empty' | translate }}
              </p>
            </div>
          </ui-card>

          <!-- Engagement Summary -->
          <ui-card *ngIf="stats" style="background-color: var(--primary); color: var(--primary-foreground)" class="p-6">
            <h3 style="color: var(--primary-foreground)" class="mb-4">{{ 'overall_engagement' | translate }}</h3>
            <p style="color: var(--primary-foreground); opacity: 0.9">
             {{ patient.name }} {{ 'engagement_intro' | translate }} {{ (stats.completionRate > 70 ? 'highly_engaged' : stats.completionRate > 40 ? 'making_good_progress' : 'getting_started') | translate }}.
              <span *ngIf="stats.journalEntries > 0"> {{ 'engagement_journal' | translate }}</span>
              <span *ngIf="stats.feedbackPractices > 5"> {{ 'engagement_practice' | translate }}</span>
            </p>
          </ui-card>
        </ui-tabs-content>
      </ui-tabs>
    </div>
  `
})
export class PatientProgressComponent implements OnInit, OnChanges {
  @Input() patient: Patient | null = null;

  stats: ProgressStats | null = null;
  feedbacks: Feedback[] = [];
  journalEntries: any[] = []; // JournalEntry[]
  tasks: Task[] = [];
  loading = true;
  weeklyPractices = 0;
  weeklyStats = { weeklyCompletedTasks: 0, weeklyJournals: 0 };
  recentTasks: Task[] = [];
  emotionDistribution: { [key: string]: number } = {};
  hasEmotions = false;
  methodStats = { textPct: 0, photoPct: 0, voicePct: 0 };

  timeframe: 'week' | 'month' | 'all' = 'week';
  filteredStats = {
    totalTasks: 0,
    completedTasks: 0,
    journalEntries: 0,
    feedbackPractices: 0
  };
  goalStats = {
    journal: 7,
    practice: 10
  };

  weeklyBarData: BarChartItem[] = [];
  emotionTrendData: Point[] = [];
  timelineItems: { date: Date, title: string, description?: string, color: string }[] = [];

  private dataService = inject(DataService);
  public languageService = inject(LanguageService);

  ngOnInit() {
    if (this.patient) {
      this.loadData();
    }
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['patient'] && this.patient) {
      this.loadData();
    }
  }
  async loadData() {
    if (!this.patient) return;
    this.loading = true;

    try {
      const [stats, feedbacks, tasks, journals] = await Promise.all([
        this.dataService.getProgress(this.patient.id),
        this.dataService.getFeedback(this.patient.id),
        this.fetchTasksForPatient(this.patient.id),
        this.dataService.getJournal(this.patient.id)
      ]);

      this.stats = stats;
      this.feedbacks = feedbacks;
      this.tasks = tasks;
      this.journalEntries = journals;

      this.calculateStats();
      this.calculateFilteredStats();
    } catch (error) {
      console.error('Error loading patient data:', error);
    } finally {
      this.loading = false;
    }
  }

  public refresh() {
    this.loadData();
  }

  async fetchFeedbacks() {
    if (!this.patient) return;
    try {
      this.feedbacks = await this.dataService.getFeedback(this.patient.id);
      this.calculateStats();
    } catch (error) {
      console.error('Error fetching feedbacks:', error);
    }
  }

  async fetchTasksForPatient(patientId: string): Promise<Task[]> {
    await this.dataService.loadTasks();
    const allTasks = await new Promise<Task[]>(resolve => {
      this.dataService.tasks$.subscribe(tasks => resolve(tasks)).unsubscribe();
    });
    return allTasks.filter(t => t.patientId === patientId);
  }

  calculateStats() {
    if (!this.stats) return;

    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);

    // 1. Weekly Bar Data (Activity by Day)
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const buckets = Array(7).fill(0);

    // Count tasks
    this.tasks.forEach(t => {
      if (t.completedAt) {
        const d = new Date(t.completedAt);
        if (d > weekAgo) {
          buckets[d.getDay()]++;
        }
      }
    });

    // Count feedbacks
    this.feedbacks.forEach(f => {
      const d = new Date(f.createdAt);
      if (d > weekAgo) {
        buckets[d.getDay()]++;
      }
    });

    // Rotate to start from today-6
    // Actually, simple M-S or S-S is fine. Let's do S-S (Standard) aligned with 'days' array
    this.weeklyBarData = days.map((label, i) => ({
      label,
      value: buckets[i],
      color: 'var(--primary)'
    }));

    // Calculate Weekly Stats for the Goal Meter
    const weeklyCompletedTasks = this.tasks.filter(t => {
      if (!t.completed || !t.completedAt) return false;
      const d = new Date(t.completedAt);
      return d > weekAgo;
    }).length;

    const weeklyJournals = this.journalEntries.filter(j => {
      const d = new Date(j.createdAt);
      return d > weekAgo;
    }).length;

    this.weeklyStats = {
      weeklyCompletedTasks,
      weeklyJournals
    };


    // 2. Timeline Items (Combined Tasks & Feedbacks)
    const combined = [
      ...this.tasks
        .filter(t => t.completed && t.completedAt && !isNaN(new Date(t.completedAt).getTime()))
        .map(t => ({
          date: new Date(t.completedAt!),
          title: t.title,
          description: 'Task Completed',
          color: 'var(--chart-2)'
        })),
      ...this.feedbacks
        .filter(f => f.createdAt && !isNaN(new Date(f.createdAt).getTime()))
        .map(f => ({
          date: new Date(f.createdAt),
          title: f.sentence ? 'Journal Entry' : 'Shared Media',
          description: f.sentence || 'Photo/Audio shared',
          color: 'var(--chart-4)'
        }))
    ];

    this.timelineItems = combined
      .sort((a, b) => b.date.getTime() - a.date.getTime())
      .slice(0, 10); // Last 10


    // 3. Emotion Trends (Mocked slightly if discrete, else mapped)
    // Map emotions to 1-5 scale? Or just count?
    // User wants "Trend Lines".
    // Let's trend "Positivity" (Happy/Excited=1, others=0) or just count of entries per day?
    // "Timeline of users confidence levels"
    // Let's assume 'happy'/'excited' = High confidence. 'neutral' = Med. 'sad' = Low.
    const sentimentMap: { [key: string]: number } = {
      'happy': 3, 'excited': 3, 'grateful': 3,
      'neutral': 2, 'calm': 2, 'okay': 2,
      'sad': 1, 'angry': 1, 'anxious': 1
    };

    // Combine Feedbacks (type) and Journals (emotion)
    const combinedSentimentEvents = [
      ...this.feedbacks.map(f => ({ date: f.createdAt, sentiment: f.type })),
      ...this.journalEntries.map(j => ({ date: j.createdAt, sentiment: j.emotion }))
    ].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    // Aggregate by Day (Average Sentiment)
    const dailySentiments: { [date: string]: { total: number, count: number, dateObj: Date } } = {};

    console.log('Combined sentiment events:', combinedSentimentEvents.map(e => ({
      date: new Date(e.date).toDateString(),
      sentiment: e.sentiment,
      mapped: sentimentMap[e.sentiment?.toLowerCase()]
    })));

    combinedSentimentEvents.forEach(e => {
      if (!e.sentiment || !sentimentMap[e.sentiment.toLowerCase()]) {
        console.warn('Skipping entry - unmapped sentiment:', e.sentiment, 'on', new Date(e.date).toDateString());
        return;
      }

      const dateKey = new Date(e.date).toDateString(); // Groups by "Fri Jan 27 2026"
      if (!dailySentiments[dateKey]) {
        dailySentiments[dateKey] = { total: 0, count: 0, dateObj: new Date(e.date) };
      }
      dailySentiments[dateKey].total += sentimentMap[e.sentiment.toLowerCase()];
      dailySentiments[dateKey].count++;
    });

    this.emotionTrendData = Object.values(dailySentiments)
      .sort((a, b) => a.dateObj.getTime() - b.dateObj.getTime())
      .map(day => ({
        label: day.dateObj.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
        value: Math.round((day.total / day.count) * 10) / 10, // Round to 1 decimal
        timestamp: day.dateObj.getTime() // Add timestamp for accurate chart positioning
      }));

    console.log('Final emotionTrendData for chart:', this.emotionTrendData);

    this.hasEmotions = this.emotionTrendData.length > 0;

    // 4. Communication Method Stats
    let textCount = 0;
    let photoCount = 0;
    let voiceCount = 0;
    const totalFeedbacks = this.feedbacks.length;

    if (totalFeedbacks > 0) {
      this.feedbacks.forEach(f => {
        if (f.mediaUrl) {
          if (this.isAudio(f.mediaUrl) || this.isVideo(f.mediaUrl)) {
            voiceCount++;
          } else {
            photoCount++;
          }
        } else {
          textCount++;
        }
      });

      // Include Journal Entries in Communication Stats
      this.journalEntries.forEach(j => {
        if (j.mediaUrls && j.mediaUrls.length > 0) {
          // Check primary media type of the entry
          // If mixed, prioritize Voice > Photo
          const hasVoice = j.mediaUrls.some((url: string) => this.isAudio(url) || this.isVideo(url));
          if (hasVoice) {
            voiceCount++;
          } else {
            photoCount++;
          }
        } else {
          textCount++;
        }
      });

      const totalInteractions = textCount + photoCount + voiceCount;

      this.methodStats = {
        textPct: totalInteractions > 0 ? (textCount / totalInteractions) * 100 : 0,
        photoPct: totalInteractions > 0 ? (photoCount / totalInteractions) * 100 : 0,
        voicePct: totalInteractions > 0 ? (voiceCount / totalInteractions) * 100 : 0
      };
    } else {
      // If no feedbacks, still check journals
      this.journalEntries.forEach(j => {
        if (j.mediaUrls && j.mediaUrls.length > 0) {
          const hasVoice = j.mediaUrls.some((url: string) => this.isAudio(url) || this.isVideo(url));
          if (hasVoice) {
            voiceCount++;
          } else {
            photoCount++;
          }
        } else {
          textCount++;
        }
      });

      const totalInteractions = textCount + photoCount + voiceCount;

      this.methodStats = {
        textPct: totalInteractions > 0 ? (textCount / totalInteractions) * 100 : 0,
        photoPct: totalInteractions > 0 ? (photoCount / totalInteractions) * 100 : 0,
        voicePct: totalInteractions > 0 ? (voiceCount / totalInteractions) * 100 : 0
      };
    }
  }

  isAudio(url: string) {
    return url.includes('.webm') || url.includes('.mp3') || url.includes('.wav') || url.includes('.m4a') || url.includes('audio');
  }

  isVideo(url: string) {
    return url.includes('.mp4') || url.includes('video') || (url.includes('.webm') && !this.isAudio(url));
  }

  calculateFilteredStats() {
    const now = new Date();
    let startDate: Date | null = null;

    if (this.timeframe === 'week') {
      const day = now.getDay();
      const diff = now.getDate() - day + (day === 0 ? -6 : 1); // Adjust when day is Sunday
      startDate = new Date(now.setDate(diff));
      startDate.setHours(0, 0, 0, 0);
      this.goalStats = { journal: 10, practice: 10 };
    } else if (this.timeframe === 'month') {
      // Use rolling 30 days for better data visibility
      startDate = new Date();
      startDate.setDate(startDate.getDate() - 30);
      startDate.setHours(0, 0, 0, 0);
      this.goalStats = { journal: 40, practice: 40 };
    } else {
      this.goalStats = { journal: 0, practice: 0 }; // No specific goal for All Time
    }

    const filterByDate = (dateStr: string) => {
      if (!startDate) return true;
      return new Date(dateStr) >= startDate;
    };

    const completedTasks = this.tasks.filter(t => t.completed && (!startDate || (t.completedAt && filterByDate(t.completedAt)))).length;
    const totalTasks = this.tasks.filter(t => !startDate || (t.createdAt && filterByDate(t.createdAt))).length;
    const journalEntries = this.journalEntries.filter(j => filterByDate(j.createdAt)).length;
    const feedbackPractices = this.feedbacks.filter(f => filterByDate(f.createdAt)).length;

    this.filteredStats = {
      totalTasks,
      completedTasks,
      journalEntries,
      feedbackPractices
    };
  }

  setTimeframe(tf: 'week' | 'month' | 'all') {
    this.timeframe = tf;
    this.calculateFilteredStats();
  }

  getPercentage(current: number, target: number): number {
    if (!target) return 0;
    return Math.min((current / target) * 100, 100);
  }
}
