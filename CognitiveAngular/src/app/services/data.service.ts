import { Injectable, inject } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { AuthService } from './auth.service';
import { API_BASE_URL } from '../config';

export interface Subtask {
    title: string;
    completed: boolean;
    photoUrl?: string;
    completedAt?: string;
}

export interface Task {
    id: string;
    title: string;
    description: string;
    patientId?: string;
    patientName?: string;
    subtasks: Subtask[];
    completed: boolean;
    photoUrl?: string;
    createdAt: string;
    completedAt?: string;
    rewardType?: 'thumbs-up' | 'photo';
    rewardPhotoUrl?: string;
}

export interface JournalEntry {
    id: string;
    content: string;
    emotion: string;
    mediaUrls: string[];
    createdAt: string;
}

export interface Patient {
    id: string;
    name: string;
    email: string;
}

export interface ProgressStats {
    totalTasks: number;
    completedTasks: number;
    journalEntries: number;
    feedbackPractices: number;
    completionRate: number;
}

export interface Feedback {
    id: string;
    type: string;
    sentence: string;
    mediaUrl?: string;
    createdAt: string;
}

export interface Settings {
    textSize: 'small' | 'medium' | 'large' | 'xl';
    highContrast: boolean;
    voiceEnabled: boolean;
    textToSpeech: boolean;
}

@Injectable({
    providedIn: 'root'
})
export class DataService {
    private authService = inject(AuthService);

    private tasksSubject = new BehaviorSubject<Task[]>([]);
    private journalEntriesSubject = new BehaviorSubject<JournalEntry[]>([]);
    private patientsSubject = new BehaviorSubject<Patient[]>([]);

    private loadingTasksSubject = new BehaviorSubject<boolean>(false);
    private loadingJournalSubject = new BehaviorSubject<boolean>(false);
    private loadingPatientsSubject = new BehaviorSubject<boolean>(false);

    tasks$ = this.tasksSubject.asObservable();
    journalEntries$ = this.journalEntriesSubject.asObservable();
    patients$ = this.patientsSubject.asObservable();

    loadingTasks$ = this.loadingTasksSubject.asObservable();
    loadingJournal$ = this.loadingJournalSubject.asObservable();
    loadingPatients$ = this.loadingPatientsSubject.asObservable();

    private tasksLoaded = false;
    private journalLoaded = false;
    private patientsLoaded = false;

