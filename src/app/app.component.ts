import { AfterViewInit, Component, ElementRef, OnDestroy, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  IModelApp,
  BlankConnection,
  ScreenViewport,
  SpatialViewState,
  StandardViewId,
} from '@itwin/core-frontend';
import { Range3d } from '@itwin/core-geometry';
import { Cartographic } from '@itwin/core-common';

type ModelOption = { key: string; label: string; tilesetUrl: string };

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss'],
})
export class AppComponent implements AfterViewInit, OnDestroy {
  @ViewChild('viewportDiv', { static: true }) viewportDivRef!: ElementRef<HTMLDivElement>;

  models: ModelOption[] = [
    {
      key: 'A-8873',
      label: 'A-8873 Mausoleum 3SM',
      tilesetUrl: 'assets/models/A-8873-Mausoleum-3SM/tileset.json',
    },
    {
      key: 'A-9044',
      label: 'A-9044 Nahal Zalmon Mill 3SM',
      tilesetUrl: 'assets/models/A-9044-Nahal-Zalmon-Mill-3SM/tileset.json',
    },
  ];
  selectedKey = this.models[0].key;

  private connection?: BlankConnection;
  private view?: SpatialViewState;
  private vp?: ScreenViewport;
  private resizeObserver?: ResizeObserver;
  private initialExtents?: Range3d;

  async ngAfterViewInit(): Promise<void> {
    await this.createBlankView();
    await this.loadSelectedReality();
    this.attachViewport();
    this.observeResize();
  }

  ngOnDestroy(): void {
    this.resizeObserver?.disconnect();
    this.vp?.dispose();
    this.connection?.close();
  }

  async onModelChange(key: string): Promise<void> {
    this.selectedKey = key;
    await this.loadSelectedReality();
    this.vp?.invalidateScene();
  }

  private async createBlankView(): Promise<void> {
    // Use web-mercator blank connection; extents large enough to show dataset
    const meters = 1000;
    const extents = new Range3d(0, 0, -50, 500 * meters, 500 * meters, 200 * meters);
    this.initialExtents = extents;

    this.connection = BlankConnection.create({
      name: 'Blank',
      location: Cartographic.fromDegrees({ longitude: 35.5, latitude: 32.9, height: 0 }), // rough IL coords; adjust if needed
      extents,
    });

    const origin = extents.center;
    const size = extents.diagonal();
    this.view = SpatialViewState.createBlank(this.connection, origin, size);

    // Zoom to model area
    this.view!.setStandardRotation(StandardViewId.Iso);
  }

  private async loadSelectedReality(): Promise<void> {
    if (!this.view) return;

    // Clear current reality models
    this.view.displayStyle.settings.contextRealityModels.clear();

    const model = this.models.find((m) => m.key === this.selectedKey)!;

    this.view.displayStyle.settings.contextRealityModels.add({
      name: model.label,
      tilesetUrl: model.tilesetUrl, // points to tileset.json under assets
      // Optionally clamp to ground if data is in ECEF; otherwise leave undefined
      // tilesetUrl content should determine positioning
    });

    await this.view.displayStyle.load();
  }

  private attachViewport(): void {
    if (!this.view) return;

    const hostDiv = this.viewportDivRef.nativeElement;
    this.vp = ScreenViewport.create(hostDiv, this.view);
    IModelApp.viewManager.addViewport(this.vp);
    if (this.initialExtents) {
      this.vp.zoomToVolume(this.initialExtents);
    }
    this.vp.invalidateScene();
  }

  private observeResize(): void {
    if (!this.vp) return;
    const hostDiv = this.viewportDivRef.nativeElement;
    this.resizeObserver = new ResizeObserver(() => {
      // ScreenViewport listens to element size; invalidating is sufficient
      this.vp?.invalidateScene();
    });
    this.resizeObserver.observe(hostDiv);
  }
}