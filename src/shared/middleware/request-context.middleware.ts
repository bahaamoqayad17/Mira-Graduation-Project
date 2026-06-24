import { Injectable, NestMiddleware } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { NextFunction, Request, Response } from 'express';
import { RequestContextService } from '../context/request-context.service';

@Injectable()
export class RequestContextMiddleware implements NestMiddleware {
  constructor(private readonly requestContextService: RequestContextService) {}

  use(req: Request, res: Response, next: NextFunction): void {
    const headerRequestId = req.header('x-request-id')?.trim();
    const requestId = headerRequestId || randomUUID();
    res.setHeader('x-request-id', requestId);

    this.requestContextService.run(
      {
        requestId,
        ipAddress: req.ip,
        userAgent: req.header('user-agent') || undefined,
        method: req.method,
        path: req.originalUrl || req.url,
      },
      () => next(),
    );
  }
}
