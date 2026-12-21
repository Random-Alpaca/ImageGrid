import type { ExifInfo } from "../types";

/** The table of camera details beside an open photo. */
export function ExifDetails({ exif }: { exif: ExifInfo }) {
  if (!exif.camera && !exif.exposure && !exif.date && !exif.location) return null;

  const rows = [
    ["Camera", exif.camera],
    ["Lens", exif.lens],
    ["Exposure Details", exif.exposure],
    ["Date", exif.date],
    ["Location", exif.location],
  ].filter(([, value]) => value);

  return (
    <dl className="mt-7 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 border-t border-foreground/10 pt-6 text-xs">
      {rows.map(([label, value]) => (
        // `contents` lets each pair sit directly in the grid.
        <div key={label} className="contents">
          <dt className="pt-px text-foreground/40">{label}</dt>
          <dd className="text-foreground/70">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
