import React from 'react';
import { STRINGS } from '../strings';

interface BrandTitleProps {
  className?: string;
  trackerClassName?: string;
}

export function BrandTitle({
  className = '',
  trackerClassName = '',
}: BrandTitleProps) {
  return (
    <span className={`whitespace-nowrap ${className}`.trim()}>
      <span className="font-semibold">{STRINGS.home.brandFirst}</span>{' '}
      <span className={`font-normal ${trackerClassName}`.trim()}>
        {STRINGS.home.brandSecond}
      </span>
    </span>
  );
}
