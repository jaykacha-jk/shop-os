import { Injectable } from '@nestjs/common';
import type { HealthResponse } from '@shop-os/shared-types';

@Injectable()
export class AppService {
  getHealth(): HealthResponse {
    return {
      status: 'ok',
      service: 'shop-os-api',
      timestamp: new Date().toISOString(),
    };
  }
}
