export interface Component {
  id: string;
  type: 'text' | 'image' | 'rect' | 'line' | 'barcode' | 'qrcode' | 'table' | 'group';
  x: number;
  y: number;
  width?: number;
  height?: number;
  rotation?: number;
  content?: any;
  children?: Component[];
  componentIds?: string[];
}

export interface EditorState {
  templateId: string | null;
  templateName: string;
  canvasWidth: number;
  canvasHeight: number;
  components: Component[];
  selectedIds: string[];
  scale: number;
}

export interface User {
  id: string;
  username: string;
  email: string;
}
