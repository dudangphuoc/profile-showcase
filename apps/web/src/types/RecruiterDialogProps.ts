import type { DialogTabId } from './DialogTabId';

export interface RecruiterDialogProps {
  open: boolean;
  activeTab: DialogTabId;
  onOpenChange: (open: boolean) => void;
  onTabChange: (tab: DialogTabId) => void;
}
