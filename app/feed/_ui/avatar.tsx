import { initials } from "@/lib/feed/constants";

// Round picture, or initials when there is no picture.
export default function Av({ name, src, cls = "" }: { name: string; src?: string | null; cls?: string }) {
  return (
    <div className={"x-av " + cls}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" loading="lazy" decoding="async" />
      ) : (
        initials(name)
      )}
    </div>
  );
}
