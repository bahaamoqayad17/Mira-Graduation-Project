export const PUBLIC_ROUTES = {
  home: "/",
  exploreMira: "/explore-mira",
  pricing: "/pricing",
  faq: "/faq",
  contact: "/contact",
  login: "/login",
  setupMira: "/setup-mira",
  register: "/register",
} as const;

export const APP_ROUTES = {
  admin: "/admin",
  dashboard: "/dashboard",
  provider: "/provider",
  demoBusiness: "/demo/business",
  demoProvider: "/demo/provider",
} as const;

export const ADMIN_EXACT_ROUTES = [APP_ROUTES.admin] as const;
export const DASHBOARD_EXACT_ROUTES = [
  APP_ROUTES.dashboard,
  APP_ROUTES.demoBusiness,
] as const;
export const PROVIDER_EXACT_ROUTES = [
  APP_ROUTES.provider,
  APP_ROUTES.demoProvider,
] as const;
