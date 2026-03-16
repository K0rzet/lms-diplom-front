import { HTMLAttributes, forwardRef } from 'react';
import { clsx } from 'clsx';
import * as RadixAvatar from '@radix-ui/react-avatar';
import styles from './Avatar.module.css';

interface AvatarProps extends HTMLAttributes<HTMLSpanElement> {
  src?: string;
  alt?: string;
  fallback: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

export const Avatar = forwardRef<HTMLSpanElement, AvatarProps>(
  ({ src, alt, fallback, size = 'md', className, ...props }, ref) => {
    return (
      <RadixAvatar.Root
        ref={ref}
        className={clsx(styles.avatar, styles[size], className)}
        {...props}
      >
        <RadixAvatar.Image className={styles.image} src={src} alt={alt} />
        <RadixAvatar.Fallback className={styles.fallback} delayMs={600}>
          {fallback}
        </RadixAvatar.Fallback>
      </RadixAvatar.Root>
    );
  }
);

Avatar.displayName = 'Avatar';






