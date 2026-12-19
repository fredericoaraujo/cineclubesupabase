import { z } from 'zod';

export const createGroupSchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, 'O nome do grupo deve ter pelo menos 3 caracteres.')
    .max(80, 'O nome do grupo deve ter no máximo 80 caracteres.'),
  description: z
    .string()
    .trim()
    .max(500, 'A descrição deve ter no máximo 500 caracteres.')
    .optional()
    .nullable(),
});

export const groupPermissionsSchema = z.object({
  approve_requests: z.boolean().default(false),
  remove_members: z.boolean().default(false),
  manage_recommendations: z.boolean().default(false),
  moderate_notes: z.boolean().default(false),
});

export const updateMemberRoleSchema = z.object({
  groupId: z.string().uuid(),
  targetUserId: z.string().uuid(),
  role: z.enum(['ADMIN', 'MEMBER']),
  permissions: groupPermissionsSchema,
});

export const approveRequestSchema = z.object({
  groupId: z.string().uuid(),
  targetUserId: z.string().uuid(),
  action: z.enum(['APPROVE', 'REJECT']),
});