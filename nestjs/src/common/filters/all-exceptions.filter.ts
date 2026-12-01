import {
    ArgumentsHost,
    Catch,
    ExceptionFilter,
    HttpException,
    HttpStatus,
    Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';

export interface ErrorResponseBody {
    success: false;
    statusCode: number;
    error: string;
    message: string | string[];
    path: string;
    timestamp: string;
}

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
    private readonly logger = new Logger(AllExceptionsFilter.name);

    catch(exception: unknown, host: ArgumentsHost): void {
        const context = host.switchToHttp();
        const response = context.getResponse<Response>();
        const request = context.getRequest<Request>();

        const isHttpException = exception instanceof HttpException;

        const status = isHttpException
            ? exception.getStatus()
            : HttpStatus.INTERNAL_SERVER_ERROR;

        let error = 'Internal Server Error';
        let message: string | string[] = 'Error interno del servidor';

        if (isHttpException) {
            const payload = exception.getResponse();
            if (typeof payload === 'string') {
                error = exception.name;
                message = payload;
            } else if (payload && typeof payload === 'object') {
                const body = payload as { message?: string | string[]; error?: string };
                error = body.error ?? exception.name;
                message = body.message ?? exception.message;
            }
        } else {
            // Los errores no controlados se registran con su stack completo para no ocultarlos.
            const stack = exception instanceof Error ? exception.stack : String(exception);
            this.logger.error(`Excepción no controlada en ${request.method} ${request.url}`, stack);
        }

        const body: ErrorResponseBody = {
            success: false,
            statusCode: status,
            error,
            message,
            path: request.url,
            timestamp: new Date().toISOString(),
        };

        response.status(status).json(body);
    }
}
