import { CircleDashed, Construction, Droplets, Lightbulb, Trash2, Zap } from 'lucide-react';

interface IssueImageProps {
  src?: string | null;
  type?: string;
  alt?: string;
  className?: string;
}

function iconFor(type = '') {
  const value = type.toLowerCase();
  if (/garbage|dump|waste|sanitation/.test(value)) return Trash2;
  if (/water|leak|drain|sewage/.test(value)) return Droplets;
  if (/light/.test(value)) return Lightbulb;
  if (/wire|electric/.test(value)) return Zap;
  if (/pothole|road/.test(value)) return Construction;
  return CircleDashed;
}

/** Shows the citizen's photo, or an issue-type symbol when none was attached. */
export default function IssueImage({ src, type, alt, className = '' }: IssueImageProps) {
  if (src) {
    return <img src={src} alt={alt || type || 'Issue'} className={`object-cover ${className}`} referrerPolicy="no-referrer" />;
  }
  const Icon = iconFor(type);
  return (
    <div role="img" aria-label={alt || type || 'Issue'} className={`flex items-center justify-center bg-blue-50 text-blue-600 dark:bg-slate-800 dark:text-blue-300 ${className}`}>
      <Icon size={30} strokeWidth={1.75} />
    </div>
  );
}
