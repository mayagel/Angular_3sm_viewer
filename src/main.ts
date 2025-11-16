import { bootstrapApplication } from '@angular/platform-browser';
import { AppComponent } from './app/app.component';

import { IModelApp, RenderSystem } from '@itwin/core-frontend';

async function startup() {
  await IModelApp.startup();
  await bootstrapApplication(AppComponent, {
    providers: [],
  });
}

startup();