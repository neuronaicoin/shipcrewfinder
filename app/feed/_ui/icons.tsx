import type { ReactElement } from "react";

const P = (d: ReactElement, size = 24, sw = 2) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {d}
  </svg>
);

export const Ico = {
  image: P(<><rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="8.5" cy="9.5" r="1.8" /><path d="m21 16-5.5-5.5L5 20" /></>, 20),
  edit: P(<path d="M4 20h4L19 9l-4-4L4 16zM14 6l4 4" />, 18),
  home: P(<path d="M3 10.5 12 3l9 7.5V21h-6v-6H9v6H3z" />),
  jobs: P(<><rect x="3" y="7" width="18" height="13" rx="2" /><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18" /></>),
  crew: P(<><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5" /><circle cx="17" cy="9" r="2.5" /><path d="M17 14.5c2.3 0 4 1.5 4.5 4" /></>),
  msg: P(<path d="M4 5h16v11H9l-5 4z" />),
  explore: P(<><circle cx="12" cy="12" r="9" /><path d="m15.5 8.5-2 5-5 2 2-5z" /></>),
  bell: P(<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4" />),
  user: P(<><circle cx="12" cy="8" r="4" /><path d="M4 21c1-4 4-6 8-6s7 2 8 6" /></>),
  ship: P(<path d="M3 15l2 5h14l2-5zM6 15V9h12v6M12 4v5" />),
  plus: P(<path d="M12 5v14M5 12h14" />, 26, 2.5),
  back: P(<path d="M19 12H5M11 6l-6 6 6 6" />, 22),
  heart: P(<path d="M12 20s-7-4.4-9-9a4.8 4.8 0 0 1 9-3 4.8 4.8 0 0 1 9 3c-2 4.6-9 9-9 9z" />, 19),
  heartF: (
    <svg viewBox="0 0 24 24" width={19} height={19} fill="currentColor" aria-hidden="true">
      <path d="M12 20s-7-4.4-9-9a4.8 4.8 0 0 1 9-3 4.8 4.8 0 0 1 9 3c-2 4.6-9 9-9 9z" />
    </svg>
  ),
  cmt: P(<path d="M4 5h16v11H9l-5 4z" />, 19),
  repost: P(<path d="M17 2l4 4-4 4M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4M21 13v2a3 3 0 0 1-3 3H3" />, 19),
  share: P(<path d="M12 3v13M7 8l5-5 5 5M5 14v6h14v-6" />, 19),
  save: P(<path d="M6 3h12v18l-6-4-6 4z" />, 19),
  saveF: (
    <svg viewBox="0 0 24 24" width={19} height={19} fill="currentColor" aria-hidden="true">
      <path d="M6 3h12v18l-6-4-6 4z" />
    </svg>
  ),
  lock: P(<><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></>, 16),
  doc: P(<><path d="M6 3h8l4 4v14H6z" /><path d="M14 3v4h4M9 12h6M9 16h6" /></>, 22),
  moon: P(<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" />),
  sun: P(<><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>),
  search2: P(<><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></>),
  trash: P(<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />, 18),
  anchor: (
    <svg viewBox="0 0 24 24" width={22} height={22} fill="none" stroke="#0d1030" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="5" r="2" />
      <path d="M12 7v14M8 11h8M4 14a8 8 0 0 0 16 0" />
    </svg>
  ),
  tick: (
    <svg className="x-tick" viewBox="0 0 24 24" role="img" aria-label="Verified">
      <path fill="#f2b52a" d="M12 1.5l2.6 1.9 3.2-.1 1 3.1 2.6 1.9-1 3.1 1 3.1-2.6 1.9-1 3.1-3.2-.1L12 22.5l-2.6-1.9-3.2.1-1-3.1-2.6-1.9 1-3.1-1-3.1 2.6-1.9 1-3.1 3.2.1z" />
      <path d="M8 12.2l2.7 2.7L16.2 9.4" fill="none" stroke="#0d1030" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
};
