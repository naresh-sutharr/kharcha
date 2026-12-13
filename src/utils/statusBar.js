import { useEffect } from 'react';

/*
 * Phone status bar (clock / battery area) = the exact colour at the top of the screen,
 * so there is never a separate strip or haze above the content.
 * Colours were measured from the rendered screens. When the page scrolls past its header
 * (photo / dark header / warm band), the bar follows the page background instead.
 */
const C = {
  loginPhoto: '#d2bba7',   // top of the family photo on the login screen (phones)
  loginDesk: '#06222e',
  lock: '#041b25',
  papaPhoto: '#d8c0ab',    // top of the photo on Papa's dashboard
  papaBand: '#f8e4c3',     // warm header band on Papa's other screens
  papaPage: '#f7f1e6',
  adminHead: '#1f383f',    // dark admin dashboard header
  adminPage: '#e9e6dc',
};

function paint(color) {
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute('content', color));
  document.documentElement.style.backgroundColor = color;   // also what shows when pulling past the top
  document.body.style.backgroundColor = color;
}

export function useStatusBarColor({ role, pendingRole, activeTab }) {
  useEffect(() => {
    const pick = (scrolled) => {
      if (!role) {
        if (pendingRole) return C.lock;
        return window.innerWidth < 1024 ? C.loginPhoto : C.loginDesk;
      }
      if (role === 'viewer') {
        if (activeTab === 'dashboard') return scrolled ? C.papaPage : C.papaPhoto;
        return scrolled ? C.papaPage : C.papaBand;
      }
      if (activeTab === 'dashboard') return scrolled ? C.adminPage : C.adminHead;
      return C.adminPage;
    };

    let last = '';
    const update = () => {
      const page = document.querySelector('.app-main .page') || document.querySelector('.page');
      const head = page?.firstElementChild?.classList.contains('bg-orbs') ? page.children[1] : page?.firstElementChild;
      const limit = Math.max(40, (head?.offsetHeight || 0) - 24);
      const top = page ? page.scrollTop : window.scrollY;
      const color = pick(top > limit);
      if (color !== last) { last = color; paint(color); }
    };
    update();
    const t = setTimeout(update, 400);            // after the screen has rendered
    document.addEventListener('scroll', update, { capture: true, passive: true });
    window.addEventListener('resize', update);
    return () => {
      clearTimeout(t);
      document.removeEventListener('scroll', update, { capture: true });
      window.removeEventListener('resize', update);
    };
  }, [role, pendingRole, activeTab]);
}
