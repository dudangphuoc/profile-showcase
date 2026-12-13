export interface LeaderAnchorData {
  id: string;
  code: string;
  label: string;
  detail: string;
  side: 'left' | 'right';
  screenX: number;
  screenY: number;
  visible: boolean;
  active: boolean;
}
