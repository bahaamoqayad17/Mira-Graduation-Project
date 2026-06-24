const absoluteUrlPattern = /^(https?:)?\/\//i;

const normalizeBaseUrl = (baseUrl?: string) =>
  (baseUrl || "").replace(/\/+$/, "");

export const resolveBackendAssetUrl = (
  value?: string,
  imageBaseUrl?: string,
) => {
  if (!value) return undefined;
  if (absoluteUrlPattern.test(value) || value.startsWith("data:")) {
    return value;
  }

  const baseUrl = normalizeBaseUrl(imageBaseUrl);
  if (!baseUrl) return value;

  const path = value.startsWith("/") ? value : `/${value}`;
  return `${baseUrl}${path}`;
};

export const getAttachmentName = (
  attachment: Record<string, unknown>,
  index: number,
) => {
  const name =
    (typeof attachment.fileName === "string" && attachment.fileName) ||
    (typeof attachment.originalName === "string" && attachment.originalName) ||
    (typeof attachment.filename === "string" && attachment.filename);

  return name || `Attachment ${index + 1}`;
};

export const getAttachmentHref = (
  attachment: Record<string, unknown>,
  imageBaseUrl?: string,
) => {
  const rawUrl =
    (typeof attachment.url === "string" && attachment.url) ||
    (typeof attachment.path === "string" && attachment.path) ||
    (typeof attachment.storageKey === "string" && attachment.storageKey) ||
    undefined;

  return resolveBackendAssetUrl(rawUrl, imageBaseUrl);
};
