'use client';

import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';

import type { DocumentPermissionData } from '@/services/document/type';

export interface UseReadOnlyStateOptions {
  forceReadOnly: boolean;
  permissionData: DocumentPermissionData | null;
  serverReadOnly: boolean | null;
  serverPermission: string | null;
}

export interface UseReadOnlyStateResult {
  isReadOnly: boolean;
  effectivePermission: string | null;
}

function canEdit(permission: string | null | undefined): boolean {
  if (!permission) return false;
  return permission !== 'VIEW' && permission !== 'COMMENT' && permission !== 'NONE';
}

function getPermissionLabel(permission: string | null | undefined): string {
  switch (permission) {
    case 'VIEW':
      return '查看';
    case 'COMMENT':
      return '评论';
    case 'EDIT':
      return '编辑';
    case 'MANAGE':
      return '管理';
    case 'FULL':
      return '完全控制';
    case 'NONE':
      return '无权限';
    default:
      return '未知';
  }
}

export function useReadOnlyState(options: UseReadOnlyStateOptions): UseReadOnlyStateResult {
  const { forceReadOnly, permissionData, serverReadOnly, serverPermission } = options;

  const effectivePermission = serverPermission ?? permissionData?.permission ?? null;

  const isReadOnly =
    forceReadOnly ||
    !permissionData ||
    (serverReadOnly !== null
      ? serverReadOnly
      : effectivePermission === 'VIEW' ||
        effectivePermission === 'COMMENT' ||
        effectivePermission === 'NONE');

  const prevPermissionRef = useRef<string | null>(null);
  const prevIsReadOnlyRef = useRef<boolean | null>(null);
  const hasSyncedHttpRef = useRef(false);
  const hasSyncedServerRef = useRef(false);

  useEffect(() => {
    if (!permissionData?.permission) return;
    if (hasSyncedHttpRef.current) return;

    hasSyncedHttpRef.current = true;
    prevPermissionRef.current = permissionData.permission;
    prevIsReadOnlyRef.current = !canEdit(permissionData.permission);
  }, [permissionData?.permission]);

  useEffect(() => {
    if (serverPermission === null && serverReadOnly === null) return;
    if (!hasSyncedHttpRef.current) return;

    const prevPerm = prevPermissionRef.current;
    const prevReadOnly = prevIsReadOnlyRef.current;

    const nextPerm = serverPermission ?? prevPerm;
    const nextReadOnly =
      serverReadOnly !== null ? serverReadOnly : !canEdit(nextPerm);

    const isFirstServerSync = !hasSyncedServerRef.current;
    hasSyncedServerRef.current = true;

    if (isFirstServerSync) {
      prevPermissionRef.current = nextPerm;
      prevIsReadOnlyRef.current = nextReadOnly;
      return;
    }

    const permissionChanged = nextPerm !== prevPerm;
    const readOnlyChanged = nextReadOnly !== prevReadOnly;

    if (!permissionChanged && !readOnlyChanged) {
      return;
    }

    const wasEditable = canEdit(prevPerm) && !prevReadOnly;
    const nowEditable = canEdit(nextPerm) && !nextReadOnly;

    if (wasEditable && !nowEditable) {
      if (nextPerm === 'NONE') {
        toast.error('您已失去此文档的访问权限', {
          description: '文档所有者已撤销您的访问权限',
        });
      } else {
        const nextLabel = getPermissionLabel(nextPerm);
        toast.warning('文档权限已变更', {
          description: `您的权限已变更为「${nextLabel}」，无法继续编辑`,
        });
      }
    } else if (!wasEditable && nowEditable) {
      const nextLabel = getPermissionLabel(nextPerm);
      toast.success('文档权限已变更', {
        description: `您的权限已变更为「${nextLabel}」，现在可以编辑了`,
      });
    }

    prevPermissionRef.current = nextPerm;
    prevIsReadOnlyRef.current = nextReadOnly;
  }, [serverPermission, serverReadOnly]);

  return {
    isReadOnly,
    effectivePermission,
  };
}
