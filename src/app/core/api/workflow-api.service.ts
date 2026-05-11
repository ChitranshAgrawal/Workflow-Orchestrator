import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { API_ENDPOINTS } from './api.config';

/* ── Request DTOs ── */
export interface DeployWorkflowRequest {
  workflow_key: string;
  bpmn_xml: string;
  description: string;
}

export interface SetActiveRequest {
  is_active: boolean;
}

/* ── Response DTOs ── */
export interface WorkflowDefinitionDto {
  workflow_key: string;
  version: number;
  is_active: boolean;
  description?: string;
  bpmn_xml?: string;
  created_at: string;
  updated_at?: string;
}

export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

/* ── Handler DTOs ── */
export interface HandlerDto {
  key: string;          // e.g. "containervalidationhandler"
  displayName: string;  // e.g. "Container Validation"
}

export interface HandlersResponse {
  data: HandlerDto[];
  timestamp: string;
}

@Injectable({ providedIn: 'root' })
export class WorkflowApiService {
  private http = inject(HttpClient);

  /** POST /api/v1/workflows */
  deploy(payload: DeployWorkflowRequest): Observable<ApiResponse<WorkflowDefinitionDto>> {
    return this.http.post<ApiResponse<WorkflowDefinitionDto>>(
      API_ENDPOINTS.workflow.deploy,
      payload,
    );
  }

  listVersionsByKey(workflowKey: string): Observable<WorkflowDefinitionDto[]> {
    return this.http
      .get<ApiResponse<WorkflowDefinitionDto[]>>(API_ENDPOINTS.workflow.listByKey(workflowKey))
      .pipe(map(r => r.data));
  }

  listAll(): Observable<WorkflowDefinitionDto[]> {
    return this.http
      .get<ApiResponse<WorkflowDefinitionDto[]>>(API_ENDPOINTS.workflow.listAll)
      .pipe(map(r => r.data));
  }

  getByKeyAndVersion(key: string, version: number): Observable<WorkflowDefinitionDto> {
    return this.http
      .get<ApiResponse<WorkflowDefinitionDto>>(API_ENDPOINTS.workflow.getByKeyVersion(key, version))
      .pipe(map(r => r.data));
  }

  setActive(key: string, version: number, isActive: boolean): Observable<WorkflowDefinitionDto> {
    return this.http
      .patch<ApiResponse<WorkflowDefinitionDto>>(
        API_ENDPOINTS.workflow.setActive(key, version),
        { is_active: isActive } satisfies SetActiveRequest,
      )
      .pipe(map(r => r.data));
  }

  delete(key: string, version: number): Observable<void> {
    return this.http
      .delete<ApiResponse<void>>(API_ENDPOINTS.workflow.delete(key, version))
      .pipe(map(() => undefined));
  }

  /** GET /api/v1/handlers — returns available validation handler options */
  listHandlers(): Observable<HandlerDto[]> {
    return this.http
      .get<HandlersResponse>(API_ENDPOINTS.workflow.handlers)
      .pipe(map(r => r.data));
  }
}


