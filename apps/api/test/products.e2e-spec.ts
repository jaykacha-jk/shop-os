import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import * as request from 'supertest';
import { DEV_OTP, SEED_IDS, SEED_PHONES } from '../prisma/seed-ids';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

describe('Products (e2e)', () => {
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
    const res = await request(app.getHttpServer())
      .post('/auth/verify')
      .send({ phone, otp: DEV_OTP })
      .expect(200);
    return res.body.accessToken;
  }

  const maybe = dbAvailable ? it : it.skip;

  maybe('owner can create and list products', async () => {
    const token = await login(SEED_PHONES.ownerA);

    const created = await request(app.getHttpServer())
      .post('/products')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'E2E Test Product',
        costPriceInPaise: 1000,
        sellingPriceInPaise: 1500,
        gstSlabId: SEED_IDS.gstSlab0,
        stockQty: 5,
      })
      .expect(201);

    expect(created.body.tenantId).toBe(SEED_IDS.tenantA);
    expect(created.body.shopId).toBe(SEED_IDS.shopA);

    const list = await request(app.getHttpServer())
      .get('/products')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(list.body.items.some((p: { name: string }) => p.name === 'E2E Test Product')).toBe(true);

    await prisma.product.deleteMany({ where: { name: 'E2E Test Product' } });
  });

  maybe('tenant B cannot PATCH tenant A product', async () => {
    const product = await prisma.product.create({
      data: {
        tenantId: SEED_IDS.tenantA,
        shopId: SEED_IDS.shopA,
        name: 'Isolation Test Product',
        costPriceInPaise: 100,
        sellingPriceInPaise: 200,
        gstSlabId: SEED_IDS.gstSlab0,
        stockQty: 1,
      },
    });

    const tokenB = await login(SEED_PHONES.ownerB);

    await request(app.getHttpServer())
      .patch(`/products/${product.id}`)
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ name: 'Hacked' })
      .expect(404);

    await prisma.product.delete({ where: { id: product.id } });
  });
});
