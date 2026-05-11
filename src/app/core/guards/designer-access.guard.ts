import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { InstanceService } from '../services/instance.service';

/**
 * Blocks operator accounts from opening Workflow Designer routes.
 */
export const designerAccessGuard: CanActivateFn = () => {
  const instanceService = inject(InstanceService);
  const router = inject(Router);

  if (!instanceService.isOperator()) {
    return true;
  }

  return router.createUrlTree(['/definitions']);
};


