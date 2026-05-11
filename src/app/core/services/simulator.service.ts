import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { API_BASE } from '../api/api.config';
import { environment } from '../../../environments/environment';

export interface SimulateScanResult {
  message: string;
  instanceId: number;
}

@Injectable({ providedIn: 'root' })
export class SimulatorService {
  private http = inject(HttpClient);

  readonly isEnabled = environment.useMockData;

  triggerScan(scannerId?: string): Observable<SimulateScanResult> {
    const url  = `${API_BASE}/simulate/scan`;
    const body = scannerId ? { scanner_id: scannerId } : {};
    return this.http
      .post<{ success: boolean; data: SimulateScanResult }>(url, body)
      .pipe(map(r => r.data));
  }
}
