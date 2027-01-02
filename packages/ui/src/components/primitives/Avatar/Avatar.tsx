import { cn } from '@lib/utils/cn';
import { cva, type VariantProps } from 'class-variance-authority';
import {
  Children,
  useEffect,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type ReactElement,
} from 'react';

const AVATAR_COLORS = [
  'oui:bg-indigo-700',
  'oui:bg-emerald-700',
  'oui:bg-amber-800',
  'oui:bg-rose-700',
  'oui:bg-sky-700',
  'oui:bg-violet-700',
  'oui:bg-teal-700',
  'oui:bg-orange-700',
];

function getColorClass(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length] ?? AVATAR_COLORS[0]!;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  // Arrays of characters: half of an emoji or a rare letter shows as "�".
  const first = Array.from(parts[0] ?? '');
  const last = Array.from(parts.at(-1) ?? '');
  if (parts.length === 1) return first.slice(0, 2).join('').toUpperCase();
  return `${first[0] ?? ''}${last[0] ?? ''}`.toUpperCase();
}

const avatarVariants = cva(
  'oui:inline-flex oui:shrink-0 oui:items-center oui:justify-center oui:overflow-hidden oui:font-semibold oui:text-white',
  {
    variants: {
      size: {
        xs: 'oui:size-5 oui:text-[0.5625rem]',
        sm: 'oui:size-7 oui:text-[0.6875rem]',
        md: 'oui:size-9 oui:text-sm',
        lg: 'oui:size-12 oui:text-base',
        xl: 'oui:size-16 oui:text-xl',
      },
      shape: {
        circle: 'oui:rounded-full',
        square: 'oui:rounded-[22%]',
      },
    },
    defaultVariants: { size: 'md', shape: 'circle' },
  },
);

export type AvatarProps = ComponentPropsWithoutRef<'span'> &
  VariantProps<typeof avatarVariants> & {
    /** Image URL. Falls back to initials when absent or it fails to load. */
    src?: string | undefined;
    /** Full name used to derive initials and the alt text. */
    name?: string | undefined;
    /** Explicit initials override (otherwise derived from `name`). */
    initials?: string | undefined;
    /** Image alt text (defaults to `name`). */
    alt?: string | undefined;
  };

export function Avatar({
  className,
  size,
  shape,
  src,
  name,
  initials,
  alt,
  ...props
}: AvatarProps) {
  const label = alt ?? name ?? initials ?? '';
  const fallback = initials ?? getInitials(name ?? label);
  const [failedSrc, setFailedSrc] = useState<string>();
  const showImage = Boolean(src) && src !== failedSrc;
  const imageRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    // A server-rendered image can fail before React listens: load it again to hear about it.
    const image = imageRef.current;
    if (image?.complete && image.naturalWidth === 0) image.src = image.getAttribute('src') ?? '';
  }, []);

  return (
    <span
      {...props}
      className={cn(avatarVariants({ size, shape }), !showImage && getColorClass(label), className)}
    >
      {showImage ? (
        <img
          ref={imageRef}
          src={src}
          onError={() => setFailedSrc(src)}
          alt={label}
          width={40}
          height={40}
          loading="lazy"
          decoding="async"
          className="oui:size-full oui:object-cover"
        />
      ) : (
        <span {...(label ? { role: 'img', 'aria-label': label } : {})}>{fallback || '?'}</span>
      )}
    </span>
  );
}

const ringSizeMap: Record<string, string> = {
  xs: 'oui:ring-[1.5px]',
  sm: 'oui:ring-2',
  md: 'oui:ring-2',
  lg: 'oui:ring-[3px]',
  xl: 'oui:ring-[3px]',
};

export type AvatarStackItem = {
  src?: string | undefined;
  name?: string | undefined;
  alt?: string | undefined;
};

export type AvatarStackProps = ComponentPropsWithoutRef<'div'> & {
  /** Avatar data to render in the stack. */
  avatars: AvatarStackItem[];
  /** Max avatars shown before collapsing the rest into a `+N` chip. Defaults to `4`. */
  max?: number;
  /** Size applied to every avatar in the stack. Defaults to `'md'`. */
  size?: AvatarProps['size'];
  /** Shape applied to every avatar in the stack. Defaults to `'circle'`. */
  shape?: AvatarProps['shape'];
};

/**
 * Overflow-aware grouped avatars driven by data instead of children.
 * Renders a `+N` chip once the count exceeds `max`.
 */
export function AvatarStack({
  avatars,
  max = 4,
  size = 'md',
  shape = 'circle',
  className,
  ...props
}: AvatarStackProps) {
  const visible = avatars.slice(0, max);
  const overflow = avatars.length - max;
  const ring = ringSizeMap[size ?? 'md'];

  return (
    <div {...props} className={cn('oui:flex oui:items-center', className)}>
      {visible.map((avatar, index) => (
        <span
          // eslint-disable-next-line react/no-array-index-key -- avatar stack order is caller-controlled and stable
          key={index}
          className={cn(
            'oui:-ms-2 oui:rounded-full oui:first:ms-0',
            ring,
            'oui:ring-[var(--color-bg-base)]',
          )}
        >
          <Avatar size={size} shape={shape} src={avatar.src} name={avatar.name} alt={avatar.alt} />
        </span>
      ))}
      {overflow > 0 && (
        <span
          className={cn(
            'oui:-ms-2 oui:inline-flex oui:shrink-0 oui:items-center oui:justify-center oui:rounded-full oui:bg-[var(--color-bg-muted)] oui:font-semibold',
            ring,
            'oui:ring-[var(--color-bg-base)]',
            avatarVariants({ size }),
            // After the variants, whose white text is for coloured initials.
            'oui:text-[var(--color-fg-muted)]',
            'oui:text-[0.625rem]',
          )}
        >
          +{overflow}
        </span>
      )}
    </div>
  );
}

export type AvatarGroupProps = ComponentPropsWithoutRef<'div'> & {
  max?: number;
  size?: AvatarProps['size'];
};

export function AvatarGroup({
  children,
  max = 4,
  size = 'md',
  className,
  ...props
}: AvatarGroupProps) {
  const childArray = Children.toArray(children);
  const visible = childArray.slice(0, max);
  const overflow = childArray.length - max;

  const ringSize: Record<string, string> = {
    xs: 'oui:ring-[1.5px]',
    sm: 'oui:ring-2',
    md: 'oui:ring-2',
    lg: 'oui:ring-[3px]',
    xl: 'oui:ring-[3px]',
  };
  const ring = ringSize[size ?? 'md'];

  return (
    <div {...props} className={cn('oui:flex oui:items-center', className)}>
      {visible.map((child) => (
        <span
          key={String((child as ReactElement).key)}
          className={cn(
            'oui:-ms-2 oui:first:ms-0',
            ring,
            'oui:rounded-full oui:ring-[var(--color-bg-base)]',
          )}
        >
          {child}
        </span>
      ))}
      {overflow > 0 && (
        <span
          className={cn(
            'oui:-ms-2 oui:inline-flex oui:shrink-0 oui:items-center oui:justify-center oui:rounded-full oui:bg-[var(--color-bg-muted)] oui:font-semibold',
            ring,
            'oui:ring-[var(--color-bg-base)]',
            avatarVariants({ size }),
            // After the variants, whose white text is for coloured initials.
            'oui:text-[var(--color-fg-muted)]',
            'oui:text-[0.625rem]',
          )}
        >
          +{overflow}
        </span>
      )}
    </div>
  );
}
