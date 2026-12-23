import { Pipe, PipeTransform } from '@angular/core';
import { environment } from '../environments/environment';

// The API serves uploads from its root (e.g. /uploads/x.png), not from /api,
// so the base is apiUrl without the trailing /api. With a relative apiUrl
// ('/api') the base is empty and the browser uses the page's own origin.
export const API_BASE_URL = environment.apiUrl.replace(/\/api\/?$/, '');

// Builds the full address of an image path stored by the API.
export function toImageUrl(path: string | null | undefined): string {
  if (!path) {
    return '';
  }
  // Absolute URLs (http, https, data, blob) are already complete
  if (/^(https?:|data:|blob:)/.test(path)) {
    return path;
  }
  return API_BASE_URL + (path.startsWith('/') ? path : '/' + path);
}

// Usage: <img [src]="produto.imagemDestaque | imageUrl" />
@Pipe({
  name: 'imageUrl',
  standalone: false,
})
export class ImageUrlPipe implements PipeTransform {
  transform(path: string | null | undefined): string {
    return toImageUrl(path);
  }
}
