type Props = { href: string; label: string };

// Square "key" with a drawn arrow plus the destination name; the whole thing is one link.
export default function BackLink({ href, label }: Props) {
  return (
    <a className="back-link" href={href} aria-label={`Back to ${label.toLowerCase()}`}>
      <span className="back-key" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="22" height="22">
          <path d="M20 12H5M11 5l-7 7 7 7" />
        </svg>
      </span>
      <span className="back-label">{label}</span>
    </a>
  );
}
