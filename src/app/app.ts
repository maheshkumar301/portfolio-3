import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { CursorComponent } from './components/cursor/cursor.component';
import { ResumeModalComponent } from './components/resume-modal/resume-modal.component';

@Component({
  selector: 'app-root',
  imports: [CursorComponent, ResumeModalComponent, RouterOutlet],
  template: `
    <app-cursor />
    <app-resume-modal />
    <router-outlet />
  `,
})
export class App {}
