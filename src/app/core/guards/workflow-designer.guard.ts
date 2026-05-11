import { inject } from '@angular/core';
import { CanDeactivateFn } from '@angular/router';
import { WorkflowDesignerComponent } from '../../features/workflow-designer/workflow-designer';

export const workflowDesignerGuard: CanDeactivateFn<WorkflowDesignerComponent> = (component) => {
  // If no unsaved changes, allow navigation freely
  if (!component.hasUnsavedChanges() || component.deployedSuccessfully) {
    return true;
  }

  // Show the existing leave-confirm modal and wait for user decision
  return component.requestLeaveConfirmation();
};

