import type { ServiceContext } from './context.ts';

export function auditMeta(context: ServiceContext) {
  return {
    actorId: context.actor.id,
    actorEmail: context.actor.email,
    ip: context.ip,
    userAgent: context.userAgent,
    requestId: context.requestId,
  };
}

export function toNumber(value: { toString(): string } | null | undefined): number | null {
  if (value === null || value === undefined) return null;
  return Number(value.toString());
}

export function toNumberOrZero(value: { toString(): string } | null | undefined): number {
  return toNumber(value) ?? 0;
}
