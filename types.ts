
export interface ImageState {
  base64: string;
  mimeType: string;
}

export interface TextOverlay {
  id: number;
  text: string;
  color: string;
  size: number;
  y: number; // Position from top in percentage
}
