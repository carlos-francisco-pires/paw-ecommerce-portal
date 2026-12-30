import { Injectable } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';

// Shows short in-app messages (snack bars) instead of browser pop-ups,
// so every screen gives feedback with the same look, position and duration.
@Injectable({ providedIn: 'root' })
export class NotificationService {
  // Errors stay a little longer so there is time to read them
  private static readonly SUCCESS_DURATION_MS = 3000;
  private static readonly ERROR_DURATION_MS = 5000;
  // Messages with an action stay long enough to reach the button
  private static readonly ACTION_DURATION_MS = 5000;

  constructor(private snackBar: MatSnackBar) {}

  success(message: string) {
    this.open(message, 'snack-success', NotificationService.SUCCESS_DURATION_MS);
  }

  /**
   * Success message with a link-like action instead of "Fechar"
   * (e.g. "Ver carrinho" after adding a product). onAction runs only when
   * the action is clicked; the message still closes on its own.
   */
  successWithAction(message: string, action: string, onAction: () => void) {
    this.snackBar
      .open(message, action, {
        duration: NotificationService.ACTION_DURATION_MS,
        panelClass: 'snack-success',
        horizontalPosition: 'center',
        verticalPosition: 'bottom',
      })
      .onAction()
      .subscribe(onAction);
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
