# Workflow Orchestration System — Frontend

A web-based platform for designing, deploying, and monitoring automated workflows using BPMN diagrams. Built with Angular 21.

---

## Tech Stack

| Technology | Version | Purpose |
|------------|---------|---------|
| Angular | 21.x | Core framework (Standalone APIs, Signals) |
| TypeScript | ~5.9 | Type-safe development |
| RxJS | ~7.8 | Reactive streams |
| TailwindCSS | 4.x | Utility-first styling |
| SCSS | — | Design system & theming |
| BPMN-JS | 18.x | Visual workflow diagram rendering |
| Angular CLI | 21.x | Build tooling |

Build system: `@angular/build` with Vite-based builder.

---

## What Is This?

A visual workflow builder that connects to real-world scanners and processes. Draw a workflow on screen, map it to a scanner, and the system executes and monitors it in real time — no backend code required.

### Who Is It For?

| Role | What They Can Do |
|------|-----------------|
| Supervisor | Create workflows, configure scanners, map workflows, monitor everything |
| Operator | View workflows, view scanners, monitor execution — read-only |

---

## Getting Started

### Prerequisites

- Node.js 20.x or higher
- npm 9.x or higher

### Install & Run

```bash
git clone <your-repo-url>
cd workflow-orchestration-frontend
npm install
npm start
```

Open `http://localhost:4200` in your browser.

### Build for Production

```bash
npm run build
```

### Environment Configuration

Update the API URL in both environment files before running:

```typescript
// src/environments/environment.ts
export const environment = {
  production: false,
  apiBaseUrl: 'http://localhost:8080/api',
};
```

```typescript
// src/environments/environment.prod.ts
export const environment = {
  production: true,
  apiBaseUrl: 'https://your-production-api.com/api',
};
```

---

## Project Structure

```
src/app/
  core/                 # Guards, interceptors, shared services
  features/
    select-instance/    # Login & warehouse selection
    dashboard/          # Home screen
    workflow-designer/  # BPMN canvas editor
    workflow-definitions/ # Workflow version browser
    scanner-config/     # Scanner setup & workflow mapping
    monitoring/         # Real-time execution monitoring
  shared/               # Reusable components, directives, pipes
```

---

## Routing

| Route | Page | Access |
|-------|------|--------|
| `/select-instance` | Login & instance selection | All users |
| `/dashboard` | Home screen | All users |
| `/designer` | BPMN workflow editor | Supervisor only |
| `/definitions` | Browse workflow versions | All users |
| `/scanner-config` | Scanner setup & mapping | Supervisor only |
| `/monitoring` | Live execution view | All users |

Route guards redirect Operators away from Supervisor-only pages. An unsaved-changes guard on `/designer` prompts before navigating away.

---

## Key Features

**Workflow Designer** — drag-and-drop BPMN canvas with a floating properties panel. The panel slides over the canvas without resizing it. "Build & Connect" auto-creates target elements and draws arrows from a single panel action.

**Workflow Definitions** — every save creates a new version. Multiple versions of the same workflow can be active simultaneously, each mapped to a different scanner independently.

**Scanner Configuration** — scanners accept flexible ID formats (`SC-1`, `Scanner-1`, `SC_2`). Duplicate scanner numbers are blocked. Only active workflow versions appear in the mapping drawer.

**Monitoring Dashboard** — real-time execution view. Hover any step circle for instant status and failure details. Full light/dark mode via CSS custom property tokens.

**Role-Based Access** — Supervisors have full read/write access. Operators can view and monitor only. The raw variables JSON panel in Monitoring is hidden for Operators.

**Multi-Warehouse** — instance selection at login scopes all data to the chosen instance. The `tenantInterceptor` injects the instance code into every API request automatically.

---

## HTTP Interceptors

Three interceptors run on every API request automatically:

- **apiInterceptor** — attaches the auth token
- **tenantInterceptor** — injects the selected instance code as a header
- **errorInterceptor** — converts HTTP errors to human-readable toast notifications (400, 401, 403, 404, 500)

---

## Workflow Rules

- Exactly one Starting Point per workflow
- Every Check Step must have a validation type assigned
- Every Check Step must have exactly two outgoing arrows — one Success, one Failure
- Each validation type can only be used once per workflow
- End Points must have unique lane names
- A workflow version mapped to a scanner cannot be deactivated until unmapped

---

## Testing

```bash
npm test
```

Uses Vitest — a fast, Vite-native alternative to Karma/Jasmine.


