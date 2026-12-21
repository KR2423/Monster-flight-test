import { Component } from '@angular/core';

@Component({
  selector: 'app-brand-mark',
  host: { class: 'brand-mark', 'aria-hidden': 'true' },
  template: `
    <svg viewBox="0 0 24 24" fill="currentColor">
      <path
        d="M21.4 15.6v-1.9l-8-5V3.5a1.4 1.4 0 0 0-2.8 0v5.2l-8 5v1.9l8-2.5v5.2l-2 1.5V21l3.4-1 3.4 1v-1.3l-2-1.5v-5.2l8 2.6Z"
      />
    </svg>
  `,
})
export class BrandMark {}
