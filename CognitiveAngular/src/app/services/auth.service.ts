import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { BehaviorSubject, Observable, from, of } from 'rxjs';
import { map, switchMap, tap, catchError } from 'rxjs/operators';
import { API_BASE_URL } from '../config';

export interface User {
    id: string;
    email: string;
    name: string;
    role: 'patient' | 'caregiver';
}

interface AuthResponse {
    token: string;
    user: User;
    error?: string;
}

@Injectable({
    providedIn: 'root'
})
export class AuthService {
    private userSubject = new BehaviorSubject<User | null>(null);
    private tokenSubject = new BehaviorSubject<string | null>(null);
    private loadingSubject = new BehaviorSubject<boolean>(true);

    user$ = this.userSubject.asObservable();
    token$ = this.tokenSubject.asObservable();
    loading$ = this.loadingSubject.asObservable();

    constructor() {
        this.init();
    }

    private init() {
        const storedToken = sessionStorage.getItem('token');
        if (storedToken) {
            this.tokenSubject.next(storedToken);
            this.fetchProfile(storedToken).then(() => {
                this.loadingSubject.next(false);
            });
        } else {
            this.loadingSubject.next(false);
        }
    }

    private async fetchProfile(token: string) {
        try {
            const response = await fetch(`${API_BASE_URL}/profile`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });

            if (response.ok) {
                const { profile } = await response.json();
                this.userSubject.next(profile);
            } else {
                this.signOut();
            }
        } catch (error) {
            console.error('Error fetching profile:', error);
            this.signOut();
        }
    }

    async signIn(email: string, password: string): Promise<void> {
        const response = await fetch(`${API_BASE_URL}/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });

        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Login failed');

        this.handleAuthSuccess(data);
    }

    async signUp(email: string, password: string, name: string, role: 'patient' | 'caregiver'): Promise<void> {
        const response = await fetch(`${API_BASE_URL}/signup`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password, name, role })
        });

        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Signup failed');

        this.handleAuthSuccess(data);
    }

    private router = inject(Router);

    async signOut(): Promise<void> {
        this.userSubject.next(null);
        this.tokenSubject.next(null);
        sessionStorage.removeItem('token');
        this.router.navigate(['/login']);
    }

    private handleAuthSuccess(data: AuthResponse) {
        this.tokenSubject.next(data.token);
        this.userSubject.next(data.user);
        sessionStorage.setItem('token', data.token);
    }

    get currentUserValue(): User | null {
        return this.userSubject.value;
    }

    get accessTokenValue(): string | null {
        return this.tokenSubject.value;
    }
}
