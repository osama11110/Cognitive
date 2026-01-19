import { Component, Input, inject, OnInit, OnChanges, SimpleChanges, NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DataService, Patient, ProgressStats, Feedback, Task } from '../services/data.service';
import { CardComponent } from './ui/card.component';
import { ProgressComponent } from './ui/progress.component';
import { ButtonComponent } from './ui/button.component';
import { TabsComponent, TabsListComponent, TabsTriggerComponent, TabsContentComponent } from './ui/tabs.component';
import { LucideAngularModule, CheckCircle2, BookOpen, MessageSquare, ListTodo, Calendar, TrendingUp, Award } from 'lucide-angular';
import { TranslatePipe } from '../pipes/translate.pipe';
import { LanguageService } from '../services/language.service';

@NgModule({
  imports: [LucideAngularModule.pick({ CheckCircle2, BookOpen, MessageSquare, ListTodo, Calendar, TrendingUp, Award })],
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
    IconsModule,
    TranslatePipe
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
            <!-- Weekly Summary -->
            <ui-card style="background-color: var(--primary); color: var(--primary-foreground)" class="p-6">
              <div class="flex items-center gap-3 mb-4">
                <div style="background-color: rgba(255, 255, 255, 0.2)" class="w-12 h-12 rounded-full flex items-center justify-center">
                  <lucide-icon name="calendar" class="w-6 h-6"></lucide-icon>
                </div>
                <h3 style="color: var(--primary-foreground)">{{ 'weekly_activity' | translate }}</h3>
              </div>
              <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <p style="color: var(--primary-foreground); opacity: 0.9">{{ 'tasks_completed' | translate }}</p>
                  <p style="color: var(--primary-foreground)">{{ weeklyStats.weeklyCompletedTasks }}</p>
                </div>
                <div>
                  <p style="color: var(--primary-foreground); opacity: 0.9">{{ 'journal_entries' | translate }}</p>
                  <p style="color: var(--primary-foreground)">{{ weeklyStats.weeklyJournals }}</p>
                </div>
                <div>
                  <p style="color: var(--primary-foreground); opacity: 0.9">{{ 'practice_sessions' | translate }}</p>
                  <p style="color: var(--primary-foreground)">{{ weeklyPractices }}</p>
                </div>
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
                  <ui-progress [value]="stats.completionRate" class="h-3"></ui-progress>
                  <p style="color: var(--muted-foreground)" class="mt-2">
                    {{ stats.completionRate | number:'1.0-0' }}{{ 'percent_complete' | translate }}
                  </p>
                </div>
              </div>
            </ui-card>

            <!-- Activity Stats Grid -->
            <div class="grid md:grid-cols-3 gap-4">
              <ui-card style="background-color: var(--card); border-color: var(--border)" class="p-6">
                <div class="flex items-center gap-3 mb-3">
                  <div style="background-color: color-mix(in srgb, var(--primary), transparent 80%)" class="w-10 h-10 rounded-full flex items-center justify-center">
                    <lucide-icon name="list-todo" style="color: var(--primary)" class="w-5 h-5"></lucide-icon>
                  </div>
                  <h4 style="color: var(--foreground)">{{ 'all_tasks' | translate }}</h4>
                </div>
                <p style="color: var(--muted-foreground)">
                  {{ stats.totalTasks }} {{ 'total' | translate }}
                </p>
                <p style="color: var(--chart-2)" class="mt-1">
                  {{ stats.completedTasks }} {{ 'completed_lower' | translate }}
                </p>
              </ui-card>

              <ui-card style="background-color: var(--card); border-color: var(--border)" class="p-6">
                <div class="flex items-center gap-3 mb-3">
                  <div style="background-color: color-mix(in srgb, var(--chart-4), transparent 80%)" class="w-10 h-10 rounded-full flex items-center justify-center">
                    <lucide-icon name="book-open" style="color: var(--chart-4)" class="w-5 h-5"></lucide-icon>
                  </div>
                  <h4 style="color: var(--foreground)">{{ 'journal' | translate }}</h4>
                </div>
                <p style="color: var(--muted-foreground)">
                  {{ stats.journalEntries }} {{ 'entries' | translate }}
                </p>
                <p style="color: var(--chart-4)" class="mt-1">
                  {{ weeklyStats.weeklyJournals }} {{ 'this_week' | translate }}
                </p>
              </ui-card>

              <ui-card style="background-color: var(--card); border-color: var(--border)" class="p-6">
                <div class="flex items-center gap-3 mb-3">
                  <div style="background-color: color-mix(in srgb, var(--chart-5), transparent 80%)" class="w-10 h-10 rounded-full flex items-center justify-center">
                    <lucide-icon name="message-square" style="color: var(--chart-5)" class="w-5 h-5"></lucide-icon>
                  </div>
                  <h4 style="color: var(--foreground)">{{ 'feedback' | translate }}</h4>
                </div>
                <p style="color: var(--muted-foreground)">
                  {{ stats.feedbackPractices }} {{ 'total_sessions' | translate }}
                </p>
                <p style="color: var(--chart-5)" class="mt-1">
                  {{ weeklyPractices }} {{ 'this_week' | translate }}
                </p>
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
                  <img *ngIf="task.photoUrl" [src]="task.photoUrl" alt="Task completion" class="mt-3 rounded-lg max-w-xs" style="border: 1px solid var(--border)" />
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
                <audio [src]="entry.mediaUrl" controls class="w-full rounded-lg" style="background-color: var(--background)"></audio>
              </div>
              <div *ngIf="isVideo(entry.mediaUrl)" class="w-full">
                <video [src]="entry.mediaUrl" controls class="w-full rounded-lg" style="max-height: 400px; border: 1px solid var(--border)"></video>
              </div>
              <img *ngIf="!isAudio(entry.mediaUrl) && !isVideo(entry.mediaUrl)" [src]="entry.mediaUrl" alt="Shared media" class="rounded-lg w-full max-w-md" style="border: 1px solid var(--border)" />
            </div>
          </ui-card>
        </ui-tabs-content>

        <ui-tabs-content value="insights" class="space-y-6">
          <!-- Emotion Trends -->
          <ui-card style="background-color: var(--card)" class="p-6">
            <div class="flex items-center gap-3 mb-4">
              <div style="background-color: color-mix(in srgb, var(--chart-4), transparent 80%)" class="w-10 h-10 rounded-full flex items-center justify-center">
                <lucide-icon name="trending-up" style="color: var(--chart-4)" class="w-5 h-5"></lucide-icon>
              </div>
              <h3 style="color: var(--foreground)">{{ 'emotional_wellbeing' | translate }}</h3>
            </div>
            
            <p *ngIf="!hasEmotions" style="color: var(--muted-foreground)">{{ 'no_emotion_data' | translate }}</p>
            
            <div *ngIf="hasEmotions" class="space-y-3">
              <div *ngFor="let item of emotionDistribution | keyvalue">
                <div class="flex items-center justify-between mb-2">
                  <p style="color: var(--foreground)" class="capitalize">{{ item.key | translate }}</p>
                  <p style="color: var(--muted-foreground)">{{ item.value }} {{ 'times' | translate }}</p>
                </div>
                <ui-progress [value]="(item.value / (stats?.journalEntries || 1)) * 100" class="h-2"></ui-progress>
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
  tasks: Task[] = [];
  loading = true;
  weeklyPractices = 0;
  weeklyStats = { weeklyCompletedTasks: 0, weeklyJournals: 0 };
  recentTasks: Task[] = [];
  emotionDistribution: { [key: string]: number } = {};
  hasEmotions = false;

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
      const [stats, feedbacks, tasks] = await Promise.all([
        this.dataService.getProgress(this.patient.id),
        this.dataService.getFeedback(this.patient.id),
        this.fetchTasksForPatient(this.patient.id)
      ]);

      this.stats = stats;
      this.feedbacks = feedbacks;
      this.tasks = tasks;

      this.calculateStats();
    } catch (error) {
      console.error('Error loading patient data:', error);
    } finally {
      this.loading = false;
    }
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
    // We can use DataService.tasks$ if it's already loaded with all tasks.
    // But to be safe and independent, let's just fetch.
    // However, DataService doesn't expose a direct "getTasks" method that returns a promise of tasks, only loadTasks which updates subject.
    // I'll add a helper or just use the subject.
    // Let's use the subject.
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

    // Weekly Stats
    const weeklyCompletedTasks = this.tasks.filter(
      t => t.completed && t.completedAt && new Date(t.completedAt) > weekAgo
    ).length;

    // Note: stats.journalEntries is total. We don't have individual journal entries here to count weekly.
    // The React code used stats.journalEntries as weeklyJournals which seems wrong or simplified.
    // "const weeklyJournals = stats ? stats.journalEntries : 0;" -> This is total.
    // I'll stick to the React logic for now.
    const weeklyJournals = this.stats.journalEntries;

    this.weeklyStats = { weeklyCompletedTasks, weeklyJournals };

    // Weekly Practices
    this.weeklyPractices = this.feedbacks.filter(f =>
      new Date(f.createdAt) > weekAgo
    ).length;

    // Recent Activity
    this.recentTasks = this.tasks
      .filter(t => t.completed && t.completedAt)
      .sort((a, b) => new Date(b.completedAt!).getTime() - new Date(a.completedAt!).getTime())
      .slice(0, 5);

    // Emotion Distribution
    this.emotionDistribution = {};
    this.feedbacks.forEach(f => {
      if (f.type) {
        this.emotionDistribution[f.type] = (this.emotionDistribution[f.type] || 0) + 1;
      }
    });
    this.hasEmotions = Object.keys(this.emotionDistribution).length > 0;
  }

  isAudio(url: string) {
    return url.includes('.webm') || url.includes('.mp3') || url.includes('.wav') || url.includes('.m4a') || url.includes('audio');
  }

  isVideo(url: string) {
    return url.includes('.mp4') || url.includes('video') || (url.includes('.webm') && !this.isAudio(url));
  }
}