    async loadTasks(force = false) {
        if (this.tasksLoaded && !force) return;

        this.loadingTasksSubject.next(true);
        try {
            const token = this.authService.accessTokenValue;
            if (!token) return;

            const response = await fetch(`${API_BASE_URL}/tasks`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });

            if (response.ok) {
                const { tasks } = await response.json();
                const safeTasks = tasks.map((t: any) => ({ ...t, subtasks: t.subtasks || [] }));
                this.tasksSubject.next(safeTasks);
                this.tasksLoaded = true;
            }
        } catch (error) {
            console.error('Error fetching tasks:', error);
        } finally {
            this.loadingTasksSubject.next(false);
        }
    }

    async loadJournal(force = false) {
        if (this.journalLoaded && !force) return;

        this.loadingJournalSubject.next(true);
        try {
            const token = this.authService.accessTokenValue;
            if (!token) return;

            const response = await fetch(`${API_BASE_URL}/journal`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });

            if (response.ok) {
                const { entries } = await response.json();
                this.journalEntriesSubject.next(entries);
                this.journalLoaded = true;
            }
        } catch (error) {
            console.error('Error fetching journal:', error);
        } finally {
            this.loadingJournalSubject.next(false);
        }
    }

    async loadPatients(force = false) {
        if (this.patientsLoaded && !force) return;

        this.loadingPatientsSubject.next(true);
        try {
            const token = this.authService.accessTokenValue;
            if (!token) return;

            const response = await fetch(`${API_BASE_URL}/patients`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });

            if (response.ok) {
                const { patients } = await response.json();
                this.patientsSubject.next(patients);
                this.patientsLoaded = true;
            }
        } catch (error) {
            console.error('Error fetching patients:', error);
        } finally {
            this.loadingPatientsSubject.next(false);
        }
    }

    // Helper to update local state after a task is completed/updated
    updateTask(updatedTask: Partial<Task>) {
        const currentTasks = this.tasksSubject.value;
        const index = currentTasks.findIndex(t => t.id === updatedTask.id);
        if (index !== -1) {
            const currentTask = currentTasks[index];
            const mergedTask = { ...currentTask, ...updatedTask };
            const newTasks = [...currentTasks];
            newTasks[index] = mergedTask as Task;
            this.tasksSubject.next(newTasks);
        }
    }

    // Helper to add a new journal entry locally
    addJournalEntry(entry: JournalEntry) {
        this.loadJournal(true);
    }

    async createPatient(data: any): Promise<{ success: boolean; error?: string }> {
        try {
            const token = this.authService.accessTokenValue;
            const response = await fetch(`${API_BASE_URL}/create-patient`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(data)
            });

            if (response.ok) {
                this.loadPatients(true);
                return { success: true };
            } else {
                const errorData = await response.json();
                return { success: false, error: errorData.error || 'Failed to create patient' };
            }
        } catch (error: any) {
            return { success: false, error: error.message || 'Failed to create patient' };
        }
    }

    async updatePatient(id: string, data: any): Promise<{ success: boolean; error?: string }> {
        try {
            const token = this.authService.accessTokenValue;
            const response = await fetch(`${API_BASE_URL}/patients/${id}`, {
                method: 'PATCH',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(data)
            });

            if (response.ok) {
                this.loadPatients(true);
                return { success: true };
            } else {
                const errorData = await response.json();
                return { success: false, error: errorData.error || 'Failed to update patient' };
            }
        } catch (error: any) {
            return { success: false, error: error.message || 'Failed to update patient' };
        }
    }

    async deletePatient(id: string): Promise<boolean> {
        try {
            const token = this.authService.accessTokenValue;
            const response = await fetch(`${API_BASE_URL}/patients/${id}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` }
            });

            if (response.ok) {
                this.loadPatients(true);
                return true;
            }
            return false;
        } catch (error) {
            console.error('Error deleting patient:', error);
            return false;
        }
    }

    async createTask(taskData: any): Promise<boolean> {
        try {
            const token = this.authService.accessTokenValue;
            const response = await fetch(`${API_BASE_URL}/tasks`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(taskData)
            });

            if (response.ok) {
                this.loadTasks(true); // Refresh tasks
                return true;
            }
            return false;
        } catch (error) {
            console.error('Error creating task:', error);
            return false;
        }
    }

    async getProgress(patientId: string): Promise<ProgressStats | null> {
        try {
            const token = this.authService.accessTokenValue;
            const response = await fetch(`${API_BASE_URL}/progress/${patientId}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });

            if (response.ok) {
                return await response.json();
            }
            return null;
        } catch (error) {
            console.error('Error fetching progress:', error);
            return null;
        }
    }

    async getFeedback(patientId: string): Promise<Feedback[]> {
        try {
            const token = this.authService.accessTokenValue;
            const response = await fetch(`${API_BASE_URL}/feedback?patientId=${patientId}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });

            if (response.ok) {
                const data = await response.json();
                return data.feedbacks || [];
            }
            return [];
        } catch (error) {
            console.error('Error fetching feedback:', error);
            return [];
        }
    }
    async getJournal(patientId: string): Promise<JournalEntry[]> {
        try {
            const token = this.authService.accessTokenValue;
            const response = await fetch(`${API_BASE_URL}/journal?patientId=${patientId}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });

            if (response.ok) {
                const data = await response.json();
                return data.entries || [];
            }
            return [];
        } catch (error) {
            console.error('Error fetching journal:', error);
            return [];
        }
    }
}
