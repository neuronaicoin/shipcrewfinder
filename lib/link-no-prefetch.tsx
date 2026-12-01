"use client";
// Site-wide replacement for next/link (wired in next.config.js).
// Next.js normally renders every link on screen in advance; with ~150 links on some pages that floods
// the server and the database and makes the whole site slow. Here a page is loaded only when the user
// starts to tap it (touchstart / hover gives it a head start), never just because it is visible.
import NextLink from "next/dist/client/app-dir/link";
import { useRouter } from "next/navigation";
import { forwardRef } from "react";
import type { ComponentProps } from "react";

type Props = ComponentProps<typeof NextLink>;

const Link = forwardRef<HTMLAnchorElement, Props>(function Link({ prefetch, onTouchStart, onMouseEnter, href, ...rest }, ref) {
  const router = useRouter();
  const warm = () => {
    try {
      const h = typeof href === "string" ? href : href && typeof href === "object" && "pathname" in href ? String(href.pathname || "") : "";
      if (h && h.startsWith("/")) router.prefetch(h);
    } catch {
      /* ignore */
    }
  };
  return (
    <NextLink
      ref={ref}
      href={href}
      prefetch={prefetch === true ? true : false}
      onTouchStart={(e) => {
        onTouchStart?.(e);
        warm();
      }}
      onMouseEnter={(e) => {
        onMouseEnter?.(e);
        warm();
      }}
      {...rest}
    />
  );
});

export default Link;
