import React from 'react';
import type {AccentColor, SceneVisual} from '../../schema/episode';
import {BigStat} from './BigStat';
import {HeadlineCard} from './HeadlineCard';
import {KineticHook} from './KineticHook';
import {MediaCut} from './MediaCut';
import {MetricChart} from './MetricChart';
import {QuoteCard} from './QuoteCard';
import {TerminalCard} from './TerminalCard';
import {TimelineSteps} from './TimelineSteps';
import {VersusSplit} from './VersusSplit';

export const SceneRenderer: React.FC<{
  visual: SceneVisual;
  accent?: AccentColor;
}> = ({visual, accent}) => {
  switch (visual.type) {
    case 'kinetic_hook':
      return <KineticHook visual={visual} fallbackAccent={accent} />;
    case 'headline_card':
      return <HeadlineCard visual={visual} fallbackAccent={accent} />;
    case 'big_stat':
      return <BigStat visual={visual} fallbackAccent={accent} />;
    case 'metric_chart':
      return <MetricChart visual={visual} fallbackAccent={accent} />;
    case 'versus_split':
      return <VersusSplit visual={visual} />;
    case 'timeline_steps':
      return <TimelineSteps visual={visual} fallbackAccent={accent} />;
    case 'quote_card':
      return <QuoteCard visual={visual} fallbackAccent={accent} />;
    case 'terminal_card':
      return <TerminalCard visual={visual} fallbackAccent={accent} />;
    case 'media_cut':
      return <MediaCut visual={visual} fallbackAccent={accent} />;
  }
};
