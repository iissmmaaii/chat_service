import { getNodeAutoInstrumentations } from '@opentelemetry/auto-instrumentations-node';
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-http';
import { NodeSDK } from '@opentelemetry/sdk-node';

function tracesEndpoint(): string {
  const explicit = process.env.OTEL_EXPORTER_OTLP_TRACES_ENDPOINT?.trim();
  if (explicit) return explicit;

  const base =
    process.env.OTEL_EXPORTER_OTLP_ENDPOINT?.trim() ??
    'http://localhost:4318';

  return `${base.replace(/\/$/, '')}/v1/traces`;
}

const sdk = new NodeSDK({
  traceExporter: new OTLPTraceExporter({ url: tracesEndpoint() }),
  instrumentations: [
    getNodeAutoInstrumentations({
      '@opentelemetry/instrumentation-fs': { enabled: false },
    }),
  ],
});

sdk.start();

async function shutdownTelemetry(): Promise<void> {
  try {
    await sdk.shutdown();
  } catch (error) {
    process.stderr.write(
      `${JSON.stringify({
        '@timestamp': new Date().toISOString(),
        level: 'ERROR',
        service: { name: process.env.OTEL_SERVICE_NAME ?? 'chat-service' },
        message: 'OpenTelemetry shutdown failed',
        error: error instanceof Error ? error.message : String(error),
      })}\n`,
    );
  }
}

process.once('SIGTERM', () => void shutdownTelemetry());
process.once('SIGINT', () => void shutdownTelemetry());
