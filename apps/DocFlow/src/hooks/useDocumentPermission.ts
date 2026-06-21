import { useState, useEffect, useCallback, useRef } from 'react';
import * as Y from 'yjs';

import DocumentApi from '@/services/document';
import { DocumentPermissionData } from '@/services/document/type';
import { getCursorColorByUserId } from '@/utils';

export interface CollaborationUser {
  id: string;
  name: string;
  color: string;
  avatar: string;
}

export interface UseDocumentPermissionResult {
  permissionData: DocumentPermissionData | null;
  isLoadingPermission: boolean;
  permissionError: string | null;
  isMounted: boolean;
  doc: Y.Doc | null;
  currentUser: CollaborationUser | null;
  refreshPermission: () => Promise<void>;
}

export function useDocumentPermission(documentId: string): UseDocumentPermissionResult {
  const [permissionData, setPermissionData] = useState<DocumentPermissionData | null>(null);
  const [isLoadingPermission, setIsLoadingPermission] = useState(true);
  const [permissionError, setPermissionError] = useState<string | null>(null);
  const [isMounted, setIsMounted] = useState(false);
  const [doc, setDoc] = useState<Y.Doc | null>(null);
  const [currentUser, setCurrentUser] = useState<CollaborationUser | null>(null);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const isFetchingRef = useRef(false);

  const fetchPermission = useCallback(async () => {
    if (!documentId || typeof window === 'undefined' || isFetchingRef.current) return;

    isFetchingRef.current = true;
    setIsLoadingPermission(true);
    setPermissionError(null);

    try {
      const { data, error } = await DocumentApi.GetDocumentPermissions(Number(documentId));

      if (error) {
        setPermissionError(error);
        setIsLoadingPermission(false);

        return;
      }

      if (!data?.data) {
        setPermissionError('无法获取文档权限信息');
        setIsLoadingPermission(false);

        return;
      }

      const permData = data.data;
      const prevPermission = permissionData?.permission;
      setPermissionData(permData);
      setIsLoadingPermission(false);

      if (permData.permission === 'NONE') {
        setIsMounted(true);

        return;
      }

      if (!doc || prevPermission === 'NONE') {
        setDoc(new Y.Doc());
      }

      if (!currentUser || currentUser.id !== permData.userId.toString()) {
        setCurrentUser({
          id: permData.userId.toString(),
          name: permData.username,
          color: getCursorColorByUserId(permData.userId.toString()),
          avatar: permData.avatar,
        });
      }

      setIsMounted(true);
    } finally {
      isFetchingRef.current = false;
    }
  }, [documentId, permissionData?.permission, doc, currentUser]);

  const refreshPermission = useCallback(async () => {
    setRefreshTrigger((prev) => prev + 1);
  }, []);

  useEffect(() => {
    fetchPermission();
  }, [fetchPermission, refreshTrigger]);

  return {
    permissionData,
    isLoadingPermission,
    permissionError,
    isMounted,
    doc,
    currentUser,
    refreshPermission,
  };
}
