import { Injectable, Logger } from '@nestjs/common';

@Injectable()
export class MiraTraceService {
  private readonly logger = new Logger(MiraTraceService.name);

  logRunStart(payload: Record<string, unknown>): void {
    this.logger.log(
      `[RunStart] ${JSON.stringify(this.withTraceTimestamp(payload))}`,
    );
  }

  logManagerStep(payload: Record<string, unknown>): void {
    this.logger.log(
      `[ManagerStep] ${JSON.stringify(this.withTraceTimestamp(payload))}`,
    );
  }

  logManagerResponse(payload: Record<string, unknown>): void {
    this.logger.log(
      `[ManagerResponse] ${JSON.stringify(this.withTraceTimestamp(payload))}`,
    );
  }

  logToolExecution(payload: Record<string, unknown>): void {
    this.logger.log(
      `[ToolExecution] ${JSON.stringify(this.withTraceTimestamp(payload))}`,
    );
  }

  logVoiceRewrite(payload: Record<string, unknown>): void {
    this.logger.log(
      `[VoiceRewrite] ${JSON.stringify(this.withTraceTimestamp(payload))}`,
    );
  }

  logVoiceResponse(payload: Record<string, unknown>): void {
    this.logger.log(
      `[VoiceResponse] ${JSON.stringify(this.withTraceTimestamp(payload))}`,
    );
  }

  logRunEnd(payload: Record<string, unknown>): void {
    this.logger.log(
      `[RunEnd] ${JSON.stringify(this.withTraceTimestamp(payload))}`,
    );
  }

  private withTraceTimestamp(payload: Record<string, unknown>) {
    return {
      traceAt: new Date().toISOString(),
      ...payload,
    };
  }
}
