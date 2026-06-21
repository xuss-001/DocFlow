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
  refreshPermission: () => void;
}

export function useDocumentPermission(documentId: string): UseDocumentPermissionResult {
  const [permissionData, setPermissionData] = useState<DocumentPermissionData | null>(null);
  const [isLoadingPermission, setIsLoadingPermission] = useState(true);
  const [permissionError, setPermissionError] = useState<string | null>(null);
  const [isMounted, setIsMounted] = useState(false);
  const [doc, setDoc] = useState<Y.Doc | null>(null);
  const [currentUser, setCurrentUser] = useState<CollaborationUser | null>(null);
  const isFetchingRef = useRef(false);
  const docRef = useRef<Y.Doc | null>(null);
  const currentUserRef = useRef<CollaborationUser | null>(null);

  useEffect(() => {
    docRef.current = doc;
  }, [doc]);

  useEffect(() => {
    currentUserRef.current = currentUser;
  }, [currentUser]);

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

      setPermissionData((prev) => {
        const prevPermission = prev?.permission;

        if (permData.permission !== 'NONE') {
          if (!docRef.current || prevPermission === 'NONE') {
            const newDoc = new Y.Doc();
            setDoc(newDoc);
            docRef.current = newDoc;
          }

          if (
            !currentUserRef.current ||
            currentUserRef.current.id !== permData.userId.toString()
          ) {
            const newUser = {
              id: permData.userId.toString(),
              name: permData.username,
              color: getCursorColorByUserId(permData.userId.toString()),
              avatar: permData.avatar,
            };
            setCurrentUser(newUser);
            currentUserRef.current = newUser;
          }
        }

        setIsMounted(true);
        return permData;
      });

      setIsLoadingPermission(false);
    } finally {
      isFetchingRef.current = false;
    }
  }, [documentId]);

  const refreshPermission = useCallback(() => {
    fetchPermission();
  }, [fetchPermission]);

  useEffect(() => {
    fetchPermission();
  }, [fetchPermission]);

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
