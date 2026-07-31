import { AsyncLocalStorage } from 'node:async_hooks';

export type CorrelationStore = {
  correlationId: string;
};

export const correlationContext = new AsyncLocalStorage<CorrelationStore>();
