import { Component, computed, input } from '@angular/core';

export type AlertTone = 'info' | 'success' | 'error';

/**
 * Inline notification banner. Errors use role="alert" so screen readers announce
 * them straight away; everything else is a polite status update.
 */
@Component({
  selector: 'app-alert',
  host: {
    class: 'alert',
    '[class.alert--info]': "tone() === 'info'",
    '[class.alert--success]': "tone() === 'success'",
    '[class.alert--error]': "tone() === 'error'",
    '[attr.role]': "tone() === 'error' ? 'alert' : 'status'",
  },
  template: `
    <svg class="alert__icon" viewBox="0 0 20 20" aria-hidden="true">
      <path [attr.d]="iconPath()" />
    </svg>
    <div class="alert__body">
      @if (heading()) {
        <p class="alert__heading">{{ heading() }}</p>
      }
      <ng-content />
    </div>
  `,
})
export class Alert {
  readonly tone = input<AlertTone>('info');
  readonly heading = input<string>();

  protected readonly iconPath = computed(() => {
    switch (this.tone()) {
      case 'success':
        return 'M10 2a8 8 0 1 0 0 16 8 8 0 0 0 0-16Zm3.7 6.2-4.2 4.6a.8.8 0 0 1-1.2 0l-2-2.1a.8.8 0 1 1 1.2-1.1l1.4 1.5 3.6-4a.8.8 0 1 1 1.2 1.1Z';
      case 'error':
        return 'M10 2a8 8 0 1 0 0 16 8 8 0 0 0 0-16Zm0 4a.9.9 0 0 1 .9.9v3.6a.9.9 0 1 1-1.8 0V6.9A.9.9 0 0 1 10 6Zm0 8.6a1 1 0 1 1 0-2 1 1 0 0 1 0 2Z';
      default:
        return 'M10 2a8 8 0 1 0 0 16 8 8 0 0 0 0-16Zm0 3.5a1 1 0 1 1 0 2 1 1 0 0 1 0-2Zm1 9.5H9V9h2v6Z';
    }
  });
}
