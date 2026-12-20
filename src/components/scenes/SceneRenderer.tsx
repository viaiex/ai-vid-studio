import React from 'react';
import type {AccentColor, SceneVisual} from '../../schema/episode';
import {AnnotatedChart} from './AnnotatedChart';
import {BigStat} from './BigStat';
import {CrtComposite} from './CrtComposite';
import {FlowDiagram} from './FlowDiagram';
import {FullBleed} from './FullBleed';
import {HeadlineCard} from './HeadlineCard';
import {KineticHook} from './KineticHook';
import {KineticSlam} from './KineticSlam';
import {MediaCut} from './MediaCut';
import {MetricChart} from './MetricChart';
import {PunchTitle} from './PunchTitle';
import {QuoteCard} from './QuoteCard';
import {RawVersus} from './RawVersus';
import {RealXPost} from './RealXPost';
import {TerminalCard} from './TerminalCard';
import {TimelineSteps} from './TimelineSteps';
import {VersusSplit} from './VersusSplit';
import {WebEvidence} from './WebEvidence';

export const SceneRenderer: React.FC<{
  visual: SceneVisual;
  accent?: AccentColor;
}> = ({visual, accent}) => {
  switch (visual.type) {
    // Fireship v2 & v4 raw/explainer primitives
    case 'full_bleed':
      return <FullBleed visual={visual} />;
    case 'raw_versus':
      return <RawVersus visual={visual} />;
    case 'annotated_chart':
      return <AnnotatedChart visual={visual} />;
    case 'real_x_post':
      return <RealXPost visual={visual} />;
    case 'crt_composite':
      return <CrtComposite visual={visual} />;
    case 'punch_title':
      return <PunchTitle visual={visual} />;
    case 'web_evidence':
      return <WebEvidence visual={visual} />;
    case 'flow_diagram':
      return <FlowDiagram visual={visual} />;
    case 'kinetic_slam':
      return <KineticSlam visual={visual} />;
    // Legacy v1 cards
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
