import dotenv from 'dotenv';
import http, { IncomingMessage, ServerResponse } from 'http';
import https, { RequestOptions } from 'https';
import { randomUUID } from 'crypto';

dotenv.config();

type LogLevel = 'debug' | 'info' | 'warn' | 'error';

const rawLogLevel = (process.env.LOG_LEVEL || 'info').toLowerCase();
const LOG_LEVELS: LogLevel[] = ['debug', 'info', 'warn', 'error'];
const logLevel: LogLevel = LOG_LEVELS.includes(rawLogLevel as LogLevel)
  ? (rawLogLevel as LogLevel)
  : 'info';

const log = {
  debug: (...args: unknown[]) => {
    if (logLevel === 'debug' || logLevel === 'info') {
      console.log('🐛 DEBUG:', ...args);
    }
  },
  info: (...args: unknown[]) => {
    if (logLevel === 'debug' || logLevel === 'info') {
      console.log('ℹ️ INFO:', ...args);
    }
  },
  warn: (...args: unknown[]) => {
    if (logLevel !== 'error') {
      console.warn('⚠️ WARN:', ...args);
    }
  },
  error: (...args: unknown[]) => {
    console.error('❌ ERROR:', ...args);
  }
};

const katApiKey = process.env.KAT_API_KEY?.trim();

if (!katApiKey) {
  log.error('FATAL: KAT_API_KEY environment variable is required');
  log.error('Create a .env file with: KAT_API_KEY=your-api-key');
  process.exit(1);
}

if (katApiKey.length < 10) {
  log.error('FATAL: KAT_API_KEY appears to be invalid (too short)');
  process.exit(1);
}

const config = {
  port: Number.parseInt(process.env.PORT || '3530', 10),
  katApiUrl:
    process.env.KAT_API_URL?.trim() ||
    'https://vanchin.streamlake.ai/api/gateway/v1/endpoints/chat/completions',
  katApiKey,
  logLevel
};

const corsHeaders: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS, GET',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, Accept',
  'Access-Control-Max-Age': '86400'
};

type ChatCompletionMessage = {
  role: string;
  content: string;
  name?: string;
};

type ChatCompletionRequest = {
  model: string;
  messages: ChatCompletionMessage[];
  stream?: boolean;
  [key: string]: unknown;
};

type ErrorResponse = {
  error: boolean;
  message: string;
  status: number;
  timestamp: string;
  details?: unknown;
};

const stats = {
  requests: 0,
  errors: 0,
  startTime: Date.now(),
  totalTokens: 0
};

const healthCheck = {
  status: 'ok',
  uptime: 0,
  version: '1.1.0',
  timestamp: new Date().toISOString(),
  config: {
    port: config.port,
    katApiUrl: config.katApiUrl.replace(/\/\/[^@]+@/, '//***@***'),
    logLevel: config.logLevel,
    apiKeyConfigured: true
  }
};

function maskKey(key: string): string {
  if (key.length <= 12) {
    return `${key.slice(0, 3)}***${key.slice(-3)}`;
  }
  return `${key.slice(0, 6)}...${key.slice(-4)}`;
}

function createRequestId(): string {
  try {
    return randomUUID().slice(0, 8);
  } catch (error) {
    log.warn('Falling back to random request id generator:', error);
    return Math.random().toString(36).slice(2, 10);
  }
}

function updateStats(tokens = 0): void {
  stats.requests += 1;
  stats.totalTokens += tokens;
  healthCheck.uptime = Math.floor((Date.now() - stats.startTime) / 1000);
  healthCheck.timestamp = new Date().toISOString();
}

function createErrorResponse(
  res: ServerResponse,
  statusCode: number,
  message: string,
  details?: unknown
): void {
  const errorPayload: ErrorResponse = {
    error: true,
    message,
    status: statusCode,
    timestamp: new Date().toISOString(),
    ...(details !== undefined ? { details } : {})
  };

  if (!res.headersSent) {
    res.writeHead(statusCode, {
      ...corsHeaders,
      'Content-Type': 'application/json'
    });
  }

  if (!res.writableEnded) {
    res.end(JSON.stringify(errorPayload));
  }

  stats.errors += 1;
}

