import Link from 'next/link';
import './ModuleCard.css';
import Badge from '@/Components/Badge/Badge';
import Tooltip from '@/Components/Tooltip/Tooltip';
import { LuArrowRight, LuLock } from 'react-icons/lu';

// La descripción vive en un tooltip (hover/foco) sobre toda la card: la card
// muestra solo el título de la página.
export default function ModuleCard({
  icon: Icon, title, badge, description, href, enabled = true, tone = 'blue',
}) {
  const inner = (
    <>
      <div className={`module-card-icon${tone !== 'blue' ? ` tone-${tone}` : ''}`}><Icon className="icon" /></div>
      <div className="module-card-body">
        <div className="module-card-title-row">
          <span className="module-card-title">{title}</span>
          {badge && <Badge tone="info">{badge}</Badge>}
          {!enabled && (
            <span className="module-card-badge"><LuLock className="icon" />Próximamente</span>
          )}
        </div>
      </div>
      {enabled && <LuArrowRight className="icon module-card-cta" aria-hidden="true" />}
    </>
  );

  const card = enabled ? (
    <Link href={href} className="module-card">
      {inner}
    </Link>
  ) : (
    <div className="module-card disabled" aria-disabled="true">
      {inner}
    </div>
  );

  if (!description) return card;
  return (
    <Tooltip content={description} className="module-card-tt" focusable={!enabled}>
      {card}
    </Tooltip>
  );
}
