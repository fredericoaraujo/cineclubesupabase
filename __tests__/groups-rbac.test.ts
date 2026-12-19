import { describe, it, expect } from 'vitest';
import { createGroupSchema, groupPermissionsSchema, updateMemberRoleSchema } from '@/lib/validation/groups';

describe('Validação de Grupos e RBAC', () => {
  it('rejeita nomes de grupo muito curtos ou acima de 80 caracteres', () => {
    expect(createGroupSchema.safeParse({ name: 'ab' }).success).toBe(false);
    expect(createGroupSchema.safeParse({ name: 'a'.repeat(81) }).success).toBe(false);
    expect(createGroupSchema.safeParse({ name: 'Cine Club SP' }).success).toBe(true);
  });

  it('impede promoção direta para OWNER via schema de atualização de papel', () => {
    const res = updateMemberRoleSchema.safeParse({
      groupId: '11111111-1111-4111-8111-111111111111',
      targetUserId: '22222222-2222-4222-8222-222222222222',
      role: 'OWNER',
      permissions: { approve_requests: true },
    });
    expect(res.success).toBe(false);
  });

  it('define permissões granulares falsas por padrão', () => {
    expect(groupPermissionsSchema.parse({})).toEqual({
      approve_requests: false,
      remove_members: false,
      manage_recommendations: false,
      moderate_notes: false,
    });
  });
});