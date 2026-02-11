import { Pipe, PipeTransform, inject } from '@angular/core';
import { API_BASE_URL } from '../config';
import { AuthService } from '../services/auth.service';

@Pipe({
    name: 'fileUrl',
    standalone: true
})
export class FileUrlPipe implements PipeTransform {
    private authService = inject(AuthService);

    transform(url: string | null | undefined): string {
        if (!url) return '';

        const token = this.authService.accessTokenValue;
        const appendToken = (u: string) => {
            if (!token) return u;
            const separator = u.includes('?') ? '&' : '?';
            return `${u}${separator}token=${token}`;
        };

        // Handle both relative and absolute URLs containing /uploads/
        if (url.includes('/uploads/')) {
            const filename = url.split('/uploads/')[1];
            if (filename) {
                return appendToken(`${API_BASE_URL}/files/${filename}`);
            }
        }

        // Handle URLs that might already be pointing to /files/ but need base URL
        if (url.includes('/files/') && !url.startsWith('http')) {
            const filename = url.split('/files/')[1];
            if (filename) {
                return appendToken(`${API_BASE_URL}/files/${filename}`);
            }
        }

        // If it's already a full /files/ URL, ensure token is appended if needed
        if (url.includes('/files/') && url.startsWith('http')) {
            return appendToken(url);
        }

        return url;
    }
}
