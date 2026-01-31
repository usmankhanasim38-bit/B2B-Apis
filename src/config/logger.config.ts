import { IncomingMessage, ServerResponse } from 'http';
import { Params } from 'nestjs-pino';

interface SerializedRequest {
  method: string | undefined;
  url: string | undefined;
  query: Record<string, unknown>;
  params: Record<string, unknown>;
}

interface SerializedResponse {
  statusCode: number;
}

export const getLoggerConfig = (
  environment: string,
  logLevel?: string,
): Params => {
  const isDevelopment = environment === 'development';
  const isTest = environment === 'test';

  const level = logLevel || getDefaultLogLevel(environment);

  return {
    pinoHttp: {
      level,
      transport: isDevelopment
        ? {
            target: 'pino-pretty',
            options: {
              colorize: true,
              singleLine: false,
              levelFirst: true,
              translateTime: 'SYS:standard',
              ignore: 'pid,hostname',
              messageFormat: '{msg}',
            },
          }
        : undefined,
      autoLogging: !isTest,
      quietReqLogger: isTest,
      serializers: {
        req: (req: IncomingMessage): SerializedRequest => ({
          method: req.method,
          url: req.url,
          query:
            (req as IncomingMessage & { query?: Record<string, unknown> })
              .query ?? {},
          params:
            (req as IncomingMessage & { params?: Record<string, unknown> })
              .params ?? {},
        }),
        res: (res: ServerResponse): SerializedResponse => ({
          statusCode: res.statusCode,
        }),
      },
      customProps: () => ({
        context: 'HTTP',
      }),
      customLogLevel: (
        _req: IncomingMessage,
        res: ServerResponse,
        err: Error | undefined,
      ) => {
        if (res.statusCode >= 500 || err) return 'error';
        if (res.statusCode >= 400) return 'warn';
        return 'info';
      },
      customSuccessMessage: (req: IncomingMessage, res: ServerResponse) => {
        return `${req.method} ${req.url} ${res.statusCode}`;
      },
      customErrorMessage: (req: IncomingMessage, res: ServerResponse) => {
        return `${req.method} ${req.url} ${res.statusCode}`;
      },
    },
  };
};

const getDefaultLogLevel = (environment: string): string => {
  switch (environment) {
    case 'production':
      return 'info';
    case 'staging':
      return 'debug';
    case 'test':
      return 'silent';
    case 'development':
    default:
      return 'trace';
  }
};
