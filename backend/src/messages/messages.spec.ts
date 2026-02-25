import { Test, TestingModule } from '@nestjs/testing';
import { MessagesService } from './messages.service';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { BadRequestException, NotFoundException } from '@nestjs/common';

const mockPrisma = {
  message: {
    create: jest.fn(),
    findMany: jest.fn(),
    findUnique: jest.fn(),
    update: jest.fn(),
    count: jest.fn(),
  },
  messageVersion: {
    create: jest.fn(),
    findUnique: jest.fn(),
  },
  approvalRequest: {
    findFirst: jest.fn(),
  },
};

const mockAuditService = {
  log: jest.fn(),
};

describe('MessagesService', () => {
  let service: MessagesService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MessagesService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: AuditService, useValue: mockAuditService },
      ],
    }).compile();

    service = module.get<MessagesService>(MessagesService);
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should create a message with version snapshot', async () => {
      const mockMsg = { id: 'msg1', title: 'Test', status: 'DRAFT', version: 1 };
      mockPrisma.message.create.mockResolvedValue(mockMsg);
      mockPrisma.messageVersion.create.mockResolvedValue({});

      const result = await service.create(
        { title: 'Test', type: 'BROADCAST', content: 'Hello', priority: 0 } as any,
        { email: 'user@test.com', username: 'user' },
        '127.0.0.1',
      );

      expect(result).toEqual(mockMsg);
      expect(mockPrisma.message.create).toHaveBeenCalledTimes(1);
      expect(mockPrisma.messageVersion.create).toHaveBeenCalledTimes(1);
      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({ action: 'CREATE', entityType: 'Message' }),
      );
    });
  });

  describe('promote', () => {
    it('should allow DRAFT -> TEST transition', async () => {
      const mockMsg = { id: 'msg1', status: 'DRAFT', version: 1, versions: [], approvals: [] };
      mockPrisma.message.findUnique.mockResolvedValue(mockMsg);
      mockPrisma.message.update.mockResolvedValue({ ...mockMsg, status: 'TEST', version: 2 });
      mockPrisma.messageVersion.create.mockResolvedValue({});

      const result = await service.promote('msg1', 'TEST' as any, 'Test note', { email: 'u@test.com', roles: ['ivr-editor'] });
      expect(result.status).toBe('TEST');
    });

    it('should reject invalid transition DRAFT -> PROD', async () => {
      const mockMsg = { id: 'msg1', status: 'DRAFT', version: 1, versions: [], approvals: [] };
      mockPrisma.message.findUnique.mockResolvedValue(mockMsg);

      await expect(
        service.promote('msg1', 'PROD' as any, '', { email: 'u@test.com', roles: ['ivr-admin'] }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('findAll', () => {
    it('should paginate results', async () => {
      mockPrisma.message.findMany.mockResolvedValue([{ id: '1', title: 'Test' }]);
      mockPrisma.message.count.mockResolvedValue(1);

      const result = await service.findAll({ page: 1, limit: 10 });
      expect(result.data).toHaveLength(1);
      expect(result.meta.total).toBe(1);
    });
  });
});
