'use client';

import { LuLoaderCircle } from 'react-icons/lu';
import styles from './Button.module.css';

const VARIANT_CLASS = {
  primary: styles.primary,
  secondary: styles.secondary,
  'secondary-accent': styles.secondaryAccent,
  'secondary-danger': styles.secondaryDanger,
  outline: styles.outline,
  tinted: styles.tinted,
  'warning-outline': styles.warningOutline,
  danger: styles.danger,
  'danger-outline': styles.dangerOutline,
};

// `loading`: acción en curso (p. ej. esperando al servidor). Deshabilita el botón, cambia el
// ícono por un spinner y marca `aria-busy`; el texto lo decide quien lo usa ("Guardando…").
export default function Button({
  variant = 'primary',
  size = 'base',
  type = 'button',
  icon: Icon,
  disabled = false,
  loading = false,
  className = '',
  children,
  ...rest
}) {
  const classes = [
    styles.btn,
    VARIANT_CLASS[variant],
    size === 'sm' ? styles.sm : '',
    loading ? styles.loading : '',
    className,
  ].filter(Boolean).join(' ');

  return (
    <button type={type} className={classes} disabled={disabled || loading} aria-busy={loading || undefined} {...rest}>
      {loading
        ? <LuLoaderCircle className={`${styles.icon} ${styles.spin}`} aria-hidden="true" />
        : Icon && <Icon className={styles.icon} aria-hidden="true" />}
      {children}
    </button>
  );
}
