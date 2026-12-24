import React from 'react';
import type {AccentColor, SceneVisual} from '../../schema/episode';
import {AnnotatedChart} from './AnnotatedChart';
import {BigStat} from './BigStat';
import {Collage} from './Collage';
import {CrtComposite} from './CrtComposite';
import {FlowDiagram} from './FlowDiagram';
import {FullBleed} from './FullBleed';
import {HeadlineCard} from './HeadlineCard';
import {HeadlineStack} from './HeadlineStack';
import {KineticHook} from './KineticHook';
import {KineticSlam} from './KineticSlam';
import {LogoSlam} from './LogoSlam';
import {MediaCut} from './MediaCut';
import {MemeTemplate} from './MemeTemplate';
import {MetricChart} from './MetricChart';
import {PunchTitle} from './PunchTitle';
import {QuoteCard} from './QuoteCard';
import {RawVersus} from './RawVersus';
import {ReactionCut} from './ReactionCut';
import {RealXPost} from './RealXPost';
import {TerminalCard} from './TerminalCard';
import {TimelineSteps} from './TimelineSteps';
import {UiZoom} from './UiZoom';
import {VersusSplit} from './VersusSplit';
import {VideoClip} from './VideoClip';
import {WebEvidence} from './WebEvidence';
import {Whiteboard} from './Whiteboard';

export const SceneRenderer: React.FC<{
  visual: SceneVisual;
  accent?: AccentColor;
}> = ({visual, accent}) => {
  switch (visual.type) {
    // Fireship v2, v4 & v5 raw/comedy/explainer primitives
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
    case 'meme_template':
      return <MemeTemplate visual={visual} />;
    case 'video_clip':
      return <VideoClip visual={visual} />;
    case 'ui_zoom':
      return <UiZoom visual={visual} />;
    case 'logo_slam':
      return <LogoSlam visual={visual} />;
    case 'headline_stack':
      return <HeadlineStack visual={visual} />;
    case 'collage':
      return <Collage visual={visual} />;
    case 'reaction_cut':
      return <ReactionCut visual={visual} />;
    case 'whiteboard':
      return <Whiteboard visual={visual} />;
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