function validateRequestBody(body: Partial<ChatCompletionRequest>): asserts body is ChatCompletionRequest {
  if (!body.model || typeof body.model !== 'string') {
    throw new Error('Missing required field: model');
  }

  if (!/^[a-zA-Z0-9_-]+$/.test(body.model)) {
    throw new Error('Invalid model name format');
  }

  if (!Array.isArray(body.messages)) {
    throw new Error('Missing or invalid field: messages');
  }

  if (body.messages.length === 0) {
    throw new Error('Messages array cannot be empty');
  }
}

function readRequestBody(req: IncomingMessage, requestId: string): Promise<string> {
  return new Promise((resolve, reject) => {
    let rawBody = '';
    let size = 0;

    req.on('data', (chunk: Buffer) => {
      rawBody += chunk.toString();
      size += chunk.length;

      if (size > 10 * 1024 * 1024) {
        req.destroy();
        reject(new Error('Request Too Large'));
      }
    });

    req.once('end', () => {
      log.info(`[${requestId}] Received request: ${size} bytes`);
      resolve(rawBody);
    });

    req.once('error', (err: Error) => {
      reject(err);
    });
  });
}

function forwardToKat(
  requestId: string,
  payload: ChatCompletionRequest,
  res: ServerResponse
): void {
  const upstreamRequest = https.request(
    config.katApiUrl,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${config.katApiKey}`,
        'Content-Type': 'application/json',
        Accept: payload.stream ? 'text/event-stream' : 'application/json',
        'User-Agent': 'KAT-Coder-Proxy/1.1.0'
      },
      timeout: 60_000
    } as RequestOptions,
    (upstreamResponse: IncomingMessage) => {
      log.debug(`[${requestId}] KAT API response status: ${upstreamResponse.statusCode}`);
      log.debug(`[${requestId}] KAT API headers:`, upstreamResponse.headers);

      if ((upstreamResponse.statusCode || 500) >= 400) {
        let errorData = '';
        upstreamResponse.on('data', (chunk: Buffer) => {
          errorData += chunk.toString();
        });
        upstreamResponse.on('end', () => {
          log.error(`[${requestId}] Upstream API error ${upstreamResponse.statusCode}:`, errorData);
          createErrorResponse(
            res,
            upstreamResponse.statusCode || 502,
            'Upstream API Error',
            errorData
          );
        });
        return;
      }

      const contentType = upstreamResponse.headers['content-type'] ?? '';
      const isStreaming = contentType.includes('text/event-stream') || payload.stream === true;

      if (isStreaming) {
        log.info(`[${requestId}] Streaming response enabled`);
        res.writeHead(200, {
          ...corsHeaders,
          'Content-Type': 'text/event-stream',
          'Cache-Control': 'no-cache',
          Connection: 'keep-alive'
        });

        upstreamResponse.on('data', (chunk: Buffer) => {
          res.write(chunk);
        });

        upstreamResponse.on('end', () => {
          if (!res.writableEnded) {
            res.end();
          }
          log.info(`[${requestId}] Streaming completed`);
          updateStats();
        });

        upstreamResponse.on('error', (error: Error) => {
          log.error(`[${requestId}] Stream error:`, error);
          if (!res.writableEnded) {
            res.end();
          }
        });

        return;
      }

      let responseData = '';

      upstreamResponse.on('data', (chunk: Buffer) => {
        responseData += chunk.toString();
      });

      upstreamResponse.on('end', () => {
        try {
          const parsed = JSON.parse(responseData) as { usage?: { total_tokens?: number } };
          const tokens = parsed.usage?.total_tokens ?? 0;

          log.info(`[${requestId}] Request completed. Tokens used: ${tokens}`);
          updateStats(tokens);

          res.writeHead(200, {
            ...corsHeaders,
            'Content-Type': 'application/json'
          });

          res.end(responseData);
        } catch (err) {
          const message = err instanceof Error ? err.message : 'Unknown error';
          log.error(`[${requestId}] Failed to parse KAT response: ${message}`);
          log.debug(`[${requestId}] Response preview:`, responseData.slice(0, 500));
          createErrorResponse(res, 502, 'Invalid Upstream Response', 'Failed to parse API response');
        }
      });
    }
  );

  upstreamRequest.on('error', (error: Error) => {
    log.error(`[${requestId}] KAT API request failed:`, error);
    createErrorResponse(
      res,
      502,
      'Bad Gateway',
      `Failed to connect to KAT API: ${error.message}`
    );
  });

  upstreamRequest.on('timeout', () => {
    log.error(`[${requestId}] KAT API request timeout`);
    upstreamRequest.destroy();
    createErrorResponse(res, 504, 'Gateway Timeout', 'Request to KAT API timed out');
  });

  upstreamRequest.write(JSON.stringify({
    ...payload,
    Action: 'ChatCompletion',
    stream: payload.stream ?? false
  }));
  upstreamRequest.end();
}

const server = http.createServer(async (req: IncomingMessage, res: ServerResponse) => {
  const requestId = createRequestId();
  const url = req.url || '/';
  const method = req.method || 'GET';

  log.debug(`[${requestId}] ${method} ${url}`);

  if (method === 'OPTIONS') {
    res.writeHead(200, corsHeaders);
    res.end();
    return;
  }

  if (url === '/health' || url === '/status') {
    res.writeHead(200, { ...corsHeaders, 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ...healthCheck, stats }));
    return;
  }

  if (method !== 'POST' || !url.includes('/chat/completions')) {
    createErrorResponse(res, 404, 'Not Found', 'Only POST requests to /v1/chat/completions are supported');
    return;
  }

  try {
    const rawBody = await readRequestBody(req, requestId);

    if (!rawBody.trim()) {
      createErrorResponse(res, 400, 'Bad Request', 'Empty request body');
      return;
    }

    let parsedBody: ChatCompletionRequest;
    try {
      const body = JSON.parse(rawBody) as Partial<ChatCompletionRequest>;
      validateRequestBody(body);
      parsedBody = body;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Invalid JSON payload';
      log.error(`[${requestId}] JSON Parse Error: ${message}`);
      createErrorResponse(res, 400, 'Invalid JSON', message);
      return;
    }

    log.info(
      `[${requestId}] Processing request for model: ${parsedBody.model}, messages: ${parsedBody.messages.length}`
    );

    forwardToKat(requestId, parsedBody, res);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown request error';
    if (message === 'Request Too Large') {
      createErrorResponse(res, 413, 'Request Too Large', 'Maximum request size is 10MB');
      return;
    }
    log.error(`[${requestId}] Client request error:`, error);
    createErrorResponse(res, 500, 'Internal Server Error', 'Client request failed');
  }
});

function shutdown(signal: string): void {
  log.info(`Received ${signal}, shutting down gracefully...`);
  server.close((err?: Error) => {
    if (err) {
      log.error('Error during shutdown:', err);
      process.exit(1);
    }
    log.info('Server closed successfully');
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

process.on('uncaughtException', (error: Error) => {
  log.error('Uncaught Exception:', error);
  shutdown('uncaughtException');
});

process.on('unhandledRejection', (reason: unknown, promise: Promise<unknown>) => {
  log.error('Unhandled Rejection at:', promise, 'reason:', reason);
});

server.listen(config.port, () => {
  log.info('🚀 KAT-Coder Proxy Server started successfully');
  log.info(`📡 Listening on port: ${config.port}`);
  log.info(`🔗 Endpoint: http://localhost:${config.port}/v1/chat/completions`);
  log.info(`💚 Health check: http://localhost:${config.port}/health`);
  log.info(`📊 Log level: ${config.logLevel}`);
  log.info(`🔑 API Key: ${maskKey(config.katApiKey)}`);
});
