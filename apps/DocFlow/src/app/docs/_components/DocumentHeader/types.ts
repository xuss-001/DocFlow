import type { Editor } from '@tiptap/react';
import type * as Y from 'yjs';
import type { HocuspocusProvider } from '@hocuspocus/provider';

export interface CollaborationUser {
  id: string;
  name: string;
  color: string;
  avatar: string;
}

export type ExportAction = 'copy' | 'pdf' | 'docx' | 'blog';

export interface DocumentHeaderProps {
  provider?: HocuspocusProvider | null;
  connectedUsers?: CollaborationUser[];
  currentUser?: CollaborationUser | null;
  documentId?: string;
  documentName?: string;
  documentTitle?: string;
  doc?: Y.Doc;
}

export interface DocumentActionsProps {
  editor: Editor;
  documentId?: string;
  documentTitle: string;
  doc?: Y.Doc;
  provider?: HocuspocusProvider | null;
  connectedUsers?: CollaborationUser[];
  currentUser?: CollaborationUser | null;
}

export interface CollaborationUsersProps {
  users: CollaborationUser[];
  currentUser?: CollaborationUser | null;
}

export interface UserAvatarProps {
  user: CollaborationUser;
  currentUser?: CollaborationUser | null;
  index: number;
  total: number;
}
