import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import * as request from 'supertest';
import { DEV_OTP, SEED_IDS, SEED_PHONES } from '../prisma/seed-ids';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

describe('Tenant isolation (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let dbAvailable = false;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, transform: true }),
    );
    await app.init();

    prisma = app.get(PrismaService);

    try {
      await prisma.$queryRaw`SELECT 1`;
      const tenant = await prisma.tenant.findUnique({
        where: { id: SEED_IDS.tenantA },
      });
      dbAvailable = tenant != null;
    } catch {
      dbAvailable = false;
    }
  }, 30000);

  afterAll(async () => {
    await app.close();
  });

  async function login(phone: string): Promise<string> {
    await request(app.getHttpServer())
      .post('/auth/otp')
      .send({ phone })
      .expect(200);

    const res = await request(app.getHttpServer())
      .post('/auth/verify')
      .send({ phone, otp: DEV_OTP })
      .expect(200);

    return res.body.accessToken;
  }

  const maybe = dbAvailable ? it : it.skip;

  maybe('tenant B cannot read tenant A shop by ID', async () => {
    const tokenB = await login(SEED_PHONES.ownerB);

    await request(app.getHttpServer())
      .get(`/shops/${SEED_IDS.shopA}`)
      .set('Authorization', `Bearer ${tokenB}`)
      .expect(404);
  });

  maybe('tenant A can read own shop', async () => {
    const tokenA = await login(SEED_PHONES.ownerA);

    const res = await request(app.getHttpServer())
      .get(`/shops/${SEED_IDS.shopA}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(200);

    expect(res.body.id).toBe(SEED_IDS.shopA);
    expect(res.body.tenantId).toBe(SEED_IDS.tenantA);
  });

  maybe('GET /auth/me returns tenantId and role', async () => {
    const token = await login(SEED_PHONES.ownerA);

    const res = await request(app.getHttpServer())
      .get('/auth/me')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(res.body.tenantId).toBe(SEED_IDS.tenantA);
    expect(res.body.role).toBe('OWNER');
    expect(res.body.message).toContain(SEED_IDS.tenantA);
  });

  maybe('staff receives 403 on owner-only route', async () => {
    const token = await login(SEED_PHONES.staffA);

    await request(app.getHttpServer())
      .get('/auth/owner-only')
      .set('Authorization', `Bearer ${token}`)
      .expect(403);
  });
});
