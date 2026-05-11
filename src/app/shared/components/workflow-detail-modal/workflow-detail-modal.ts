import {
  Component,
  Input,
  Output,
  EventEmitter,
  OnChanges,
  OnDestroy,
  AfterViewChecked,
  ElementRef,
  ViewChild,
  inject,
  signal,
  ChangeDetectorRef,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { WorkflowDefinition } from '../../../core/services/workflow-definition.service';
import { ScannerApiService, ScannerDto, ScannerConfigDto } from '../../../core/api/scanner-api.service';
import { BpmnXmlTransformer } from '../../../features/workflow-designer/utils/bpmn-xml-transformer';
import { InstanceService } from '../../../core/services/instance.service';
import { forkJoin, of } from 'rxjs';
import { catchError, map, switchMap } from 'rxjs/operators';

interface CanvasService {
  zoom(value: string): void;
}

interface ZoomScrollService {
  zoom(delta: number, position: { x: number; y: number }): void;
}

interface BpmnViewerLike {
  importXML(xml: string): Promise<unknown>;
  get(service: 'canvas'): CanvasService;
  get(service: 'zoomScroll'): ZoomScrollService;
  destroy(): void;
}

@Component({
  selector: 'app-workflow-detail-modal',
  imports: [CommonModule],
  templateUrl: './workflow-detail-modal.html',
  styleUrl: './workflow-detail-modal.scss',
})
export class WorkflowDetailModal implements OnChanges, AfterViewChecked, OnDestroy {

  @Input() visible = false;
  @Input() definition: WorkflowDefinition | null = null;
  @Output() close = new EventEmitter<void>();

  @ViewChild('bpmnCanvas')  canvasRef?:  ElementRef<HTMLDivElement>;
  @ViewChild('modalBody')   bodyRef?:    ElementRef<HTMLDivElement>;
  @ViewChild('xmlSection')  xmlSectionRef?: ElementRef<HTMLDivElement>;

  private scannerApi      = inject(ScannerApiService);
  private cdr             = inject(ChangeDetectorRef);
  private instanceService = inject(InstanceService);

  mappedScanners  = signal<{ scanner: ScannerDto; config: ScannerConfigDto }[]>([]);
  loadingScanners = signal(false);

  xmlCopied      = signal(false);
  xmlDownloaded  = signal(false);
  xmlPanelOpen   = signal(false);

  canvasXml      = signal('');
  diagramLoading = signal(false);
  diagramError   = signal<string | null>(null);

  private viewer: BpmnViewerLike | null = null;
  private pendingRender      = false;
  private renderedDiagramKey = '';

  isSupervisor = this.instanceService.isSupervisor;

  ngOnChanges(): void {
    if (this.visible && this.definition) {
      this.mappedScanners.set([]);
      this.xmlPanelOpen.set(false);
      this.loadMappedScanners();
      this.diagramError.set(null);
      this.destroyViewer();
      this.renderedDiagramKey = '';

      if (this.definition.bpmn_xml) {
        this.canvasXml.set(BpmnXmlTransformer.toCanvasXml(this.definition.bpmn_xml));
        this.diagramLoading.set(true);
        this.diagramError.set(null);
        this.pendingRender = true;
        this.cdr.markForCheck();
      } else {
        this.canvasXml.set('');
      }
    } else {
      this.mappedScanners.set([]);
      this.canvasXml.set('');
      this.xmlPanelOpen.set(false);
      this.diagramError.set(null);
      this.destroyViewer();
    }
  }

  ngAfterViewChecked(): void {
    if (this.pendingRender && this.canvasRef?.nativeElement) {
      this.pendingRender = false;
      const xml = this.canvasXml();
      if (xml) setTimeout(() => this.renderDiagram(xml), 0);
    }
  }

  ngOnDestroy(): void {
    this.destroyViewer();
  }

  private loadMappedScanners(): void {
    if (!this.definition) return;
    this.loadingScanners.set(true);

    this.scannerApi.listScanners().pipe(
      switchMap(scanners => {
        if (scanners.length === 0) return of([]);
        return forkJoin(
          scanners.map(scanner =>
            this.scannerApi.getActiveConfig(scanner.scanner_id).pipe(
              map(config => ({ scanner, config })),
              catchError(() => of({ scanner, config: null }))
            )
          )
        );
      })
    ).subscribe({
      next: (results) => {
        const mapped = results
          .filter(r =>
            r.config &&
            r.config.workflow_key === this.definition!.workflow_key &&
            r.config.version === this.definition!.version
          )
          .map(r => ({ scanner: r.scanner, config: r.config! }));
        this.mappedScanners.set(mapped);
        this.loadingScanners.set(false);
      },
      error: () => this.loadingScanners.set(false),
    });
  }

  retryDiagram(): void {
    if (!this.canvasXml()) return;
    this.diagramLoading.set(true);
    this.diagramError.set(null);
    this.pendingRender = true;
    this.cdr.markForCheck();
  }

  private currentDiagramKey(): string {
    if (!this.definition) return '';
    return `${this.definition.workflow_key}@${this.definition.version}`;
  }

  private async renderDiagram(xml: string): Promise<void> {
    if (!this.canvasRef?.nativeElement) return;
    this.destroyViewer();

    try {
      const BpmnViewer = (await import('bpmn-js/lib/NavigatedViewer')).default;
      const viewer = new BpmnViewer({ container: this.canvasRef.nativeElement }) as BpmnViewerLike;

      await viewer.importXML(xml);
      viewer.get('canvas').zoom('fit-viewport');

      const watermark = this.canvasRef.nativeElement.querySelector('.bjs-powered-by') as HTMLElement | null;
      if (watermark) watermark.style.display = 'none';

      this.viewer = viewer;
      this.renderedDiagramKey = this.currentDiagramKey();
      this.diagramLoading.set(false);
      this.cdr.markForCheck();
    } catch {
      this.diagramError.set('Could not display the BPMN diagram.');
      this.diagramLoading.set(false);
      this.cdr.markForCheck();
    }
  }

  private destroyViewer(): void {
    if (this.viewer) {
      try { this.viewer.destroy(); } catch { /* ignore */ }
    }
    this.viewer = null;
    this.renderedDiagramKey = '';
    this.diagramLoading.set(false);
  }

  zoomReset(): void { this.viewer?.get('canvas')?.zoom('fit-viewport'); }
  zoomIn():    void { this.viewer?.get('zoomScroll')?.zoom(1,  { x: 380, y: 160 }); }
  zoomOut():   void { this.viewer?.get('zoomScroll')?.zoom(-1, { x: 380, y: 160 }); }

  async copyXml(): Promise<void> {
    if (!this.definition?.bpmn_xml) return;
    try {
      await navigator.clipboard.writeText(this.definition.bpmn_xml);
      this.xmlCopied.set(true);
      setTimeout(() => this.xmlCopied.set(false), 2200);
    } catch { /* ignore */ }
  }

  downloadXml(): void {
    if (!this.definition?.bpmn_xml) return;
    const blob = new Blob([this.definition.bpmn_xml], { type: 'application/xml' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href     = url;
    a.download = `${this.definition.workflow_key}_v${this.definition.version}.bpmn`;
    a.click();
    URL.revokeObjectURL(url);
    this.xmlDownloaded.set(true);
    setTimeout(() => this.xmlDownloaded.set(false), 2200);
  }

  /** Toggle inline XML panel and auto-scroll into view when opening */
  toggleXmlPanel(): void {
    const opening = !this.xmlPanelOpen();
    this.xmlPanelOpen.set(opening);

    if (opening) {
      // Wait one tick for Angular to render the panel, then scroll
      setTimeout(() => {
        const section = this.xmlSectionRef?.nativeElement;
        const body    = this.bodyRef?.nativeElement;
        if (section && body) {
          const sectionTop  = section.offsetTop;
          const bodyPadding = 14; // matches padding-top of .modal-body
          body.scrollTo({ top: sectionTop - bodyPadding, behavior: 'smooth' });
        }
      }, 30);
    }
  }

  onBackdropClick(event: MouseEvent): void {
    if ((event.target as HTMLElement).classList.contains('modal-backdrop')) {
      this.close.emit();
    }
  }

  getStatusClass(status: string): string {
    return status === 'active' ? 'badge-success' : 'badge-neutral';
  }

  formatDate(date: Date): string {
    return new Intl.DateTimeFormat('en-US', {
      month: 'long', day: 'numeric', year: 'numeric',
      hour: '2-digit', minute: '2-digit',
    }).format(new Date(date));
  }

  getXmlCharCount(): number {
    return this.definition?.bpmn_xml?.length ?? 0;
  }
}