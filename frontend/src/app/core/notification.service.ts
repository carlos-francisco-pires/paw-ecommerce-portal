import { Injectable } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';

// Shows short in-app messages (snack bars) instead of the browser alert(),
// so every screen gives feedback with the same look, position and duration.
@Injectable({ providedIn: 'root' })
export class NotificationService {
  // Errors stay a little longer so there is time to read them
  private static readonly SUCCESS_DURATION_MS = 3000;
  private static readonly ERROR_DURATION_MS = 5000;

  constructor(private snackBar: MatSnackBar) {}

  success(message: string) {
    this.open(message, 'snack-success', NotificationService.SUCCESS_DURATION_MS);
  }

  error(message: string) {
    this.open(message, 'snack-error', NotificationService.ERROR_DURATION_MS);
  }

  private open(message: string, panelClass: string, duration: number) {
    this.snackBar.open(message, 'Fechar', {
      duration,
      panelClass,
      horizontalPosition: 'center',
      verticalPosition: 'bottom',
    });
  }
}
