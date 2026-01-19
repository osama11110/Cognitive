import { Component, Input, Output, EventEmitter, ContentChild, TemplateRef, Directive, ElementRef, ViewChild, input, model, computed, NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { cn } from './utils';
import { X } from 'lucide-angular';
import { LucideAngularModule } from 'lucide-angular';

@NgModule({
  imports: [LucideAngularModule.pick({ X })],
  exports: [LucideAngularModule]
})
export class IconsModule { }

@Component({
  selector: 'ui-dialog',
  standalone: true,
  imports: [CommonModule],
  template: `
    <ng-content></ng-content>
  `
})
export class DialogComponent {
  readonly open = model<boolean>(false);
}

@Component({
  selector: 'ui-dialog-content',
  standalone: true,
  imports: [CommonModule, IconsModule],
  template: `
    <div *ngIf="dialog.open()" class="fixed inset-0 z-50 flex items-center justify-center">
      <!-- Overlay -->
      <div 
        class="fixed inset-0 z-50 bg-black/50 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0"
        (click)="close()"
      ></div>
      
      <!-- Content -->
      <div 
        [class]="computedClass()"
        role="dialog"
      >
        <ng-content></ng-content>
        <button 
          class="absolute top-4 right-4 rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none data-[state=open]:bg-accent data-[state=open]:text-muted-foreground"
          (click)="close()"
        >
          <lucide-icon name="x" class="h-4 w-4"></lucide-icon>
          <span class="sr-only">Close</span>
        </button>
      </div>
    </div>
  `
})
export class DialogContentComponent {
  readonly class = input<string>('');

  constructor(public dialog: DialogComponent) { }

  computedClass = computed(() => {
    return cn(
      "z-50 grid w-full max-w-lg gap-4 border bg-background p-6 shadow-lg duration-200 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 sm:rounded-lg",
      this.class()
    );
  });

  close() {
    this.dialog.open.set(false);
  }
}

@Component({
  selector: 'ui-dialog-header',
  standalone: true,
  imports: [CommonModule],
  template: '<ng-content></ng-content>',
  host: {
    '[class]': 'computedClass()'
  }
})
export class DialogHeaderComponent {
  readonly class = input<string>('');

  computedClass = computed(() => {
    return cn("flex flex-col gap-1.5 text-center sm:text-left", this.class());
  });
}

@Component({
  selector: 'ui-dialog-title',
  standalone: true,
  imports: [CommonModule],
  template: '<ng-content></ng-content>',
  host: {
    '[class]': 'computedClass()'
  }
})
export class DialogTitleComponent {
  readonly class = input<string>('');

  computedClass = computed(() => {
    return cn("text-lg font-semibold leading-none tracking-tight", this.class());
  });
}

export const DIALOG_COMPONENTS = [
  DialogComponent,
  DialogContentComponent,
  DialogHeaderComponent,
  DialogTitleComponent
] as const;
