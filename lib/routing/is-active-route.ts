export const isActiveRoute = (
  pathname: string,
  href: string,
  exactOnlyRoutes: Iterable<string> = [],
) => {
  const exactRoutes = new Set(exactOnlyRoutes);

  if (exactRoutes.has(href)) {
    return pathname === href;
  }

  return pathname === href || pathname.startsWith(`${href}/`);
};
