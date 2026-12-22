import { setupWorker } from 'msw/browser';
import { withMockFallback } from './fallback';
import { handlers } from './handlers';

export const worker = setupWorker(...handlers);

window.fetch = withMockFallback(window.fetch.bind(window));
