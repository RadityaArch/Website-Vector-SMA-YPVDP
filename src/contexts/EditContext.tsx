import { createContext, useContext } from 'react';
import type { PageKey, SiteContent, StudioConfig } from '../types.ts';

export type EditorTab =
  | 'all-texts'
  | 'canvas'
  | 'landing'
  | 'projects'
  | 'documentation'
  | 'about';

export type EditableLandingField =
  | 'heroKicker'
  | 'heroHeadline'
  | 'heroSubheadline'
  | 'introSectionTitle'
  | 'introSectionBody'
  | 'featuredProjectsTitle'
  | 'featuredProjectsSubtitle'
  | 'featuredDocsTitle'
  | 'featuredDocsSubtitle'
  | 'ctaKicker'
  | 'ctaTitle'
  | 'ctaBody';

export type EditableAboutField =
  | 'introTitle'
  | 'introParagraph1'
  | 'introParagraph2'
  | 'charterPeriodLabel'
  | 'organizationName'
  | 'chairpersonName'
  | 'coreFocus'
  | 'primaryPlatform'
  | 'footerDescription'
  | 'keychainTitle'
  | 'keychainDescription';

export type EditableTarget =
  | {
      kind: 'pageText';
      key: string;
      label: string;
      multiline?: boolean;
      fallback?: string;
    }
  | {
      kind: 'landing';
      field: EditableLandingField;
      label: string;
      multiline?: boolean;
    }
  | {
      kind: 'landingDiscipline';
      index: number;
      field: 'index' | 'title' | 'description';
      label: string;
      multiline?: boolean;
    }
  | {
      kind: 'landingPhoto';
      id: string;
      field: 'caption' | 'categoryLabel';
      label: string;
    }
  | {
      kind: 'about';
      field: EditableAboutField;
      label: string;
      multiline?: boolean;
    };

export interface EditContextValue {
  isEditor: boolean;
  inlineEditMode: boolean;
  setInlineEditMode: (next: boolean) => void;
  canvasEditPage: PageKey | null;
  setCanvasEditPage: (page: PageKey | null) => void;
  activePage: PageKey | null;
  content: SiteContent;
  isGoogleAdmin: boolean;
  readOnlyStorage: boolean;
  canUploadDirectly: boolean;
  activeInlineTarget: EditableTarget | null;
  getText: (key: string, overrideFallback?: string) => string;
  resolveTargetValue: (target: EditableTarget) => string;
  resolveTargetDefaultValue: (target: EditableTarget) => string;
  beginInlineEdit: (target: EditableTarget) => void;
  closeInlineEdit: () => void;
  saveInlineTarget: (target: EditableTarget, nextValue: string) => Promise<void>;
  persistStudioConfig: (nextStudio: StudioConfig) => Promise<void>;
  updateStudioConfig: (patch: Partial<StudioConfig>) => Promise<void>;
  navigate: (targetPath: string) => void;
  openStudioTab: (tab: EditorTab) => void;
  openPinModal: () => void;
  logoutEditor: () => Promise<void>;
  connectGoogleAdmin: () => Promise<void>;
  uploadMediaFile: (file: File) => Promise<string>;
}

export const EditContext = createContext<EditContextValue | null>(null);

export function useEdit(): EditContextValue | null {
  return useContext(EditContext);
}
