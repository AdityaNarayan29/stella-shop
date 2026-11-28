export type TextDirection = 'ltr' | 'rtl';
export type DrawerSide = 'right' | 'left';

/** Side a HireStella Drawer opens from: the inline end of the page for the given text direction. */
export function drawerSide(dir: TextDirection): DrawerSide {
  return dir === 'rtl' ? 'left' : 'right';
}
