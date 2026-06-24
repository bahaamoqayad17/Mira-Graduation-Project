export type FeedbackUploadedByType =
  | 'customer'
  | 'barber'
  | 'provider'
  | 'internal'
  | 'unknown';

export type FeedbackAttachment = {
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  url: string;
  storageKey: string;
  uploadedByType: FeedbackUploadedByType;
  uploadedAt: Date;
};

export const FeedbackAttachmentSchemaDefinition = {
  fileName: { type: String, required: true },
  mimeType: { type: String, required: true },
  sizeBytes: { type: Number, required: true },
  url: { type: String, required: true },
  storageKey: { type: String, required: true },
  uploadedByType: {
    type: String,
    enum: ['customer', 'barber', 'provider', 'internal', 'unknown'],
    default: 'unknown',
  },
  uploadedAt: { type: Date, default: Date.now },
};
