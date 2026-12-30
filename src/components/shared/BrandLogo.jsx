import Image from 'next/image';
import Link from 'next/link';
import { cn } from '@/lib/utils';

export function BrandLogo({
  href = '/',
  className = '',
  imgClassName = 'h-11 w-auto sm:h-12',
  pill = false,
  priority = false,
}) {
  const image = (
    <Image
      src="/logo.png"
      alt="Humaiddan Stores. It's All About Quality, Affordability."
      width={755}
      height={353}
      priority={priority}
      loading={priority ? undefined : 'eager'}
      className={cn('block object-contain', imgClassName)}
    />
  );

  const wrapper = pill ? (
    <span
      className={cn(
        'isolate inline-flex items-center rounded-full bg-white px-6 py-3.5 shadow-xl shadow-primary-950/30',
        className,
      )}
    >
      {image}
    </span>
  ) : (
    <span className={cn('isolate inline-flex items-center', className)}>
      {image}
    </span>
  );

  if (!href) return wrapper;
  return (
    <Link
      href={href}
      aria-label="Humaiddan Stores home"
      className="inline-flex"
    >
      {wrapper}
      <span className="sr-only">Humaiddan Stores home</span>
    </Link>
  );
}
