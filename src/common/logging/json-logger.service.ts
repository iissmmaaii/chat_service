import { Injectable, LoggerService } from '@nestjs/common';
import { trace } from '@opentelemetry/api';

import { correlationContext } from './correlation-context';

const SENSITIVE_KEY =
  /password|passwd|secret|token|authorization|cookie|private.?key|national.?id|cvv|pin/i;

function sanitize(value: unknown, depth = 0, seen = new WeakSet<object>()): unknown {
  if (value === null || value === undefined) return value;
  if (depth > 5) return '[MAX_DEPTH]';
  if (typeof value === 'bigint') return value.toString();
  if (typeof value !== 'object') return value;
  if (seen.has(value as object)) return '[CIRCULAR]';

  seen.add(value as object);

  if (Array.isArray(value)) {
    return value.slice(0, 100).map((item) => sanitize(item, depth + 1, seen));
  }

  const output: Record<string, unknown> = {};
  for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
    output[key] = SENSITIVE_KEY.test(key)
      ? '[REDACTED]'
      : sanitize(item, depth + 1, seen);
  }
  return output;
}

@Injectable()
export class JsonLoggerService implements LoggerService {
  constructor(private readonly defaultContext = 'Application') {}

  log(message: unknown, ...optionalParams: unknown[]): void {
    this.write('INFO', message, optionalParams);
  }

  error(message: unknown, ...optionalParams: unknown[]): void {
    this.write('ERROR', message, optionalParams, true);
  }

  warn(message: unknown, ...optionalParams: unknown[]): void {
    this.write('WARN', message, optionalParams);
  }

  debug(message: unknown, ...optionalParams: unknown[]): void {
    this.write('DEBUG', message, optionalParams);
  }

  verbose(message: unknown, ...optionalParams: unknown[]): void {
    this.write('TRACE', message, optionalParams);
  }

  fatal(message: unknown, ...optionalParams: unknown[]): void {
    this.write('FATAL', message, optionalParams, true);
  }

  private write(
    level: string,
    message: unknown,
    optionalParams: unknown[],
    stderr = false,
  ): void {
    const spanContext = trace.getActiveSpan()?.spanContext();
    const correlationId = correlationContext.getStore()?.correlationId;
    const context =
      [...optionalParams].reverse().find((item) => typeof item === 'string') ??
      this.defaultContext;

    const event: Record<string, unknown> = {
      '@timestamp': new Date().toISOString(),
      level,
      service: {
        name: process.env.OTEL_SERVICE_NAME ?? 'chat-service',
      },
      deployment: {
        environment: process.env.DEPLOYMENT_ENVIRONMENT ?? 'local',
      },
      logger: { name: context },
    };

    if (spanContext?.traceId) event.trace = { id: spanContext.traceId };
    if (spanContext?.spanId) event.span = { id: spanContext.spanId };
    if (correlationId) event.correlation_id = correlationId;

    if (typeof message === 'object' && message !== null) {
      Object.assign(event, sanitize(message));
      if (!('message' in event)) event.message = 'Structured application event';
    } else {
      event.message = String(message);
    }

    const nonContextParams = optionalParams.filter(
      (item) => item !== context && item !== undefined,
    );
    if (nonContextParams.length > 0) {
      event.details = sanitize(nonContextParams);
    }

    const line = `${JSON.stringify(event)}\n`;
    if (stderr) process.stderr.write(line);
    else process.stdout.write(line);
  }
}
