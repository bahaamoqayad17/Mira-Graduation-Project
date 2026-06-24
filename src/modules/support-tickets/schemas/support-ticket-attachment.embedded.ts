export type SupportTicketUploadedByType =
  | 'customer'
  | 'provider'
  | 'internal'
  | 'unknown';

export type SupportTicketAttachment = {
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  url: string;
  storageKey: string;
  uploadedByType: SupportTicketUploadedByType;
  uploadedAt: Date;
};

export const SupportTicketAttachmentSchemaDefinition = {
  fileName: { type: String, required: true },
  mimeType: { type: String, required: true },
  sizeBytes: { type: Number, required: true },
  url: { type: String, required: true },
  storageKey: { type: String, required: true },
  uploadedByType: {
    type: String,
    enum: ['customer', 'provider', 'internal', 'unknown'],
    default: 'unknown',
  },
  uploadedAt: { type: Date, default: Date.now },
};
