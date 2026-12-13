"use client";

import { kfConfirm } from "@/lib/notify";

import { memo, useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import {
  LayoutDashboard,
  Timer,
  CalendarDays,
  CheckSquare,
  Map as MapIcon,
  BarChart3,
  Sparkles,
  Target,
  Wallet,
  Sliders,
  Database,
  Command,
  LogOut,
  Play,
  Pause,
  CheckCircle2,
  PanelLeftClose,
  PanelLeftOpen,
  NotebookPen,
  Plus,
  HelpCircle,
  Bot,
  X,
  Pin,
  Undo2,
  Terminal,
  Sun,
  Eye,
  EyeOff,
  Code2,
  BellRing,
  MoonStar,
  WifiOff,
  ChevronDown,
  ChevronRight,
  BellOff,
  Bell,
  ArrowUp,
  Flame,
  RefreshCw,
  Monitor,
  Minus,
  Music2,
  RotateCcw,
  RotateCw,
  Search,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  LayoutGrid,
  BookMarked,
  Maximize2,
  Moon,
  ChevronUp,
} from "lucide-react";
import {cn, formatDuration, normalizeVi, getLocalDateIso, safeSetItem } from "@/lib/utils";
import { playUiTick } from "@/lib/ui-sounds";
import {
  APPEARANCE_RESET_EVENT,
  applyThemeToDocument,
  computeLevelInfo,
  DEFAULT_APPEARANCE,
  FONT_SCALE_CHANGE_EVENT,
  isDarkTheme,
  resolveBorderRadiusId,
  resolveCustomAccent,
  resolveFontStyleId,
  resolveThemeId,
  resolveWallpaper,
  WALLPAPERS,
} from "@/lib/themes";
import dynamic from "next/dynamic";
import { LanguageProvider, LanguageToggle, useLang } from "@/lib/i18n";
import { AuthScreen } from "@/components/AuthScreen";
import { ConfettiBurst } from "@/components/ConfettiBurst";
import { EyeCareToggle } from "@/components/EyeCareToggle";
import { GlobalToastBridge } from "@/components/GlobalToastBridge";
import { GlobalDialogBridge } from "@/components/GlobalDialogBridge";
import { MediaPlayerWidget } from "@/components/MediaPlayerWidget";
import {
  DEFAULT_MEDIA_STATE,
  dispatchMediaCommand,
  MEDIA_STATE_EVENT,
  type MediaPlaybackState,
} from "@/lib/media-bus";
import { TimerProvider, useTimer } from "@/components/TimerProvider";
import { DashboardBento, ExamRecord } from "@/components/DashboardBento";
import type { SessionLogItem } from "@/components/PomodoroTimer";
import type { SubjectRecord, TodoItem } from "@/components/SubjectTodoPanel";
import type { RoadmapRecord } from "@/components/RoadmapPanel";
import type { NoteRecord, FlashcardRecord, MistakeRecord } from "@/components/NotesFlashcardsPanel";
import type { ScheduleSlotRecord, GradeRecord } from "@/components/ScheduleGpaPanel";
import type { HabitRecord, ResourceRecord, ReflectionRecord, BookRecord } from "@/components/HabitsVaultPanel";
import type { GoalRecord, TimeBlockRecord } from "@/components/GoalsTimeblockPanel";
import type { ExpenseRecord } from "@/components/ExpensesPanel";
import type { ExtendedUserProfile } from "@/components/StudioSettingsPanel";

function TabLoadingSkeleton() {
  return (
    <div className="space-y-4">
      <div className="skeleton-box h-24 w-full rounded-2xl" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="skeleton-box h-36 rounded-2xl" />
        <div className="skeleton-box h-36 rounded-2xl" />
        <div className="skeleton-box h-36 rounded-2xl" />
      </div>
    </div>
  );
}

const PomodoroTimer = dynamic(() => import("@/components/PomodoroTimer").then((m) => m.PomodoroTimer), { ssr: false, loading: TabLoadingSkeleton });
const SubjectTodoPanel = dynamic(() => import("@/components/SubjectTodoPanel").then((m) => m.SubjectTodoPanel), { ssr: false, loading: TabLoadingSkeleton });
const RoadmapPanel = dynamic(() => import("@/components/RoadmapPanel").then((m) => m.RoadmapPanel), { ssr: false, loading: TabLoadingSkeleton });
const AnalyticsPanel = dynamic(() => import("@/components/AnalyticsPanel").then((m) => m.AnalyticsPanel), { ssr: false, loading: TabLoadingSkeleton });
const NotesFlashcardsPanel = dynamic(() => import("@/components/NotesFlashcardsPanel").then((m) => m.NotesFlashcardsPanel), { ssr: false, loading: TabLoadingSkeleton });
const ScheduleGpaPanel = dynamic(() => import("@/components/ScheduleGpaPanel").then((m) => m.ScheduleGpaPanel), { ssr: false, loading: TabLoadingSkeleton });
const HabitsVaultPanel = dynamic(() => import("@/components/HabitsVaultPanel").then((m) => m.HabitsVaultPanel), { ssr: false, loading: TabLoadingSkeleton });
const GoalsTimeblockPanel = dynamic(() => import("@/components/GoalsTimeblockPanel").then((m) => m.GoalsTimeblockPanel), { ssr: false, loading: TabLoadingSkeleton });
const ExpensesPanel = dynamic(() => import("@/components/ExpensesPanel").then((m) => m.ExpensesPanel), { ssr: false, loading: TabLoadingSkeleton });
const StudioSettingsPanel = dynamic(() => import("@/components/StudioSettingsPanel").then((m) => m.StudioSettingsPanel), { ssr: false, loading: TabLoadingSkeleton });

const QuickScratchpad = dynamic(() => import("@/components/QuickScratchpad").then((m) => m.QuickScratchpad), { ssr: false });
const QuickCaptureModal = dynamic(() => import("@/components/QuickCaptureModal").then((m) => m.QuickCaptureModal), { ssr: false });
const ShortcutsModal = dynamic(() => import("@/components/ShortcutsModal").then((m) => m.ShortcutsModal), { ssr: false });
const AiCopilotDrawer = dynamic(() => import("@/components/AiCopilotDrawer").then((m) => m.AiCopilotDrawer), { ssr: false });
const WeeklyReviewModal = dynamic(() => import("@/components/WeeklyReviewModal").then((m) => m.WeeklyReviewModal), { ssr: false });
const OnboardingModal = dynamic(() => import("@/components/OnboardingModal").then((m) => m.OnboardingModal), { ssr: false });
const CheatSheetModal = dynamic(() => import("@/components/CheatSheetModal").then((m) => m.CheatSheetModal), { ssr: false });
const LastMinuteCramModal = dynamic(() => import("@/components/LastMinuteCramModal").then((m) => m.LastMinuteCramModal), { ssr: false });
const StandbyClockModal = dynamic(() => import("@/components/StandbyClockModal").then((m) => m.StandbyClockModal), { ssr: false });
const StudyAllocatorModal = dynamic(() => import("@/components/StudyAllocatorModal").then((m) => m.StudyAllocatorModal), { ssr: false });
const ExamToolkitModal = dynamic(() => import("@/components/ExamToolkitModal").then((m) => m.ExamToolkitModal), { ssr: false });
const StudyWhiteboardModal = dynamic(() => import("@/components/StudyWhiteboardModal").then((m) => m.StudyWhiteboardModal), { ssr: false });
const GlobalSpotlightModal = dynamic(() => import("@/components/GlobalSpotlightModal").then((m) => m.GlobalSpotlightModal), { ssr: false });
const StudentUtilitiesModal = dynamic(() => import("@/components/StudentUtilitiesModal").then((m) => m.StudentUtilitiesModal), { ssr: false });
const StudyDockDrawer = dynamic(() => import("@/components/StudyDockDrawer").then((m) => m.StudyDockDrawer), { ssr: false });
const StickyNotesOverlay = dynamic(() => import("@/components/StickyNotesOverlay").then((m) => m.StickyNotesOverlay), { ssr: false });
const ProStudySuiteModal = dynamic(() => import("@/components/ProStudySuiteModal").then((m) => m.ProStudySuiteModal), { ssr: false });
const TechFinanceLabModal = dynamic(() => import("@/components/TechFinanceLabModal").then((m) => m.TechFinanceLabModal), { ssr: false });
const ExamPacerMeetingModal = dynamic(() => import("@/components/ExamPacerMeetingModal").then((m) => m.ExamPacerMeetingModal), { ssr: false });
const QuickPortalAndDailyModal = dynamic(() => import("@/components/QuickPortalAndDailyModal").then((m) => m.QuickPortalAndDailyModal), { ssr: false });
const MindReadVocabModal = dynamic(() => import("@/components/MindReadVocabModal").then((m) => m.MindReadVocabModal), { ssr: false });
const LifeBalancePinModal = dynamic(() => import("@/components/LifeBalancePinModal").then((m) => m.LifeBalancePinModal), { ssr: false });
const WrappedDiffRotationModal = dynamic(() => import("@/components/WrappedDiffRotationModal").then((m) => m.WrappedDiffRotationModal), { ssr: false });
const AcademicLifeHubModal = dynamic(() => import("@/components/AcademicLifeHubModal").then((m) => m.AcademicLifeHubModal), { ssr: false });
const RubricQaWorldModal = dynamic(() => import("@/components/RubricQaWorldModal").then((m) => m.RubricQaWorldModal), { ssr: false });
const CramTimeBlockReportModal = dynamic(() => import("@/components/CramTimeBlockReportModal").then((m) => m.CramTimeBlockReportModal), { ssr: false });
const MicroBreakExamMilestonesModal = dynamic(() => import("@/components/MicroBreakExamMilestonesModal").then((m) => m.MicroBreakExamMilestonesModal), { ssr: false });
const PresentationPassGuardModal = dynamic(() => import("@/components/PresentationPassGuardModal").then((m) => m.PresentationPassGuardModal), { ssr: false });
const DeadlineRadarExamSimModal = dynamic(() => import("@/components/DeadlineRadarExamSimModal").then((m) => m.DeadlineRadarExamSimModal), { ssr: false });
const GroupCpaSnippetModal = dynamic(() => import("@/components/GroupCpaSnippetModal").then((m) => m.GroupCpaSnippetModal), { ssr: false });
const PaceBulkDecisionModal = dynamic(() => import("@/components/PaceBulkDecisionModal").then((m) => m.PaceBulkDecisionModal), { ssr: false });
const EveningCountdownTableModal = dynamic(() => import("@/components/EveningCountdownTableModal").then((m) => m.EveningCountdownTableModal), { ssr: false });
const TeamSlotReadinessUnitModal = dynamic(() => import("@/components/TeamSlotReadinessUnitModal").then((m) => m.TeamSlotReadinessUnitModal), { ssr: false });
const FreeGapFeynmanHydrationModal = dynamic(() => import("@/components/FreeGapFeynmanHydrationModal").then((m) => m.FreeGapFeynmanHydrationModal), { ssr: false });
const SavingsPassSubmitModal = dynamic(() => import("@/components/SavingsPassSubmitModal").then((m) => m.SavingsPassSubmitModal), { ssr: false });
const SprintEssaySettlementModal = dynamic(() => import("@/components/SprintEssaySettlementModal").then((m) => m.SprintEssaySettlementModal), { ssr: false });
const EnergyCurvePackingModal = dynamic(() => import("@/components/EnergyCurvePackingModal").then((m) => m.EnergyCurvePackingModal), { ssr: false });
const SpacedDailyShortcutModal = dynamic(() => import("@/components/SpacedDailyShortcutModal").then((m) => m.SpacedDailyShortcutModal), { ssr: false });
const PartTimeExamTextModal = dynamic(() => import("@/components/PartTimeExamTextModal").then((m) => m.PartTimeExamTextModal), { ssr: false });
const InstallmentEmailLangModal = dynamic(() => import("@/components/InstallmentEmailLangModal").then((m) => m.InstallmentEmailLangModal), { ssr: false });
const StarPeerUrlCleanerModal = dynamic(() => import("@/components/StarPeerUrlCleanerModal").then((m) => m.StarPeerUrlCleanerModal), { ssr: false });
const BacklogStatsPitchModal = dynamic(() => import("@/components/BacklogStatsPitchModal").then((m) => m.BacklogStatsPitchModal), { ssr: false });
const RaciPaperPrintModal = dynamic(() => import("@/components/RaciPaperPrintModal").then((m) => m.RaciPaperPrintModal), { ssr: false });
const LogbookScorecardTimezoneModal = dynamic(() => import("@/components/LogbookScorecardTimezoneModal").then((m) => m.LogbookScorecardTimezoneModal), { ssr: false });
const ScholarshipPaletteSleepModal = dynamic(() => import("@/components/ScholarshipPaletteSleepModal").then((m) => m.ScholarshipPaletteSleepModal), { ssr: false });
const CreditAttendanceScaleModal = dynamic(() => import("@/components/CreditAttendanceScaleModal").then((m) => m.CreditAttendanceScaleModal), { ssr: false });
const FileNamerVideoSpeedModal = dynamic(() => import("@/components/FileNamerVideoSpeedModal").then((m) => m.FileNamerVideoSpeedModal), { ssr: false });
const CitationOutlineBudgetModal = dynamic(() => import("@/components/CitationOutlineBudgetModal").then((m) => m.CitationOutlineBudgetModal), { ssr: false });
const QuizPacerSlideDensityModal = dynamic(() => import("@/components/QuizPacerSlideDensityModal").then((m) => m.QuizPacerSlideDensityModal), { ssr: false });
const OutlineLangCvModal = dynamic(() => import("@/components/OutlineLangCvModal").then((m) => m.OutlineLangCvModal), { ssr: false });
const StudyBalanceHabitMathModal = dynamic(() => import("@/components/StudyBalanceHabitMathModal").then((m) => m.StudyBalanceHabitMathModal), { ssr: false });
const InternSprintWordLimitModal = dynamic(() => import("@/components/InternSprintWordLimitModal").then((m) => m.InternSprintWordLimitModal), { ssr: false });
const DrlExamSevenDayMsgModal = dynamic(() => import("@/components/DrlExamSevenDayMsgModal").then((m) => m.DrlExamSevenDayMsgModal), { ssr: false });
const ExamRoomLabErrorFormulaModal = dynamic(() => import("@/components/ExamRoomLabErrorFormulaModal").then((m) => m.ExamRoomLabErrorFormulaModal), { ssr: false });
const DevEnvMediaRegexModal = dynamic(() => import("@/components/DevEnvMediaRegexModal").then((m) => m.DevEnvMediaRegexModal), { ssr: false });
const BaseColorPassTechModal = dynamic(() => import("@/components/BaseColorPassTechModal").then((m) => m.BaseColorPassTechModal), { ssr: false });
const WpmCaffeineBreakModal = dynamic(() => import("@/components/WpmCaffeineBreakModal").then((m) => m.WpmCaffeineBreakModal), { ssr: false });
const FinalExamTargetChainModal = dynamic(() => import("@/components/FinalExamTargetChainModal").then((m) => m.FinalExamTargetChainModal), { ssr: false });
const ListDedupeTocDifficultyModal = dynamic(() => import("@/components/ListDedupeTocDifficultyModal").then((m) => m.ListDedupeTocDifficultyModal), { ssr: false });
const TuitionInternEmailBioModal = dynamic(() => import("@/components/TuitionInternEmailBioModal").then((m) => m.TuitionInternEmailBioModal), { ssr: false });
const JsonBase64UuidSlugModal = dynamic(() => import("@/components/JsonBase64UuidSlugModal").then((m) => m.JsonBase64UuidSlugModal), { ssr: false });
const MarkdownTableUnixLogicModal = dynamic(() => import("@/components/MarkdownTableUnixLogicModal").then((m) => m.MarkdownTableUnixLogicModal), { ssr: false });
const ReadmeDormCreditLoadModal = dynamic(() => import("@/components/ReadmeDormCreditLoadModal").then((m) => m.ReadmeDormCreditLoadModal), { ssr: false });
const GitCommitStopwatchDiscountModal = dynamic(() => import("@/components/GitCommitStopwatchDiscountModal").then((m) => m.GitCommitStopwatchDiscountModal), { ssr: false });
const DiffPxRemCombinatoricsModal = dynamic(() => import("@/components/DiffPxRemCombinatoricsModal").then((m) => m.DiffPxRemCombinatoricsModal), { ssr: false });
const CronMathDateFormatModal = dynamic(() => import("@/components/CronMathDateFormatModal").then((m) => m.CronMathDateFormatModal), { ssr: false });
const CornellDateDiffAspectModal = dynamic(() => import("@/components/CornellDateDiffAspectModal").then((m) => m.CornellDateDiffAspectModal), { ssr: false });
const SnippetVaultReadClubFundModal = dynamic(() => import("@/components/SnippetVaultReadClubFundModal").then((m) => m.SnippetVaultReadClubFundModal), { ssr: false });
const IeltsHotkeysPercentModal = dynamic(() => import("@/components/IeltsHotkeysPercentModal").then((m) => m.IeltsHotkeysPercentModal), { ssr: false });
const StatsMatrixUnitScienceModal = dynamic(() => import("@/components/StatsMatrixUnitScienceModal").then((m) => m.StatsMatrixUnitScienceModal), { ssr: false });
const BmiSavingsPassphraseModal = dynamic(() => import("@/components/BmiSavingsPassphraseModal").then((m) => m.BmiSavingsPassphraseModal), { ssr: false });
const TextCaseFuelInstallmentModal = dynamic(() => import("@/components/TextCaseFuelInstallmentModal").then((m) => m.TextCaseFuelInstallmentModal), { ssr: false });
const CurrencyTdeeGeometryModal = dynamic(() => import("@/components/CurrencyTdeeGeometryModal").then((m) => m.CurrencyTdeeGeometryModal), { ssr: false });
const SqlCrudGcdRomanModal = dynamic(() => import("@/components/SqlCrudGcdRomanModal").then((m) => m.SqlCrudGcdRomanModal), { ssr: false });
const CsvJsonZscoreMicSplitModal = dynamic(() => import("@/components/CsvJsonZscoreMicSplitModal").then((m) => m.CsvJsonZscoreMicSplitModal), { ssr: false });
const HttpUrlChmodModal = dynamic(() => import("@/components/HttpUrlChmodModal").then((m) => m.HttpUrlChmodModal), { ssr: false });
const JwtSubnetMockModal = dynamic(() => import("@/components/JwtSubnetMockModal").then((m) => m.JwtSubnetMockModal), { ssr: false });
const WcagGitignoreSeoModal = dynamic(() => import("@/components/WcagGitignoreSeoModal").then((m) => m.WcagGitignoreSeoModal), { ssr: false });
const CurlEnvBitwiseModal = dynamic(() => import("@/components/CurlEnvBitwiseModal").then((m) => m.CurlEnvBitwiseModal), { ssr: false });
const JsonTsXmlSymbolsModal = dynamic(() => import("@/components/JsonTsXmlSymbolsModal").then((m) => m.JsonTsXmlSymbolsModal), { ssr: false });
const EvnSalaryUnitModal = dynamic(() => import("@/components/EvnSalaryUnitModal").then((m) => m.EvnSalaryUnitModal), { ssr: false });
const ProbAlgebraCalcModal = dynamic(() => import("@/components/ProbAlgebraCalcModal").then((m) => m.ProbAlgebraCalcModal), { ssr: false });
const Weekly168BudgetCountdownModal = dynamic(() => import("@/components/Weekly168BudgetCountdownModal").then((m) => m.Weekly168BudgetCountdownModal), { ssr: false });
const AiTokenYamlHashModal = dynamic(() => import("@/components/AiTokenYamlHashModal").then((m) => m.AiTokenYamlHashModal), { ssr: false });
const SqlDialectJoinNormModal = dynamic(() => import("@/components/SqlDialectJoinNormModal").then((m) => m.SqlDialectJoinNormModal), { ssr: false });
const VndWordsWorkdaysAgeModal = dynamic(() => import("@/components/VndWordsWorkdaysAgeModal").then((m) => m.VndWordsWorkdaysAgeModal), { ssr: false });
const BigOHashEssayModal = dynamic(() => import("@/components/BigOHashEssayModal").then((m) => m.BigOHashEssayModal), { ssr: false });
const CssFlexShadowTailwindModal = dynamic(() => import("@/components/CssFlexShadowTailwindModal").then((m) => m.CssFlexShadowTailwindModal), { ssr: false });
const CompoundPaceRecipeModal = dynamic(() => import("@/components/CompoundPaceRecipeModal").then((m) => m.CompoundPaceRecipeModal), { ssr: false });
const MolarVectorConstModal = dynamic(() => import("@/components/MolarVectorConstModal").then((m) => m.MolarVectorConstModal), { ssr: false });
const GitPortsDockerModal = dynamic(() => import("@/components/GitPortsDockerModal").then((m) => m.GitPortsDockerModal), { ssr: false });
const SizeDownloadLoanModal = dynamic(() => import("@/components/SizeDownloadLoanModal").then((m) => m.SizeDownloadLoanModal), { ssr: false });
const MermaidLatexPitchModal = dynamic(() => import("@/components/MermaidLatexPitchModal").then((m) => m.MermaidLatexPitchModal), { ssr: false });
const SvgWaveClipEncodeModal = dynamic(() => import("@/components/SvgWaveClipEncodeModal").then((m) => m.SvgWaveClipEncodeModal), { ssr: false });
const UnitPriceVatSavings52Modal = dynamic(() => import("@/components/UnitPriceVatSavings52Modal").then((m) => m.UnitPriceVatSavings52Modal), { ssr: false });
const FinanceNpvBepMarginModal = dynamic(() => import("@/components/FinanceNpvBepMarginModal").then((m) => m.FinanceNpvBepMarginModal), { ssr: false });
const SemverLicenseChangelogModal = dynamic(() => import("@/components/SemverLicenseChangelogModal").then((m) => m.SemverLicenseChangelogModal), { ssr: false });
const WattPickerSleepCycleModal = dynamic(() => import("@/components/WattPickerSleepCycleModal").then((m) => m.WattPickerSleepCycleModal), { ssr: false });
const RegressionCiSampleSizeModal = dynamic(() => import("@/components/RegressionCiSampleSizeModal").then((m) => m.RegressionCiSampleSizeModal), { ssr: false });
const TreeRegexShadesModal = dynamic(() => import("@/components/TreeRegexShadesModal").then((m) => m.TreeRegexShadesModal), { ssr: false });
const MacroRoomSplitTimezoneModal = dynamic(() => import("@/components/MacroRoomSplitTimezoneModal").then((m) => m.MacroRoomSplitTimezoneModal), { ssr: false });
const SeriesComplexLogModal = dynamic(() => import("@/components/SeriesComplexLogModal").then((m) => m.SeriesComplexLogModal), { ssr: false });
const CssGridKeycodeSecModal = dynamic(() => import("@/components/CssGridKeycodeSecModal").then((m) => m.CssGridKeycodeSecModal), { ssr: false });
const MotorWarrantyCycleModal = dynamic(() => import("@/components/MotorWarrantyCycleModal").then((m) => m.MotorWarrantyCycleModal), { ssr: false });
const DiffBase64CronModal = dynamic(() => import("@/components/DiffBase64CronModal").then((m) => m.DiffBase64CronModal), { ssr: false });
const MatrixTruthCramerModal = dynamic(() => import("@/components/MatrixTruthCramerModal").then((m) => m.MatrixTruthCramerModal), { ssr: false });
const RentPowerTripModal = dynamic(() => import("@/components/RentPowerTripModal").then((m) => m.RentPowerTripModal), { ssr: false });
const UuidSlugUrlModal = dynamic(() => import("@/components/UuidSlugUrlModal").then((m) => m.UuidSlugUrlModal), { ssr: false });
const PhysicsCircuitZscoreModal = dynamic(() => import("@/components/PhysicsCircuitZscoreModal").then((m) => m.PhysicsCircuitZscoreModal), { ssr: false });
const CodePolyglotModal = dynamic(() => import("@/components/CodePolyglotModal").then((m) => m.CodePolyglotModal), { ssr: false });

type TabId =
  | "dashboard"
  | "focus"
  | "schedule"
  | "planner"
  | "goals"
  | "habits"
  | "roadmaps"
  | "knowledge"
  | "expenses"
  | "analytics"
  | "settings";

const NAV_DEF: { id: TabId; icon: typeof Timer }[] = [
  { id: "dashboard", icon: LayoutDashboard },
  { id: "focus", icon: Timer },
  { id: "schedule", icon: CalendarDays },
  { id: "planner", icon: CheckSquare },
  { id: "goals", icon: Target },
  { id: "habits", icon: Sparkles },
  { id: "roadmaps", icon: MapIcon },
  { id: "knowledge", icon: BookMarked },
  { id: "expenses", icon: Wallet },
  { id: "analytics", icon: BarChart3 },
  { id: "settings", icon: Sliders },
];

const NAV_BY_ID: Record<TabId, { id: TabId; icon: typeof Timer }> = Object.fromEntries(
  NAV_DEF.map((item) => [item.id, item])
) as Record<TabId, { id: TabId; icon: typeof Timer }>;

const TAB_LOADERS: Partial<Record<TabId, () => Promise<unknown>>> = {
  focus: () => import("@/components/PomodoroTimer"),
  planner: () => import("@/components/SubjectTodoPanel"),
  roadmaps: () => import("@/components/RoadmapPanel"),
  analytics: () => import("@/components/AnalyticsPanel"),
  knowledge: () => import("@/components/NotesFlashcardsPanel"),
  schedule: () => import("@/components/ScheduleGpaPanel"),
  habits: () => import("@/components/HabitsVaultPanel"),
  goals: () => import("@/components/GoalsTimeblockPanel"),
  expenses: () => import("@/components/ExpensesPanel"),
  settings: () => import("@/components/StudioSettingsPanel"),
};

const prefetchedTabChunks = new Set<TabId>();
function prefetchTabChunk(id: TabId) {
  if (prefetchedTabChunks.has(id)) return;
  const loader = TAB_LOADERS[id];
  if (!loader) return;
  prefetchedTabChunks.add(id);
  loader().catch(() => {
    prefetchedTabChunks.delete(id);
  });
}

const CACHEABLE_TABS: ReadonlySet<TabId> = new Set([
  "schedule",
  "planner",
  "habits",
  "roadmaps",
  "expenses",
  "analytics",
]);

const CachedTabPanel = memo(
  function CachedTabPanel({
    active,
    children,
  }: {
    active: boolean;
    children: React.ReactNode;
  }) {
    return (
      <div
        data-active-tab={active ? "true" : "false"}
        className={active ? "animate-tab-in" : "hidden"}
        aria-hidden={!active}
      >
        {children}
      </div>
    );
  },
  (prev, next) => !prev.active && !next.active
);

const WorkspaceTimerBridge = memo(function WorkspaceTimerBridge({
  tabTitle,
}: {
  tabTitle: string;
}) {
  const timer = useTimer();
  const timerRef = useRef(timer);
  timerRef.current = timer;

  useEffect(() => {
    if (!timer.isRunning) return;
    const onUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onUnload);
    return () => window.removeEventListener("beforeunload", onUnload);
  }, [timer.isRunning]);

  useEffect(() => {
    if (timer.isRunning) return;
    try {
      document.title = `${tabTitle} · KronoFlow`;
    } catch {
      // ignore
    }
  }, [tabTitle, timer.isRunning]);

  useEffect(() => {
    const onToggleTimer = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.altKey && e.code === "Space") {
        e.preventDefault();
        if (timerRef.current.isRunning) timerRef.current.pause();
        else timerRef.current.start();
      }
    };
    window.addEventListener("keydown", onToggleTimer);
    return () => window.removeEventListener("keydown", onToggleTimer);
  }, []);

  return null;
});

const NAV_GROUPS: { titleVi: string; titleEn: string; ids: TabId[] }[] = [
  { titleVi: "Không gian chính", titleEn: "Workspace", ids: ["dashboard", "focus"] },
  { titleVi: "Kế hoạch & Học tập", titleEn: "Planning", ids: ["schedule", "planner", "goals"] },
  { titleVi: "Kiến thức & Thói quen", titleEn: "Knowledge", ids: ["habits", "roadmaps", "knowledge"] },
  { titleVi: "Tài chính & Hệ thống", titleEn: "Insights", ids: ["expenses", "analytics", "settings"] },
];

function TopFocusBar() {
  const timer = useTimer();
  if (!timer.isRunning) return null;
  const total = Math.max(1, timer.customMinutes * 60);
  const pct = Math.min(100, Math.round(((total - timer.secondsLeft) / total) * 100));
  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-[80] h-[3px] bg-transparent">
      <div
        className="h-full bg-[var(--accent)] transition-all duration-500"
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

function MiniTimerBadge({ onOpenFocus }: { onOpenFocus: () => void }) {
  const timer = useTimer();
  if (!timer.isRunning && !timer.activeSessionId) return null;

  return (
    <div className="animate-pop inline-flex items-center gap-2 rounded-xl border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-2.5 py-1 text-xs">
      <button
        type="button"
        onClick={onOpenFocus}
        className="flex items-center gap-1.5 font-mono font-semibold tabular-nums text-[var(--accent)]"
      >
        <span
          className={cn(
            "h-2 w-2 rounded-full bg-[var(--accent)]",
            timer.isRunning && "animate-pulse"
          )}
        />
        {formatDuration(timer.secondsLeft)}
      </button>
      <button
        type="button"
        onClick={() => (timer.isRunning ? timer.pause() : timer.start())}
        className="rounded-md p-0.5 text-[var(--accent)] hover:bg-[var(--bg-surface)]"
      >
        {timer.isRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
      </button>
    </div>
  );
}

interface WorkspaceProps {
  user: ExtendedUserProfile | null;
  subjects: SubjectRecord[];
  todos: TodoItem[];
  roadmaps: RoadmapRecord[];
  sessions: SessionLogItem[];
  notes: NoteRecord[];
  flashcards: FlashcardRecord[];
  exams: ExamRecord[];
  slots: ScheduleSlotRecord[];
  grades: GradeRecord[];
  goals: GoalRecord[];
  timeBlocks: TimeBlockRecord[];
  habits: HabitRecord[];
  resources: ResourceRecord[];
  reflections: ReflectionRecord[];
  expenses: ExpenseRecord[];
  books: BookRecord[];
  mistakes: MistakeRecord[];
  dbStatus: "checking" | "connected" | "disconnected";
  themeId: string;
  customAccent: string | null;
  fontStyle: string;
  borderRadius: string;
  wallpaper: string;
  onApplyLocalTheme: (t: string, w: string, acc: string | null, f: string, r: string) => void;
  onApplyLocalAvatar: (url: string | null) => void;
  onLogout: () => void;
  onRefresh: () => void;
}

function KronoFlowWorkspace(props: WorkspaceProps) {
  const { lang, t } = useLang();
  const [selectedTab, setSelectedTab] = useState<TabId>("dashboard");
  const [tab, setTabRaw] = useState<TabId>("dashboard");
  const [isTabPending, startTabTransition] = useTransition();
  const [visitedTabs, setVisitedTabs] = useState<Partial<Record<TabId, true>>>({});
  const selectedTabRef = useRef<TabId>("dashboard");
  const prevTabRef = useRef<TabId>("dashboard");
  const lastTabRef = useRef<TabId>("dashboard");
  const scrollMapRef = useRef<Record<string, number>>({});
  const scrollRafRef = useRef<number | null>(null);

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const rawParam = params.get("tab")?.trim().toLowerCase();
      const mappedParam = (rawParam === "pomodoro" ? "focus" : rawParam) as TabId | undefined;
      if (mappedParam && NAV_BY_ID[mappedParam]) {
        selectedTabRef.current = mappedParam;
        setSelectedTab(mappedParam);
        setTabRaw(mappedParam);
        if (CACHEABLE_TABS.has(mappedParam)) {
          setVisitedTabs((prev) => (prev[mappedParam] ? prev : { ...prev, [mappedParam]: true }));
        }
        return;
      }
      const saved = (localStorage.getItem("kronoflow-last-tab-v1") || localStorage.getItem("kronoflow-last-tab")) as TabId | null;
      if (saved && NAV_BY_ID[saved]) {
        selectedTabRef.current = saved;
        setSelectedTab(saved);
        setTabRaw(saved);
        if (CACHEABLE_TABS.has(saved)) {
          setVisitedTabs((prev) => (prev[saved] ? prev : { ...prev, [saved]: true }));
        }
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    try {
      safeSetItem("kronoflow-last-tab-v1", selectedTab);
      safeSetItem("kronoflow-last-tab", selectedTab);
      if (selectedTab !== "dashboard") {
        safeSetItem("kronoflow-last-context", selectedTab);
      }
    } catch {
      // ignore
    }
    if (lastTabRef.current !== selectedTab) {
      prevTabRef.current = lastTabRef.current;
      lastTabRef.current = selectedTab;
      try {
        const nextUrl = selectedTab === "dashboard" ? "/" : `/?tab=${selectedTab}`;
        window.history.replaceState(null, "", nextUrl);
      } catch {
        // ignore
      }
    }
  }, [selectedTab]);

  useEffect(() => {
    const priorityOrder: TabId[] = [
      "focus",
      "planner",
      "schedule",
      "knowledge",
      "settings",
      "goals",
      "habits",
      "analytics",
      "roadmaps",
      "expenses",
    ];
    let cancelled = false;
    let idx = 0;
    let timerId: number | null = null;
    let idleId: number | null = null;
    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };

    const scheduleNext = () => {
      if (cancelled || idx >= priorityOrder.length) return;
      const nextId = priorityOrder[idx++]!;
      const run = () => {
        if (cancelled) return;
        prefetchTabChunk(nextId);
        timerId = window.setTimeout(scheduleNext, 180);
      };
      if (typeof win.requestIdleCallback === "function") {
        idleId = win.requestIdleCallback(run, { timeout: 1500 });
      } else {
        timerId = window.setTimeout(run, 300);
      }
    };

    timerId = window.setTimeout(scheduleNext, 600);
    return () => {
      cancelled = true;
      if (timerId !== null) window.clearTimeout(timerId);
      if (idleId !== null && typeof win.cancelIdleCallback === "function") {
        win.cancelIdleCallback(idleId);
      }
    };
  }, []);

  useEffect(() => {
    return () => {
      if (scrollRafRef.current !== null) cancelAnimationFrame(scrollRafRef.current);
    };
  }, []);

  const [isOffline, setIsOffline] = useState(false);
  const [hiddenTabs, setHiddenTabs] = useState<string[]>([]);
  const [collapsedGroups, setCollapsedGroups] = useState<string[]>([]);

  const setTab = useCallback((next: TabId) => {
    if (next === selectedTabRef.current) return;
    prefetchTabChunk(next);
    if (typeof window !== "undefined") {
      scrollMapRef.current[selectedTabRef.current] = window.scrollY;
    }
    selectedTabRef.current = next;
    setSelectedTab(next);
    playUiTick("tab");
    startTabTransition(() => {
      setTabRaw(next);
      if (CACHEABLE_TABS.has(next)) {
        setVisitedTabs((prev) => (prev[next] ? prev : { ...prev, [next]: true }));
      }
    });
    if (typeof window !== "undefined") {
      if (scrollRafRef.current !== null) cancelAnimationFrame(scrollRafRef.current);
      scrollRafRef.current = requestAnimationFrame(() => {
        scrollRafRef.current = null;
        const y = scrollMapRef.current[next] ?? 0;
        window.scrollTo({ top: y, behavior: "instant" as ScrollBehavior });
      });
    }
  }, []);

  useEffect(() => {
    if (localStorage.getItem("kronoflow-high-contrast") === "on") {
      document.documentElement.classList.add("high-contrast");
    }
    if (localStorage.getItem("kronoflow-eink") === "on") {
      document.documentElement.classList.add("eink-mode");
    }
    if (localStorage.getItem("kronoflow-reduce-motion") === "on") {
      document.documentElement.classList.add("reduce-motion");
    }
    if (localStorage.getItem("kronoflow-btn-pill") === "on") {
      document.documentElement.classList.add("btn-pill");
    }
    if (localStorage.getItem("kronoflow-flat-cards") === "on") {
      document.documentElement.classList.add("flat-cards");
    }
    const onScroll = () => {
      const next = window.scrollY > 360;
      setShowScrollTop((prev) => (prev === next ? prev : next));
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    if (localStorage.getItem("kronoflow-hide-hints") === "1") {
      setShowHints(false);
    }
    const goOff = () => setIsOffline(true);
    const goOn = () => {
      setIsOffline(false);
      props.onRefresh();
    };
    setIsOffline(!navigator.onLine);
    window.addEventListener("offline", goOff);
    window.addEventListener("online", goOn);
    const syncHidden = () => {
      try {
        const raw = localStorage.getItem("kronoflow-hidden-tabs");
        setHiddenTabs(raw ? JSON.parse(raw) : []);
      } catch {
        setHiddenTabs([]);
      }
    };
    syncHidden();
    window.addEventListener("kronoflow-sidebar-change", syncHidden);
    const syncLayout = () => setWideLayout(localStorage.getItem("kronoflow-wide-layout") === "on");
    syncLayout();
    window.addEventListener("kronoflow-layout-change", syncLayout);
    return () => {
      window.removeEventListener("offline", goOff);
      window.removeEventListener("online", goOn);
      window.removeEventListener("kronoflow-sidebar-change", syncHidden);
      window.removeEventListener("kronoflow-layout-change", syncLayout);
      window.removeEventListener("scroll", onScroll);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [sidebarMode, setSidebarMode] = useState<"full" | "compact" | "hidden">("full");
  const [pinnedTabs, setPinnedTabs] = useState<TabId[]>([]);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState("");
  const [padOpen, setPadOpen] = useState(false);
  const [quickOpen, setQuickOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const [cheatOpen, setCheatOpen] = useState(false);
  const [cramOpen, setCramOpen] = useState(false);
  const [standbyOpen, setStandbyOpen] = useState(false);
  const [mediaOpen, setMediaOpen] = useState(false);
  const [mediaState, setMediaState] = useState<MediaPlaybackState>(DEFAULT_MEDIA_STATE);

  useEffect(() => {
    const onMediaState = (e: Event) => {
      const detail = (e as CustomEvent<MediaPlaybackState>).detail;
      if (detail) setMediaState(detail);
    };
    window.addEventListener(MEDIA_STATE_EVENT, onMediaState);
    return () => window.removeEventListener(MEDIA_STATE_EVENT, onMediaState);
  }, []);
  const [allocatorOpen, setAllocatorOpen] = useState(false);
  const [toolkitOpen, setToolkitOpen] = useState(false);
  const [whiteboardOpen, setWhiteboardOpen] = useState(false);
  const [spotlightOpen, setSpotlightOpen] = useState(false);
  const [utilsOpen, setUtilsOpen] = useState(false);
  const [dockOpen, setDockOpen] = useState(false);
  const [stickyOpen, setStickyOpen] = useState(false);
  const [proSuiteOpen, setProSuiteOpen] = useState(false);
  const [techLabOpen, setTechLabOpen] = useState(false);
  const [pacerOpen, setPacerOpen] = useState(false);
  const [portalsOpen, setPortalsOpen] = useState(false);
  const [mindReadOpen, setMindReadOpen] = useState(false);
  const [lifePinOpen, setLifePinOpen] = useState(false);
  const [wrappedDiffOpen, setWrappedDiffOpen] = useState(false);
  const [academicHubOpen, setAcademicHubOpen] = useState(false);
  const [rubricQaOpen, setRubricQaOpen] = useState(false);
  const [cramReportOpen, setCramReportOpen] = useState(false);
  const [microBreakOpen, setMicroBreakOpen] = useState(false);
  const [rehearsalGuardOpen, setRehearsalGuardOpen] = useState(false);
  const [deadlineSimOpen, setDeadlineSimOpen] = useState(false);
  const [groupCpaOpen, setGroupCpaOpen] = useState(false);
  const [paceBulkOpen, setPaceBulkOpen] = useState(false);
  const [eveningTableOpen, setEveningTableOpen] = useState(false);
  const [teamSlotOpen, setTeamSlotOpen] = useState(false);
  const [freeGapOpen, setFreeGapOpen] = useState(false);
  const [savingsPassOpen, setSavingsPassOpen] = useState(false);
  const [sprintEssayOpen, setSprintEssayOpen] = useState(false);
  const [energyCurveOpen, setEnergyCurveOpen] = useState(false);
  const [spacedDailyOpen, setSpacedDailyOpen] = useState(false);
  const [partTimeTextOpen, setPartTimeTextOpen] = useState(false);
  const [installmentEmailOpen, setInstallmentEmailOpen] = useState(false);
  const [starPeerOpen, setStarPeerOpen] = useState(false);
  const [backlogStatsOpen, setBacklogStatsOpen] = useState(false);
  const [raciPaperOpen, setRaciPaperOpen] = useState(false);
  const [logbookScoreOpen, setLogbookScoreOpen] = useState(false);
  const [scholarPaletteOpen, setScholarPaletteOpen] = useState(false);
  const [creditAttendanceOpen, setCreditAttendanceOpen] = useState(false);
  const [fileNamerOpen, setFileNamerOpen] = useState(false);
  const [citationBudgetOpen, setCitationBudgetOpen] = useState(false);
  const [quizPacerOpen, setQuizPacerOpen] = useState(false);
  const [outlineLangCvOpen, setOutlineLangCvOpen] = useState(false);
  const [studyBalanceOpen, setStudyBalanceOpen] = useState(false);
  const [internSprintOpen, setInternSprintOpen] = useState(false);
  const [drlSevenDayOpen, setDrlSevenDayOpen] = useState(false);
  const [examRoomLabOpen, setExamRoomLabOpen] = useState(false);
  const [devEnvRegexOpen, setDevEnvRegexOpen] = useState(false);
  const [baseColorPassOpen, setBaseColorPassOpen] = useState(false);
  const [wpmCaffeineOpen, setWpmCaffeineOpen] = useState(false);
  const [finalTargetOpen, setFinalTargetOpen] = useState(false);
  const [listTocOpen, setListTocOpen] = useState(false);
  const [tuitionEmailOpen, setTuitionEmailOpen] = useState(false);
  const [jsonCodecOpen, setJsonCodecOpen] = useState(false);
  const [mdTableUnixOpen, setMdTableUnixOpen] = useState(false);
  const [readmeDormOpen, setReadmeDormOpen] = useState(false);
  const [gitStopwatchOpen, setGitStopwatchOpen] = useState(false);
  const [diffPxRemOpen, setDiffPxRemOpen] = useState(false);
  const [cronMathOpen, setCronMathOpen] = useState(false);
  const [cornellAspectOpen, setCornellAspectOpen] = useState(false);
  const [snippetFundOpen, setSnippetFundOpen] = useState(false);
  const [ieltsPercentOpen, setIeltsPercentOpen] = useState(false);
  const [statsMatrixOpen, setStatsMatrixOpen] = useState(false);
  const [bmiPassphraseOpen, setBmiPassphraseOpen] = useState(false);
  const [textCaseFuelOpen, setTextCaseFuelOpen] = useState(false);
  const [currencyTdeeOpen, setCurrencyTdeeOpen] = useState(false);
  const [sqlGcdOpen, setSqlGcdOpen] = useState(false);
  const [csvJsonZscoreOpen, setCsvJsonZscoreOpen] = useState(false);
  const [httpUrlChmodOpen, setHttpUrlChmodOpen] = useState(false);
  const [jwtSubnetMockOpen, setJwtSubnetMockOpen] = useState(false);
  const [wcagGitignoreSeoOpen, setWcagGitignoreSeoOpen] = useState(false);
  const [curlEnvBitwiseOpen, setCurlEnvBitwiseOpen] = useState(false);
  const [jsonTsXmlSymbolsOpen, setJsonTsXmlSymbolsOpen] = useState(false);
  const [evnSalaryUnitOpen, setEvnSalaryUnitOpen] = useState(false);
  const [probAlgebraCalcOpen, setProbAlgebraCalcOpen] = useState(false);
  const [weekly168BudgetOpen, setWeekly168BudgetOpen] = useState(false);
  const [aiTokenYamlHashOpen, setAiTokenYamlHashOpen] = useState(false);
  const [sqlDialectJoinNormOpen, setSqlDialectJoinNormOpen] = useState(false);
  const [vndWordsWorkdaysOpen, setVndWordsWorkdaysOpen] = useState(false);
  const [bigOHashEssayOpen, setBigOHashEssayOpen] = useState(false);
  const [cssFlexShadowTailwindOpen, setCssFlexShadowTailwindOpen] = useState(false);
  const [compoundPaceRecipeOpen, setCompoundPaceRecipeOpen] = useState(false);
  const [molarVectorConstOpen, setMolarVectorConstOpen] = useState(false);
  const [gitPortsDockerOpen, setGitPortsDockerOpen] = useState(false);
  const [sizeDownloadLoanOpen, setSizeDownloadLoanOpen] = useState(false);
  const [mermaidLatexPitchOpen, setMermaidLatexPitchOpen] = useState(false);
  const [svgWaveClipEncodeOpen, setSvgWaveClipEncodeOpen] = useState(false);
  const [unitPriceVat52Open, setUnitPriceVat52Open] = useState(false);
  const [financeNpvBepOpen, setFinanceNpvBepOpen] = useState(false);
  const [semverLicenseChangelogOpen, setSemverLicenseChangelogOpen] = useState(false);
  const [wattPickerSleep90Open, setWattPickerSleep90Open] = useState(false);
  const [regressionCiSampleOpen, setRegressionCiSampleOpen] = useState(false);
  const [treeRegexShadesOpen, setTreeRegexShadesOpen] = useState(false);
  const [macroRoomSplitTzOpen, setMacroRoomSplitTzOpen] = useState(false);
  const [seriesComplexLogOpen, setSeriesComplexLogOpen] = useState(false);
  const [cssGridKeycodeSecOpen, setCssGridKeycodeSecOpen] = useState(false);
  const [motorWarrantyCycleOpen, setMotorWarrantyCycleOpen] = useState(false);
  const [diffBase64CronOpen, setDiffBase64CronOpen] = useState(false);
  const [matrixTruthCramerOpen, setMatrixTruthCramerOpen] = useState(false);
  const [rentPowerTripOpen, setRentPowerTripOpen] = useState(false);
  const [uuidSlugUrlOpen, setUuidSlugUrlOpen] = useState(false);
  const [physicsCircuitZscoreOpen, setPhysicsCircuitZscoreOpen] = useState(false);
  const [codePolyglotOpen, setCodePolyglotOpen] = useState(false);
  const [crispBorder, setCrispBorder] = useState(false);

  useEffect(() => {
    try {
      const cb = localStorage.getItem("kronoflow-crisp-border") === "on";
      setCrispBorder(cb);
      document.documentElement.dataset.crispBorder = cb ? "on" : "off";
    } catch {
      // ignore
    }
  }, []);

  const toggleCrispBorder = () => {
    setCrispBorder((prev) => {
      const next = !prev;
      try {
        safeSetItem("kronoflow-crisp-border", next ? "on" : "off");
        document.documentElement.dataset.crispBorder = next ? "on" : "off";
      } catch {
        // ignore
      }
      return next;
    });
  };
  const [uiDensity, setUiDensity] = useState<"compact" | "cozy" | "spacious">("cozy");

  useEffect(() => {
    try {
      const d = localStorage.getItem("kronoflow-ui-density");
      if (d === "compact" || d === "cozy" || d === "spacious") {
        setUiDensity(d);
        document.documentElement.dataset.uiDensity = d;
      }
    } catch {
      // ignore
    }
  }, []);

  const cycleUiDensity = () => {
    setUiDensity((cur) => {
      const next = cur === "cozy" ? "compact" : cur === "compact" ? "spacious" : "cozy";
      try {
        safeSetItem("kronoflow-ui-density", next);
        document.documentElement.dataset.uiDensity = next;
      } catch {
        // ignore
      }
      return next;
    });
  };
  const [toolbarCollapsed, setToolbarCollapsed] = useState(false);

  useEffect(() => {
    try {
      setToolbarCollapsed(localStorage.getItem("kronoflow-toolbar-collapsed") === "on");
    } catch {
      // ignore
    }
  }, []);

  const toggleToolbarCollapsed = () => {
    setToolbarCollapsed((prev) => {
      const next = !prev;
      try {
        safeSetItem("kronoflow-toolbar-collapsed", next ? "on" : "off");
      } catch {
        // ignore
      }
      return next;
    });
  };
  const [showExamPill, setShowExamPill] = useState(true);
  const [lastSyncedAt, setLastSyncedAt] = useState(() => new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }));
  const [privacyMode, setPrivacyMode] = useState(false);
  const [dndMode, setDndMode] = useState(false);
  const [fabLeft, setFabLeft] = useState(false);
  const [showHints, setShowHints] = useState(true);
  const [wideLayout, setWideLayout] = useState(false);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [displayOpen, setDisplayOpen] = useState(false);

  const handleSafeLogout = async () => {
    const hasDraft = Boolean(localStorage.getItem("kronoflow-draft-note"));
    if (hasDraft && !(await kfConfirm("Bạn đang có bản nháp Ghi chú chưa lưu. Vẫn muốn đăng xuất?"))) {
      return;
    }
    props.onLogout();
  };
  const [warmLevel, setWarmLevel] = useState(0);
  const [fontScale, setFontScale] = useState<"95%" | "100%" | "108%">("100%");
  const [bedtimeWarning, setBedtimeWarning] = useState<string | null>(null);

  const cycleFontScale = () => {
    const next: "95%" | "100%" | "108%" =
      fontScale === "100%" ? "108%" : fontScale === "108%" ? "95%" : "100%";
    setFontScale(next);
    safeSetItem("kronoflow-font-scale", next);
    document.documentElement.style.fontSize = next;
    window.dispatchEvent(new Event(FONT_SCALE_CHANGE_EVENT));
    notify(`Cỡ chữ toàn trang: ${next === "95%" ? "Gọn (95%)" : next === "108%" ? "Lớn (108%)" : "Gốc (100%)"}`);
  };

  const [upcomingClass, setUpcomingClass] = useState<{ title: string; startTime: string; location: string | null } | null>(null);

  useEffect(() => {
    const savedScale = localStorage.getItem("kronoflow-font-scale");
    if (savedScale === "95%" || savedScale === "100%" || savedScale === "108%") {
      setFontScale(savedScale);
      document.documentElement.style.fontSize = savedScale;
    }
    const checkBed = () => {
      const bed = localStorage.getItem("kronoflow-bedtime") || "23:30";
      const [bh, bm] = bed.split(":").map(Number);
      const now = new Date();
      const curM = now.getHours() * 60 + now.getMinutes();
      const bedM = (bh ?? 23) * 60 + (bm ?? 30);
      const diff = bedM - curM;
      if (diff <= 30 && diff >= -90) {
        setBedtimeWarning(`Sắp đến giờ đi ngủ (${bed}) — hãy hoàn tất phiên hiện tại và nghỉ ngơi sớm nhé!`);
      } else {
        setBedtimeWarning(null);
      }
    };
    const savedGlass = Number(localStorage.getItem("kronoflow-glass-opacity") || "96");
    if (!isNaN(savedGlass)) {
      document.documentElement.style.setProperty("--glass-opacity", String(savedGlass / 100));
    }
    checkBed();
    const bedId = setInterval(checkBed, 60000);
    return () => clearInterval(bedId);
  }, []);

  useEffect(() => {
    const checkClass = () => {
      const now = new Date();
      const dow = now.getDay() === 0 ? 7 : now.getDay();
      const nowMins = now.getHours() * 60 + now.getMinutes();
      const soon = props.slots.find((sl) => {
        if (sl.dayOfWeek !== dow) return false;
        const [h, m] = sl.startTime.split(":").map(Number);
        const startMins = (h ?? 0) * 60 + (m ?? 0);
        const diff = startMins - nowMins;
        return diff >= 0 && diff <= 15;
      });
      setUpcomingClass(soon ? { title: soon.title, startTime: soon.startTime, location: soon.location } : null);
    };
    checkClass();
    const id = setInterval(checkClass, 60000);
    return () => clearInterval(id);
  }, [props.slots]);

  useEffect(() => {
    const syncWarm = () => {
      const v = Number(localStorage.getItem("kronoflow-warm-filter") || "0");
      setWarmLevel(isNaN(v) ? 0 : v);
    };
    syncWarm();
    window.addEventListener("kronoflow-warm-change", syncWarm);
    return () => window.removeEventListener("kronoflow-warm-change", syncWarm);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("privacy-mode", privacyMode);
  }, [privacyMode]);

  const cycleWarm = () => {
    const next = warmLevel === 0 ? 20 : warmLevel === 20 ? 40 : 0;
    setWarmLevel(next);
    safeSetItem("kronoflow-warm-filter", String(next));
    window.dispatchEvent(new Event("kronoflow-warm-change"));
  };
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);
  const [confettiKey, setConfettiKey] = useState(0);
  const [focusedTaskTitle, setFocusedTaskTitle] = useState<string | null>(null);
  const [toast, setToast] = useState<{ msg: string; onUndo?: () => Promise<void> } | null>(null);

  const notify = useCallback((msg: string) => {
    setToast({ msg });
    setConfettiKey((k) => k + 1);
    setTimeout(() => setToast((cur) => (cur?.msg === msg ? null : cur)), 3000);
  }, []);

  useEffect(() => {
    let timerId: ReturnType<typeof setInterval> | null = null;
    const setupWellness = () => {
      if (timerId) clearInterval(timerId);
      const mins = Number(localStorage.getItem("kronoflow-wellness-mins") || "0");
      if (mins > 0) {
        timerId = setInterval(() => {
          if (localStorage.getItem("kronoflow-dnd") !== "on") {
            notify(`Đã qua ${mins} phút — hãy đứng dậy vươn vai và uống 1 ngụm nước nhé!`);
          }
        }, mins * 60 * 1000);
      }
    };
    setupWellness();
    window.addEventListener("kronoflow-wellness-change", setupWellness);
    return () => {
      if (timerId) clearInterval(timerId);
      window.removeEventListener("kronoflow-wellness-change", setupWellness);
    };
  }, [notify]);

  const notifyUndoable = useCallback((msg: string, onUndo: () => Promise<void>) => {
    setToast({ msg, onUndo });
    setTimeout(() => setToast((cur) => (cur?.msg === msg ? null : cur)), 5500);
  }, []);

  useEffect(() => {
    try {
      const savedPins = localStorage.getItem("kronoflow-pinned-nav");
      if (savedPins) setPinnedTabs(JSON.parse(savedPins));
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    if (
      props.user &&
      props.subjects.length === 0 &&
      props.sessions.length === 0 &&
      !localStorage.getItem("kronoflow-onboarded")
    ) {
      setOnboardingOpen(true);
    }
  }, [props.user, props.subjects.length, props.sessions.length]);

  const togglePinTab = (id: TabId) => {
    const next = pinnedTabs.includes(id)
      ? pinnedTabs.filter((x) => x !== id)
      : [...pinnedTabs, id].slice(0, 4);
    setPinnedTabs(next);
    safeSetItem("kronoflow-pinned-nav", JSON.stringify(next));
  };

  const cycleSidebar = () => {
    setSidebarMode((m) => (m === "full" ? "compact" : m === "compact" ? "hidden" : "full"));
  };

  const resetWorkspaceDisplayState = useCallback(() => {
    setFontScale(DEFAULT_APPEARANCE.fontScale);
    setUiDensity(DEFAULT_APPEARANCE.uiDensity);
    setCrispBorder(DEFAULT_APPEARANCE.crispBorder);
    setWideLayout(false);
    setWarmLevel(DEFAULT_APPEARANCE.warmLevel);
    setPrivacyMode(false);
  }, []);

  const handleResetAppearance = useCallback(() => {
    resetWorkspaceDisplayState();
    props.onApplyLocalTheme(
      DEFAULT_APPEARANCE.theme,
      DEFAULT_APPEARANCE.wallpaper,
      DEFAULT_APPEARANCE.customAccent,
      DEFAULT_APPEARANCE.fontStyle,
      DEFAULT_APPEARANCE.borderRadius
    );
  }, [props.onApplyLocalTheme, resetWorkspaceDisplayState]);

  useEffect(() => {
    const syncFontScale = () => {
      try {
        const savedScale = localStorage.getItem("kronoflow-font-scale");
        const nextScale: "95%" | "100%" | "108%" =
          savedScale === "95%" || savedScale === "108%" ? savedScale : "100%";
        setFontScale(nextScale);
        document.documentElement.style.fontSize = nextScale;
      } catch {
        // ignore
      }
    };

    const syncDisplayPrefs = () => {
      syncFontScale();
      try {
        const d = localStorage.getItem("kronoflow-ui-density");
        const nextDensity: "compact" | "cozy" | "spacious" =
          d === "compact" || d === "spacious" ? d : "cozy";
        setUiDensity(nextDensity);
        document.documentElement.dataset.uiDensity = nextDensity;

        const cb = localStorage.getItem("kronoflow-crisp-border") === "on";
        setCrispBorder(cb);
        document.documentElement.dataset.crispBorder = cb ? "on" : "off";

        const wl = localStorage.getItem("kronoflow-wide-layout") === "on";
        setWideLayout(wl);

        const wv = Number(localStorage.getItem("kronoflow-warm-filter") || "0");
        setWarmLevel(isNaN(wv) ? 0 : wv);

        const rawHidden = localStorage.getItem("kronoflow-hidden-tabs");
        setHiddenTabs(rawHidden ? JSON.parse(rawHidden) : []);
      } catch {
        // ignore
      }
    };

    window.addEventListener(FONT_SCALE_CHANGE_EVENT, syncFontScale);
    window.addEventListener("kronoflow-display-sync", syncDisplayPrefs);
    window.addEventListener(APPEARANCE_RESET_EVENT, resetWorkspaceDisplayState);
    return () => {
      window.removeEventListener(FONT_SCALE_CHANGE_EVENT, syncFontScale);
      window.removeEventListener("kronoflow-display-sync", syncDisplayPrefs);
      window.removeEventListener(APPEARANCE_RESET_EVENT, resetWorkspaceDisplayState);
    };
  }, [resetWorkspaceDisplayState]);

  useEffect(() => {
    const autoMode = localStorage.getItem("kronoflow-auto-theme") === "on";
    const hr = new Date().getHours();
    const effectiveTheme = autoMode ? (hr >= 19 || hr < 6 ? "charcoal" : "pure-white") : props.themeId;
    applyThemeToDocument(effectiveTheme, props.customAccent, props.fontStyle, props.borderRadius);
    const savedDensity = localStorage.getItem("kronoflow-density");
    document.documentElement.classList.toggle("compact-ui", savedDensity === "compact");
  }, [props.themeId, props.customAccent, props.fontStyle, props.borderRadius]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((v) => !v);
      }
      if (e.key === "Escape") {
        if (document.querySelector('[data-kf-dialog="true"]')) return;
        setCmdOpen(false);
        setDisplayOpen(false);
        setPadOpen(false);
        setQuickOpen(false);
        setHelpOpen(false);
        setAiOpen(false);
        setStandbyOpen(false);
        setDockOpen(false);
        setSpotlightOpen(false);
        setCramReportOpen(false);
        setMicroBreakOpen(false);
        setRehearsalGuardOpen(false);
        setDeadlineSimOpen(false);
        setGroupCpaOpen(false);
        setPaceBulkOpen(false);
        setEveningTableOpen(false);
        setTeamSlotOpen(false);
        setFreeGapOpen(false);
        setSavingsPassOpen(false);
        setSprintEssayOpen(false);
        setEnergyCurveOpen(false);
        setSpacedDailyOpen(false);
        setPartTimeTextOpen(false);
        setInstallmentEmailOpen(false);
        setStarPeerOpen(false);
        setBacklogStatsOpen(false);
        setRaciPaperOpen(false);
        setLogbookScoreOpen(false);
        setScholarPaletteOpen(false);
        setCreditAttendanceOpen(false);
        setFileNamerOpen(false);
        setCitationBudgetOpen(false);
        setQuizPacerOpen(false);
        setOutlineLangCvOpen(false);
        setStudyBalanceOpen(false);
        setInternSprintOpen(false);
        setDrlSevenDayOpen(false);
        setExamRoomLabOpen(false);
        setDevEnvRegexOpen(false);
        setBaseColorPassOpen(false);
        setWpmCaffeineOpen(false);
        setFinalTargetOpen(false);
        setListTocOpen(false);
        setTuitionEmailOpen(false);
        setJsonCodecOpen(false);
        setMdTableUnixOpen(false);
        setReadmeDormOpen(false);
        setGitStopwatchOpen(false);
        setDiffPxRemOpen(false);
        setCronMathOpen(false);
        setCornellAspectOpen(false);
        setSnippetFundOpen(false);
        setIeltsPercentOpen(false);
        setStatsMatrixOpen(false);
        setBmiPassphraseOpen(false);
        setTextCaseFuelOpen(false);
        setCurrencyTdeeOpen(false);
        setSqlGcdOpen(false);
        setCsvJsonZscoreOpen(false);
        setHttpUrlChmodOpen(false);
        setJwtSubnetMockOpen(false);
        setWcagGitignoreSeoOpen(false);
        setCurlEnvBitwiseOpen(false);
        setJsonTsXmlSymbolsOpen(false);
        setEvnSalaryUnitOpen(false);
        setProbAlgebraCalcOpen(false);
        setWeekly168BudgetOpen(false);
        setAiTokenYamlHashOpen(false);
        setSqlDialectJoinNormOpen(false);
        setVndWordsWorkdaysOpen(false);
        setBigOHashEssayOpen(false);
        setCssFlexShadowTailwindOpen(false);
        setCompoundPaceRecipeOpen(false);
        setMolarVectorConstOpen(false);
        setGitPortsDockerOpen(false);
        setSizeDownloadLoanOpen(false);
        setMermaidLatexPitchOpen(false);
        setSvgWaveClipEncodeOpen(false);
        setUnitPriceVat52Open(false);
        setFinanceNpvBepOpen(false);
        setSemverLicenseChangelogOpen(false);
        setWattPickerSleep90Open(false);
        setRegressionCiSampleOpen(false);
        setTreeRegexShadesOpen(false);
        setMacroRoomSplitTzOpen(false);
        setSeriesComplexLogOpen(false);
        setCssGridKeycodeSecOpen(false);
        setMotorWarrantyCycleOpen(false);
        setDiffBase64CronOpen(false);
        setMatrixTruthCramerOpen(false);
        setRentPowerTripOpen(false);
        setUuidSlugUrlOpen(false);
        setPhysicsCircuitZscoreOpen(false);
        setCodePolyglotOpen(false);
        setRubricQaOpen(false);
        setAcademicHubOpen(false);
        setWrappedDiffOpen(false);
        setMindReadOpen(false);
        setLifePinOpen(false);
        setPortalsOpen(false);
        setTechLabOpen(false);
        setPacerOpen(false);
        setProSuiteOpen(false);
        setUtilsOpen(false);
        setWhiteboardOpen(false);
        setToolkitOpen(false);
        setAllocatorOpen(false);
        setCheatOpen(false);
        setReviewOpen(false);
        setCramOpen(false);
        setOnboardingOpen(false);
      }
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.key === "/") {
        e.preventDefault();
        setCmdOpen(true);
      } else if (e.key.toLowerCase() === "n" && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        setPadOpen((v) => !v);
      } else if (e.key.toLowerCase() === "b" && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        setSidebarMode((m) => (m === "full" ? "compact" : m === "compact" ? "hidden" : "full"));
      } else if (e.key.toLowerCase() === "q" && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        setQuickOpen((v) => !v);
      } else if (e.key === "?") {
        e.preventDefault();
        setHelpOpen((v) => !v);
      } else if (e.key.toLowerCase() === "a" && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        setAiOpen((v) => !v);
      } else if (e.key.toLowerCase() === "p" && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        setPrivacyMode((v) => !v);
      } else if (e.altKey && e.key.toLowerCase() === "b") {
        e.preventDefault();
        setTab(prevTabRef.current);
      } else if (e.altKey && e.key.toLowerCase() === "h") {
        e.preventDefault();
        toggleToolbarCollapsed();
      } else if (e.altKey && e.key.toLowerCase() === "z") {
        e.preventDefault();
        setToolbarCollapsed((v) => {
          const next = !v;
          try {
            safeSetItem("kronoflow-toolbar-collapsed", next ? "on" : "off");
          } catch {
            // ignore
          }
          setSidebarMode(next ? "hidden" : "full");
          return next;
        });
      } else if (e.altKey && e.key.toLowerCase() === "t") {
        e.preventDefault();
        setDockOpen((v) => !v);
      } else if (e.altKey && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSpotlightOpen((v) => !v);
      } else if (e.altKey && e.key.toLowerCase() === "s") {
        e.preventDefault();
        setStandbyOpen((v) => !v);
      } else if (e.altKey && e.key.toLowerCase() === "c") {
        e.preventDefault();
        setCodePolyglotOpen((v) => !v);
      } else if (e.altKey && e.shiftKey && e.key.toLowerCase() === "m") {
        e.preventDefault();
        dispatchMediaCommand({ type: "toggleMute" });
      } else if (e.altKey && !e.shiftKey && e.key.toLowerCase() === "m") {
        e.preventDefault();
        setMediaOpen((v) => !v);
      } else if (e.altKey && e.key.toLowerCase() === "p") {
        e.preventDefault();
        dispatchMediaCommand({ type: "togglePlay" });
      } else if (e.altKey && e.key === "[") {
        e.preventDefault();
        dispatchMediaCommand({ type: "prev" });
      } else if (e.altKey && e.key === "]") {
        e.preventDefault();
        dispatchMediaCommand({ type: "next" });
      } else if (e.altKey && e.key.toLowerCase() === "f") {
        e.preventDefault();
        const el = document.querySelector<HTMLInputElement>(
          'main [data-active-tab="true"] input[type="text"], main input[type="text"]'
        );
        if (el) el.focus();
      } else if (e.altKey && e.key >= "1" && e.key <= "9") {
        const target = NAV_DEF[Number(e.key) - 1];
        if (target) {
          e.preventDefault();
          setTab(target.id);
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const handleExportBackup = useCallback(() => {
    const payload = {
      exportedAt: new Date().toISOString(),
      user: props.user,
      subjects: props.subjects,
      todos: props.todos,
      roadmaps: props.roadmaps,
      sessions: props.sessions,
      notes: props.notes,
      flashcards: props.flashcards,
      exams: props.exams,
      slots: props.slots,
      grades: props.grades,
      goals: props.goals,
      timeBlocks: props.timeBlocks,
      habits: props.habits,
      resources: props.resources,
      reflections: props.reflections,
      expenses: props.expenses,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `kronoflow-backup-${getLocalDateIso()}.json`;
    safeSetItem("kronoflow-last-backup", new Date().toISOString());
    a.click();
    URL.revokeObjectURL(url);
    notify("Đã tải xuống tệp sao lưu JSON!");
  }, [
    notify,
    props.exams,
    props.expenses,
    props.flashcards,
    props.goals,
    props.grades,
    props.habits,
    props.notes,
    props.reflections,
    props.resources,
    props.roadmaps,
    props.sessions,
    props.slots,
    props.subjects,
    props.timeBlocks,
    props.todos,
    props.user,
  ]);

  const todayIso = getLocalDateIso();
  const { todayFocusedMins, totalCompletedMinutes, totalStudyHours } = useMemo(() => {
    let todayMins = 0;
    let totalMins = 0;
    for (const s of props.sessions) {
      if (s.status !== "completed") continue;
      totalMins += s.actualMinutes;
      if (getLocalDateIso(new Date(s.startedAt)) === todayIso) {
        todayMins += s.actualMinutes;
      }
    }
    return {
      todayFocusedMins: todayMins,
      totalCompletedMinutes: totalMins,
      totalStudyHours: totalMins / 60,
    };
  }, [props.sessions, todayIso]);

  const headerGoalPct = useMemo(
    () =>
      Math.min(
        100,
        Math.round((todayFocusedMins / Math.max(1, props.user?.dailyGoalMinutes ?? 120)) * 100)
      ),
    [todayFocusedMins, props.user?.dailyGoalMinutes]
  );

  const overdueTodoCount = useMemo(
    () =>
      props.todos.filter(
        (td) => !td.isCompleted && td.dueDate && td.dueDate.slice(0, 10) < todayIso
      ).length,
    [props.todos, todayIso]
  );

  const dueFlashcardCount = useMemo(() => {
    const nowMs = Date.now();
    return props.flashcards.filter(
      (fc) => !fc.nextReviewAt || new Date(fc.nextReviewAt).getTime() <= nowMs
    ).length;
  }, [props.flashcards]);

  const levelInfo = useMemo(() => {
    const completedTodos = props.todos.filter((td) => td.isCompleted).length;
    const masteredCards = props.flashcards.filter((fc) => fc.mastery >= 3).length;
    return computeLevelInfo(totalCompletedMinutes, completedTodos, masteredCards);
  }, [totalCompletedMinutes, props.todos, props.flashcards]);

  const nextExamInfo = useMemo(() => {
    if (!showExamPill || props.exams.length === 0) return null;
    const nowT = Date.now();
    const nextEx = [...props.exams]
      .filter((ex) => new Date(ex.examDate).getTime() >= nowT - 86400000)
      .sort((a, b) => new Date(a.examDate).getTime() - new Date(b.examDate).getTime())[0];
    if (!nextEx) return null;
    const days = Math.max(0, Math.ceil((new Date(nextEx.examDate).getTime() - nowT) / 86400000));
    return { exam: nextEx, days };
  }, [showExamPill, props.exams]);

  const bgStyle: React.CSSProperties = useMemo(() => {
    const wpPreset = WALLPAPERS.find((w) => w.id === props.wallpaper);
    if (props.wallpaper.startsWith("http")) {
      return {
        backgroundImage: `linear-gradient(rgba(15,23,42,0.52), rgba(15,23,42,0.62)), url(${props.wallpaper})`,
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundAttachment: "fixed",
      };
    }
    if (props.wallpaper === "dots" || props.wallpaper === "grid") {
      return { backgroundImage: wpPreset?.style, backgroundSize: "22px 22px" };
    }
    return { backgroundImage: wpPreset?.style ?? "none" };
  }, [props.wallpaper]);

  const handleOpenWeeklyReview = useCallback(() => setReviewOpen(true), []);
  const handleResumeTab = useCallback((id: string) => setTab(id as TabId), [setTab]);
  const handleJumpFocus = useCallback(
    (title?: string) => {
      if (title) setFocusedTaskTitle(title);
      setTab("focus");
    },
    [setTab]
  );
  const handleClearFocusedTask = useCallback(() => setFocusedTaskTitle(null), []);
  const handleSessionSaved = useCallback(() => {
    notify("Đã lưu phiên tập trung vào PostgreSQL!");
    props.onRefresh();
  }, [notify, props.onRefresh]);
  const handleFocusTask = useCallback(
    (title: string) => {
      setFocusedTaskTitle(title);
      setTab("focus");
    },
    [setTab]
  );
  const handleOpenOnboarding = useCallback(() => setOnboardingOpen(true), []);

  return (
    <div className="relative min-h-screen lg:flex" style={bgStyle}>
      <WorkspaceTimerBridge tabTitle={t(`nav_${selectedTab}`)} />
      <TopFocusBar />
      <ConfettiBurst triggerKey={confettiKey} />
      {padOpen && <QuickScratchpad open={padOpen} onClose={() => setPadOpen(false)} onRefresh={props.onRefresh} />}
      {helpOpen && (
        <ShortcutsModal
          open={helpOpen}
          onClose={() => setHelpOpen(false)}
          onTrigger={(act) => {
            if (act === "spotlight") setSpotlightOpen(true);
            else if (act === "dock") setDockOpen(true);
            else if (act === "standby") setStandbyOpen(true);
            else if (act === "polyglot") setCodePolyglotOpen(true);
            else if (act === "media") setMediaOpen((v) => !v);
            else if (act === "mediaplay") dispatchMediaCommand({ type: "togglePlay" });
            else if (act === "mediamute") dispatchMediaCommand({ type: "toggleMute" });
            else if (act === "ai") setAiOpen(true);
            else if (act === "quick") setQuickOpen(true);
            else if (act === "pad") setPadOpen((v) => !v);
            else if (act === "toolbar") toggleToolbarCollapsed();
            else if (act === "zen") {
              setToolbarCollapsed((v) => {
                const next = !v;
                setSidebarMode(next ? "hidden" : "full");
                return next;
              });
            } else if (act === "sidebar") {
              setSidebarMode((m) => (m === "full" ? "compact" : m === "compact" ? "hidden" : "full"));
            } else if (act === "prevtab") setTab(prevTabRef.current);
            else if (act === "privacy") setPrivacyMode((v) => !v);
            else if (act === "cmd") setCmdOpen(true);
          }}
        />
      )}
      {aiOpen && (
        <AiCopilotDrawer
          open={aiOpen}
          onClose={() => setAiOpen(false)}
          onNotify={notify}
          onRefresh={props.onRefresh}
        />
      )}
      {reviewOpen && (
        <WeeklyReviewModal
          open={reviewOpen}
          onClose={() => setReviewOpen(false)}
          sessions={props.sessions}
          todos={props.todos}
          onRefresh={props.onRefresh}
          onNotify={notify}
        />
      )}
      {warmLevel > 0 && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-[70] transition-opacity duration-300"
          style={{
            backgroundColor: `rgba(255, 166, 77, ${warmLevel / 180})`,
            mixBlendMode: "multiply",
          }}
        />
      )}
      {cheatOpen && <CheatSheetModal open={cheatOpen} onClose={() => setCheatOpen(false)} />}
      {standbyOpen && <StandbyClockModal open={standbyOpen} onClose={() => setStandbyOpen(false)} exams={props.exams} />}
      {allocatorOpen && <StudyAllocatorModal open={allocatorOpen} onClose={() => setAllocatorOpen(false)} subjects={props.subjects} />}
      {toolkitOpen && <ExamToolkitModal open={toolkitOpen} onClose={() => setToolkitOpen(false)} subjects={props.subjects} notes={props.notes} mistakes={props.mistakes} exams={props.exams} />}
      {whiteboardOpen && <StudyWhiteboardModal open={whiteboardOpen} onClose={() => setWhiteboardOpen(false)} />}
      {spotlightOpen && <GlobalSpotlightModal open={spotlightOpen} onClose={() => setSpotlightOpen(false)} subjects={props.subjects} todos={props.todos} notes={props.notes} flashcards={props.flashcards} exams={props.exams} grades={props.grades} roadmaps={props.roadmaps} goals={props.goals} habits={props.habits} onJumpTab={(t) => setTab(t)} />}
      {utilsOpen && <StudentUtilitiesModal open={utilsOpen} onClose={() => setUtilsOpen(false)} subjects={props.subjects} />}
      {dockOpen && (
        <StudyDockDrawer
          open={dockOpen}
          onClose={() => setDockOpen(false)}
          onOpenSpotlight={() => setSpotlightOpen(true)}
          onOpenWhiteboard={() => setWhiteboardOpen(true)}
          onOpenAllocator={() => setAllocatorOpen(true)}
          onOpenToolkit={() => setToolkitOpen(true)}
          onOpenUtils={() => setUtilsOpen(true)}
          onOpenProSuite={() => setProSuiteOpen(true)}
          onToggleSticky={() => setStickyOpen((v) => !v)}
          onOpenStandby={() => setStandbyOpen(true)}
          onToggleMedia={() => setMediaOpen((v) => !v)}
          onOpenTechLab={() => setTechLabOpen(true)}
          onOpenPacer={() => setPacerOpen(true)}
          onOpenPortals={() => setPortalsOpen(true)}
          onOpenMindRead={() => setMindReadOpen(true)}
          onOpenLifePin={() => setLifePinOpen(true)}
          onOpenWrappedDiff={() => setWrappedDiffOpen(true)}
          onOpenAcademicHub={() => setAcademicHubOpen(true)}
          onOpenRubricQa={() => setRubricQaOpen(true)}
          onOpenCramReport={() => setCramReportOpen(true)}
          onOpenMicroBreak={() => setMicroBreakOpen(true)}
          onOpenRehearsalGuard={() => setRehearsalGuardOpen(true)}
          onOpenDeadlineSim={() => setDeadlineSimOpen(true)}
          onOpenGroupCpa={() => setGroupCpaOpen(true)}
          onOpenPaceBulk={() => setPaceBulkOpen(true)}
          onOpenEveningTable={() => setEveningTableOpen(true)}
          onOpenTeamSlot={() => setTeamSlotOpen(true)}
          onOpenFreeGap={() => setFreeGapOpen(true)}
          onOpenSavingsPass={() => setSavingsPassOpen(true)}
          onOpenSprintEssay={() => setSprintEssayOpen(true)}
          onOpenEnergyCurve={() => setEnergyCurveOpen(true)}
          onOpenSpacedDaily={() => setSpacedDailyOpen(true)}
          onOpenPartTimeText={() => setPartTimeTextOpen(true)}
          onOpenInstallmentEmail={() => setInstallmentEmailOpen(true)}
          onOpenStarPeer={() => setStarPeerOpen(true)}
          onOpenBacklogStats={() => setBacklogStatsOpen(true)}
          onOpenRaciPaper={() => setRaciPaperOpen(true)}
          onOpenLogbookScore={() => setLogbookScoreOpen(true)}
          onOpenScholarshipPalette={() => setScholarPaletteOpen(true)}
          onOpenCreditAttendance={() => setCreditAttendanceOpen(true)}
          onOpenFileNamer={() => setFileNamerOpen(true)}
          onOpenCitationBudget={() => setCitationBudgetOpen(true)}
          onOpenQuizPacer={() => setQuizPacerOpen(true)}
          onOpenOutlineLangCv={() => setOutlineLangCvOpen(true)}
          onOpenStudyBalance={() => setStudyBalanceOpen(true)}
          onOpenInternSprint={() => setInternSprintOpen(true)}
          onOpenDrlSevenDay={() => setDrlSevenDayOpen(true)}
          onOpenExamRoomLab={() => setExamRoomLabOpen(true)}
          onOpenDevEnvRegex={() => setDevEnvRegexOpen(true)}
          onOpenBaseColorPass={() => setBaseColorPassOpen(true)}
          onOpenWpmCaffeine={() => setWpmCaffeineOpen(true)}
          onOpenFinalTarget={() => setFinalTargetOpen(true)}
          onOpenListToc={() => setListTocOpen(true)}
          onOpenTuitionEmail={() => setTuitionEmailOpen(true)}
          onOpenJsonCodec={() => setJsonCodecOpen(true)}
          onOpenMdTableUnix={() => setMdTableUnixOpen(true)}
          onOpenReadmeDorm={() => setReadmeDormOpen(true)}
          onOpenGitStopwatch={() => setGitStopwatchOpen(true)}
          onOpenDiffPxRem={() => setDiffPxRemOpen(true)}
          onOpenCronMath={() => setCronMathOpen(true)}
          onOpenCornellAspect={() => setCornellAspectOpen(true)}
          onOpenSnippetFund={() => setSnippetFundOpen(true)}
          onOpenIeltsPercent={() => setIeltsPercentOpen(true)}
          onOpenStatsMatrix={() => setStatsMatrixOpen(true)}
          onOpenBmiPassphrase={() => setBmiPassphraseOpen(true)}
          onOpenTextCaseFuel={() => setTextCaseFuelOpen(true)}
          onOpenCurrencyTdee={() => setCurrencyTdeeOpen(true)}
          onOpenSqlGcd={() => setSqlGcdOpen(true)}
          onOpenCsvJsonZscore={() => setCsvJsonZscoreOpen(true)}
          onOpenHttpUrlChmod={() => setHttpUrlChmodOpen(true)}
          onOpenJwtSubnetMock={() => setJwtSubnetMockOpen(true)}
          onOpenWcagGitignoreSeo={() => setWcagGitignoreSeoOpen(true)}
          onOpenCurlEnvBitwise={() => setCurlEnvBitwiseOpen(true)}
          onOpenJsonTsXmlSymbols={() => setJsonTsXmlSymbolsOpen(true)}
          onOpenEvnSalaryUnit={() => setEvnSalaryUnitOpen(true)}
          onOpenProbAlgebraCalc={() => setProbAlgebraCalcOpen(true)}
          onOpenWeekly168Budget={() => setWeekly168BudgetOpen(true)}
          onOpenAiTokenYamlHash={() => setAiTokenYamlHashOpen(true)}
          onOpenSqlDialectJoinNorm={() => setSqlDialectJoinNormOpen(true)}
          onOpenVndWordsWorkdays={() => setVndWordsWorkdaysOpen(true)}
          onOpenBigOHashEssay={() => setBigOHashEssayOpen(true)}
          onOpenCssFlexShadowTailwind={() => setCssFlexShadowTailwindOpen(true)}
          onOpenCompoundPaceRecipe={() => setCompoundPaceRecipeOpen(true)}
          onOpenMolarVectorConst={() => setMolarVectorConstOpen(true)}
          onOpenGitPortsDocker={() => setGitPortsDockerOpen(true)}
          onOpenSizeDownloadLoan={() => setSizeDownloadLoanOpen(true)}
          onOpenMermaidLatexPitch={() => setMermaidLatexPitchOpen(true)}
          onOpenSvgWaveClipEncode={() => setSvgWaveClipEncodeOpen(true)}
          onOpenUnitPriceVatSavings52={() => setUnitPriceVat52Open(true)}
          onOpenFinanceNpvBepMargin={() => setFinanceNpvBepOpen(true)}
          onOpenSemverLicenseChangelog={() => setSemverLicenseChangelogOpen(true)}
          onOpenWattPickerSleep90={() => setWattPickerSleep90Open(true)}
          onOpenRegressionCiSampleSize={() => setRegressionCiSampleOpen(true)}
          onOpenTreeRegexShades={() => setTreeRegexShadesOpen(true)}
          onOpenMacroRoomSplitTz={() => setMacroRoomSplitTzOpen(true)}
          onOpenSeriesComplexLog={() => setSeriesComplexLogOpen(true)}
          onOpenCssGridKeycodeSec={() => setCssGridKeycodeSecOpen(true)}
          onOpenMotorWarrantyCycle={() => setMotorWarrantyCycleOpen(true)}
          onOpenDiffBase64Cron={() => setDiffBase64CronOpen(true)}
          onOpenMatrixTruthCramer={() => setMatrixTruthCramerOpen(true)}
          onOpenRentPowerTrip={() => setRentPowerTripOpen(true)}
          onOpenUuidSlugUrl={() => setUuidSlugUrlOpen(true)}
          onOpenPhysicsCircuitZscore={() => setPhysicsCircuitZscoreOpen(true)}
          onOpenCodePolyglot={() => setCodePolyglotOpen(true)}
        />
      )}
      {rubricQaOpen && (
        <RubricQaWorldModal
          open={rubricQaOpen}
          onClose={() => setRubricQaOpen(false)}
          exams={props.exams}
          subjects={props.subjects}
        />
      )}
      {scholarPaletteOpen && <ScholarshipPaletteSleepModal open={scholarPaletteOpen} onClose={() => setScholarPaletteOpen(false)} />}
      {creditAttendanceOpen && <CreditAttendanceScaleModal open={creditAttendanceOpen} onClose={() => setCreditAttendanceOpen(false)} grades={props.grades} />}
      {fileNamerOpen && <FileNamerVideoSpeedModal open={fileNamerOpen} onClose={() => setFileNamerOpen(false)} />}
      {citationBudgetOpen && <CitationOutlineBudgetModal open={citationBudgetOpen} onClose={() => setCitationBudgetOpen(false)} />}
      {quizPacerOpen && <QuizPacerSlideDensityModal open={quizPacerOpen} onClose={() => setQuizPacerOpen(false)} />}
      {outlineLangCvOpen && <OutlineLangCvModal open={outlineLangCvOpen} onClose={() => setOutlineLangCvOpen(false)} />}
      {studyBalanceOpen && <StudyBalanceHabitMathModal open={studyBalanceOpen} onClose={() => setStudyBalanceOpen(false)} />}
      {internSprintOpen && <InternSprintWordLimitModal open={internSprintOpen} onClose={() => setInternSprintOpen(false)} />}
      {drlSevenDayOpen && <DrlExamSevenDayMsgModal open={drlSevenDayOpen} onClose={() => setDrlSevenDayOpen(false)} />}
      {examRoomLabOpen && <ExamRoomLabErrorFormulaModal open={examRoomLabOpen} onClose={() => setExamRoomLabOpen(false)} />}
      {devEnvRegexOpen && <DevEnvMediaRegexModal open={devEnvRegexOpen} onClose={() => setDevEnvRegexOpen(false)} />}
      {baseColorPassOpen && <BaseColorPassTechModal open={baseColorPassOpen} onClose={() => setBaseColorPassOpen(false)} />}
      {wpmCaffeineOpen && <WpmCaffeineBreakModal open={wpmCaffeineOpen} onClose={() => setWpmCaffeineOpen(false)} />}
      {finalTargetOpen && <FinalExamTargetChainModal open={finalTargetOpen} onClose={() => setFinalTargetOpen(false)} />}
      {listTocOpen && <ListDedupeTocDifficultyModal open={listTocOpen} onClose={() => setListTocOpen(false)} />}
      {tuitionEmailOpen && <TuitionInternEmailBioModal open={tuitionEmailOpen} onClose={() => setTuitionEmailOpen(false)} />}
      {jsonCodecOpen && <JsonBase64UuidSlugModal open={jsonCodecOpen} onClose={() => setJsonCodecOpen(false)} />}
      {mdTableUnixOpen && <MarkdownTableUnixLogicModal open={mdTableUnixOpen} onClose={() => setMdTableUnixOpen(false)} />}
      {readmeDormOpen && <ReadmeDormCreditLoadModal open={readmeDormOpen} onClose={() => setReadmeDormOpen(false)} />}
      {gitStopwatchOpen && <GitCommitStopwatchDiscountModal open={gitStopwatchOpen} onClose={() => setGitStopwatchOpen(false)} />}
      {diffPxRemOpen && <DiffPxRemCombinatoricsModal open={diffPxRemOpen} onClose={() => setDiffPxRemOpen(false)} />}
      {cronMathOpen && <CronMathDateFormatModal open={cronMathOpen} onClose={() => setCronMathOpen(false)} />}
      {cornellAspectOpen && <CornellDateDiffAspectModal open={cornellAspectOpen} onClose={() => setCornellAspectOpen(false)} />}
      {snippetFundOpen && <SnippetVaultReadClubFundModal open={snippetFundOpen} onClose={() => setSnippetFundOpen(false)} />}
      {ieltsPercentOpen && <IeltsHotkeysPercentModal open={ieltsPercentOpen} onClose={() => setIeltsPercentOpen(false)} />}
      {statsMatrixOpen && <StatsMatrixUnitScienceModal open={statsMatrixOpen} onClose={() => setStatsMatrixOpen(false)} />}
      {bmiPassphraseOpen && <BmiSavingsPassphraseModal open={bmiPassphraseOpen} onClose={() => setBmiPassphraseOpen(false)} />}
      {textCaseFuelOpen && <TextCaseFuelInstallmentModal open={textCaseFuelOpen} onClose={() => setTextCaseFuelOpen(false)} />}
      {currencyTdeeOpen && <CurrencyTdeeGeometryModal open={currencyTdeeOpen} onClose={() => setCurrencyTdeeOpen(false)} />}
      {sqlGcdOpen && <SqlCrudGcdRomanModal open={sqlGcdOpen} onClose={() => setSqlGcdOpen(false)} />}
      {csvJsonZscoreOpen && <CsvJsonZscoreMicSplitModal open={csvJsonZscoreOpen} onClose={() => setCsvJsonZscoreOpen(false)} />}
      {httpUrlChmodOpen && <HttpUrlChmodModal open={httpUrlChmodOpen} onClose={() => setHttpUrlChmodOpen(false)} />}
      {jwtSubnetMockOpen && <JwtSubnetMockModal open={jwtSubnetMockOpen} onClose={() => setJwtSubnetMockOpen(false)} />}
      {wcagGitignoreSeoOpen && <WcagGitignoreSeoModal open={wcagGitignoreSeoOpen} onClose={() => setWcagGitignoreSeoOpen(false)} />}
      {curlEnvBitwiseOpen && <CurlEnvBitwiseModal open={curlEnvBitwiseOpen} onClose={() => setCurlEnvBitwiseOpen(false)} />}
      {jsonTsXmlSymbolsOpen && <JsonTsXmlSymbolsModal open={jsonTsXmlSymbolsOpen} onClose={() => setJsonTsXmlSymbolsOpen(false)} />}
      {evnSalaryUnitOpen && <EvnSalaryUnitModal open={evnSalaryUnitOpen} onClose={() => setEvnSalaryUnitOpen(false)} />}
      {probAlgebraCalcOpen && <ProbAlgebraCalcModal open={probAlgebraCalcOpen} onClose={() => setProbAlgebraCalcOpen(false)} />}
      {weekly168BudgetOpen && <Weekly168BudgetCountdownModal open={weekly168BudgetOpen} onClose={() => setWeekly168BudgetOpen(false)} />}
      {aiTokenYamlHashOpen && <AiTokenYamlHashModal open={aiTokenYamlHashOpen} onClose={() => setAiTokenYamlHashOpen(false)} />}
      {sqlDialectJoinNormOpen && <SqlDialectJoinNormModal open={sqlDialectJoinNormOpen} onClose={() => setSqlDialectJoinNormOpen(false)} />}
      {vndWordsWorkdaysOpen && <VndWordsWorkdaysAgeModal open={vndWordsWorkdaysOpen} onClose={() => setVndWordsWorkdaysOpen(false)} />}
      {bigOHashEssayOpen && <BigOHashEssayModal open={bigOHashEssayOpen} onClose={() => setBigOHashEssayOpen(false)} />}
      {cssFlexShadowTailwindOpen && <CssFlexShadowTailwindModal open={cssFlexShadowTailwindOpen} onClose={() => setCssFlexShadowTailwindOpen(false)} />}
      {compoundPaceRecipeOpen && <CompoundPaceRecipeModal open={compoundPaceRecipeOpen} onClose={() => setCompoundPaceRecipeOpen(false)} />}
      {molarVectorConstOpen && <MolarVectorConstModal open={molarVectorConstOpen} onClose={() => setMolarVectorConstOpen(false)} />}
      {gitPortsDockerOpen && <GitPortsDockerModal open={gitPortsDockerOpen} onClose={() => setGitPortsDockerOpen(false)} />}
      {sizeDownloadLoanOpen && <SizeDownloadLoanModal open={sizeDownloadLoanOpen} onClose={() => setSizeDownloadLoanOpen(false)} />}
      {mermaidLatexPitchOpen && <MermaidLatexPitchModal open={mermaidLatexPitchOpen} onClose={() => setMermaidLatexPitchOpen(false)} />}
      {svgWaveClipEncodeOpen && <SvgWaveClipEncodeModal open={svgWaveClipEncodeOpen} onClose={() => setSvgWaveClipEncodeOpen(false)} />}
      {unitPriceVat52Open && <UnitPriceVatSavings52Modal open={unitPriceVat52Open} onClose={() => setUnitPriceVat52Open(false)} />}
      {financeNpvBepOpen && <FinanceNpvBepMarginModal open={financeNpvBepOpen} onClose={() => setFinanceNpvBepOpen(false)} />}
      {semverLicenseChangelogOpen && <SemverLicenseChangelogModal open={semverLicenseChangelogOpen} onClose={() => setSemverLicenseChangelogOpen(false)} />}
      {wattPickerSleep90Open && <WattPickerSleepCycleModal open={wattPickerSleep90Open} onClose={() => setWattPickerSleep90Open(false)} />}
      {regressionCiSampleOpen && <RegressionCiSampleSizeModal open={regressionCiSampleOpen} onClose={() => setRegressionCiSampleOpen(false)} />}
      {treeRegexShadesOpen && <TreeRegexShadesModal open={treeRegexShadesOpen} onClose={() => setTreeRegexShadesOpen(false)} />}
      {macroRoomSplitTzOpen && <MacroRoomSplitTimezoneModal open={macroRoomSplitTzOpen} onClose={() => setMacroRoomSplitTzOpen(false)} />}
      {seriesComplexLogOpen && <SeriesComplexLogModal open={seriesComplexLogOpen} onClose={() => setSeriesComplexLogOpen(false)} />}
      {cssGridKeycodeSecOpen && <CssGridKeycodeSecModal open={cssGridKeycodeSecOpen} onClose={() => setCssGridKeycodeSecOpen(false)} />}
      {motorWarrantyCycleOpen && <MotorWarrantyCycleModal open={motorWarrantyCycleOpen} onClose={() => setMotorWarrantyCycleOpen(false)} />}
      {diffBase64CronOpen && <DiffBase64CronModal open={diffBase64CronOpen} onClose={() => setDiffBase64CronOpen(false)} />}
      {matrixTruthCramerOpen && <MatrixTruthCramerModal open={matrixTruthCramerOpen} onClose={() => setMatrixTruthCramerOpen(false)} />}
      {rentPowerTripOpen && <RentPowerTripModal open={rentPowerTripOpen} onClose={() => setRentPowerTripOpen(false)} />}
      {uuidSlugUrlOpen && <UuidSlugUrlModal open={uuidSlugUrlOpen} onClose={() => setUuidSlugUrlOpen(false)} />}
      {physicsCircuitZscoreOpen && <PhysicsCircuitZscoreModal open={physicsCircuitZscoreOpen} onClose={() => setPhysicsCircuitZscoreOpen(false)} />}
      {codePolyglotOpen && <CodePolyglotModal open={codePolyglotOpen} onClose={() => setCodePolyglotOpen(false)} />}
      {logbookScoreOpen && (
        <LogbookScorecardTimezoneModal
          open={logbookScoreOpen}
          onClose={() => setLogbookScoreOpen(false)}
          sessions={props.sessions}
          todos={props.todos}
          habits={props.habits}
          flashcards={props.flashcards}
        />
      )}
      {raciPaperOpen && (
        <RaciPaperPrintModal
          open={raciPaperOpen}
          onClose={() => setRaciPaperOpen(false)}
          onRefresh={props.onRefresh}
        />
      )}
      {backlogStatsOpen && <BacklogStatsPitchModal open={backlogStatsOpen} onClose={() => setBacklogStatsOpen(false)} />}
      {starPeerOpen && <StarPeerUrlCleanerModal open={starPeerOpen} onClose={() => setStarPeerOpen(false)} />}
      {installmentEmailOpen && (
        <InstallmentEmailLangModal
          open={installmentEmailOpen}
          onClose={() => setInstallmentEmailOpen(false)}
          userName={props.user?.name ?? "KronoFlow"}
        />
      )}
      {partTimeTextOpen && <PartTimeExamTextModal open={partTimeTextOpen} onClose={() => setPartTimeTextOpen(false)} />}
      {spacedDailyOpen && <SpacedDailyShortcutModal open={spacedDailyOpen} onClose={() => setSpacedDailyOpen(false)} />}
      {energyCurveOpen && <EnergyCurvePackingModal open={energyCurveOpen} onClose={() => setEnergyCurveOpen(false)} />}
      {sprintEssayOpen && <SprintEssaySettlementModal open={sprintEssayOpen} onClose={() => setSprintEssayOpen(false)} />}
      {savingsPassOpen && <SavingsPassSubmitModal open={savingsPassOpen} onClose={() => setSavingsPassOpen(false)} />}
      {freeGapOpen && (
        <FreeGapFeynmanHydrationModal
          open={freeGapOpen}
          onClose={() => setFreeGapOpen(false)}
          slots={props.slots}
          onRefresh={props.onRefresh}
        />
      )}
      {teamSlotOpen && <TeamSlotReadinessUnitModal open={teamSlotOpen} onClose={() => setTeamSlotOpen(false)} />}
      {eveningTableOpen && <EveningCountdownTableModal open={eveningTableOpen} onClose={() => setEveningTableOpen(false)} />}
      {paceBulkOpen && (
        <PaceBulkDecisionModal
          open={paceBulkOpen}
          onClose={() => setPaceBulkOpen(false)}
          subjects={props.subjects}
          onRefresh={props.onRefresh}
        />
      )}
      {groupCpaOpen && <GroupCpaSnippetModal open={groupCpaOpen} onClose={() => setGroupCpaOpen(false)} />}
      {deadlineSimOpen && (
        <DeadlineRadarExamSimModal
          open={deadlineSimOpen}
          onClose={() => setDeadlineSimOpen(false)}
          subjects={props.subjects}
          todos={props.todos}
          exams={props.exams}
          goals={props.goals}
        />
      )}
      {rehearsalGuardOpen && (
        <PresentationPassGuardModal
          open={rehearsalGuardOpen}
          onClose={() => setRehearsalGuardOpen(false)}
          onRefresh={props.onRefresh}
        />
      )}
      {microBreakOpen && (
        <MicroBreakExamMilestonesModal
          open={microBreakOpen}
          onClose={() => setMicroBreakOpen(false)}
          exams={props.exams}
          notes={props.notes}
        />
      )}
      {cramReportOpen && (
        <CramTimeBlockReportModal
          open={cramReportOpen}
          onClose={() => setCramReportOpen(false)}
          userName={props.user?.name ?? "KronoFlow"}
          subjects={props.subjects}
          flashcards={props.flashcards}
          mistakes={props.mistakes}
          sessions={props.sessions}
          todos={props.todos}
          grades={props.grades}
        />
      )}
      <GlobalToastBridge />
      <GlobalDialogBridge />
      {academicHubOpen && (
        <AcademicLifeHubModal
          open={academicHubOpen}
          onClose={() => setAcademicHubOpen(false)}
          userName={props.user?.name ?? "KronoFlow"}
          subjects={props.subjects}
          sessions={props.sessions}
          grades={props.grades}
          expenses={props.expenses}
        />
      )}
      {wrappedDiffOpen && (
        <WrappedDiffRotationModal
          open={wrappedDiffOpen}
          onClose={() => setWrappedDiffOpen(false)}
          userName={props.user?.name ?? "KronoFlow"}
          sessions={props.sessions}
          subjects={props.subjects}
          grades={props.grades}
          todos={props.todos}
          flashcardCount={props.flashcards.length}
        />
      )}
      {mindReadOpen && <MindReadVocabModal open={mindReadOpen} onClose={() => setMindReadOpen(false)} onRefresh={props.onRefresh} />}
      {lifePinOpen && <LifeBalancePinModal open={lifePinOpen} onClose={() => setLifePinOpen(false)} />}
      {portalsOpen && (
        <QuickPortalAndDailyModal
          open={portalsOpen}
          onClose={() => setPortalsOpen(false)}
          todos={props.todos}
          notes={props.notes}
          sessions={props.sessions}
          exams={props.exams}
        />
      )}
      {techLabOpen && <TechFinanceLabModal open={techLabOpen} onClose={() => setTechLabOpen(false)} />}
      {pacerOpen && <ExamPacerMeetingModal open={pacerOpen} onClose={() => setPacerOpen(false)} />}
      {stickyOpen && <StickyNotesOverlay open={stickyOpen} onClose={() => setStickyOpen(false)} />}
      {proSuiteOpen && (
        <ProStudySuiteModal
          open={proSuiteOpen}
          onClose={() => setProSuiteOpen(false)}
          userName={props.user?.name ?? "KronoFlow"}
          todos={props.todos}
          grades={props.grades}
          sessions={props.sessions}
          flashcardCount={props.flashcards.length}
        />
      )}
      <MediaPlayerWidget open={mediaOpen} onToggleOpen={() => setMediaOpen((v) => !v)} />
      {cramOpen && (
        <LastMinuteCramModal
          open={cramOpen}
          notes={props.notes}
          mistakes={props.mistakes}
          onClose={() => setCramOpen(false)}
        />
      )}
      {onboardingOpen && (
        <OnboardingModal
          open={onboardingOpen}
          onClose={() => setOnboardingOpen(false)}
          onApplyTheme={(th) =>
            props.onApplyLocalTheme(th, props.wallpaper, props.customAccent, props.fontStyle, props.borderRadius)
          }
          onRefresh={props.onRefresh}
          onNotify={notify}
        />
      )}
      {quickOpen && (
        <QuickCaptureModal
          open={quickOpen}
          onClose={() => setQuickOpen(false)}
          onSuccess={(m) => {
            notify(m);
            props.onRefresh();
          }}
        />
      )}
      <div className={cn(
          "no-print fixed bottom-24 z-40 flex flex-col gap-2.5 lg:bottom-7",
          fabLeft ? "left-4 lg:left-7" : "right-4 lg:right-7"
        )}>
        {showScrollTop && (
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            title="Lên đầu trang"
            className="flex h-10 w-10 items-center justify-center self-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] shadow-md hover:border-[var(--accent)] hover:text-[var(--accent)]"
          >
            <ArrowUp className="h-4 w-4" />
          </button>
        )}
        <button
          type="button"
          onClick={() => setAiOpen(true)}
          title="Trợ lý AI Copilot (Phím A)"
          className="btn-primary flex h-12 w-12 items-center justify-center rounded-full shadow-xl"
        >
          <Bot className="h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={() => setQuickOpen(true)}
          title="Thêm nhanh (Phím Q)"
          className="flex h-12 w-12 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-lg hover:border-[var(--accent)] hover:text-[var(--accent)]"
        >
          <Plus className="h-5 w-5" />
        </button>
      </div>

      {/* SIDEBAR 3 CHẾ ĐỘ: Đầy đủ (256px) -> Thu gọn icon (64px) -> Ẩn hoàn toàn (0px) */}
      <aside
        className={cn(
          "hidden shrink-0 flex-col justify-between bg-[var(--bg-surface)] transition-all duration-300 ease-out lg:flex",
          sidebarMode === "full"
            ? "w-64 border-r border-[var(--border-subtle)] p-4 opacity-100"
            : sidebarMode === "compact"
            ? "w-16 border-r border-[var(--border-subtle)] px-2 py-4 opacity-100 items-center"
            : "pointer-events-none w-0 overflow-hidden border-r-0 p-0 opacity-0"
        )}
      >
        <div className={sidebarMode === "full" ? "w-56" : "w-full"}>
          <div
            className={cn(
              "flex items-center py-1",
              sidebarMode === "full" ? "gap-3 px-1.5" : "justify-center"
            )}
          >
            <img
              src="/logo.png"
              alt="KronoFlow Logo"
              className="h-9 w-9 shrink-0 rounded-xl border border-[var(--border-subtle)] bg-white object-contain p-0.5 shadow-sm"
            />
            {sidebarMode === "full" && (
              <h1 className="text-lg font-semibold tracking-tight text-[var(--text-primary)]">
                KronoFlow
              </h1>
            )}
          </div>

          <nav className="mt-5 space-y-4">
            {sidebarMode === "full" && pinnedTabs.length > 0 && (
              <div>
                <div className="mb-1 flex items-center gap-1 px-3 text-[10px] font-semibold uppercase tracking-wider text-amber-500">
                  <Pin className="h-3 w-3" /> Đã ghim
                </div>
                <div className="space-y-0.5">
                  {pinnedTabs.map((pid) => {
                    const item = NAV_BY_ID[pid];
                    if (!item) return null;
                    const Icon = item.icon;
                    return (
                      <button
                        key={`pin-${item.id}`}
                        type="button"
                        onClick={() => setTab(item.id)}
                        onMouseEnter={() => prefetchTabChunk(item.id)}
                        onFocus={() => prefetchTabChunk(item.id)}
                        className={cn(
                          "flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-[13px] font-medium",
                          selectedTab === item.id
                            ? "border-l-[3px] border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)] shadow-sm"
                            : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                        )}
                      >
                        <Icon className="h-4 w-4 shrink-0" />
                        <span className="truncate">{t(`nav_${item.id}`)}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {NAV_GROUPS.map((grp) => (
              <div key={grp.titleEn}>
                {sidebarMode === "full" && (
                  <button
                    type="button"
                    onClick={() =>
                      setCollapsedGroups((prev) =>
                        prev.includes(grp.titleEn)
                          ? prev.filter((x) => x !== grp.titleEn)
                          : [...prev, grp.titleEn]
                      )
                    }
                    className="mb-1 flex w-full items-center justify-between px-3 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  >
                    <span>{lang === "vi" ? grp.titleVi : grp.titleEn}</span>
                    {collapsedGroups.includes(grp.titleEn) ? (
                      <ChevronRight className="h-3 w-3" />
                    ) : (
                      <ChevronDown className="h-3 w-3" />
                    )}
                  </button>
                )}
                {!(sidebarMode === "full" && collapsedGroups.includes(grp.titleEn)) && (
                <div className="space-y-0.5">
                  {grp.ids.map((id) => {
                    if (hiddenTabs.includes(id)) return null;
                    const item = NAV_BY_ID[id];
                    if (!item) return null;
                    const Icon = item.icon;
                    const isPinned = pinnedTabs.includes(item.id);
                    return (
                      <div key={item.id} className="group flex items-center">
                        <button
                          type="button"
                          onClick={() => setTab(item.id)}
                          onMouseEnter={() => prefetchTabChunk(item.id)}
                          onFocus={() => prefetchTabChunk(item.id)}
                          title={t(`nav_${item.id}`)}
                          className={cn(
                            "flex flex-1 items-center rounded-xl text-left text-[13px] font-medium",
                            sidebarMode === "full" ? "gap-2.5 px-3 py-2" : "justify-center p-2.5",
                            selectedTab === item.id
                              ? "border-l-[3px] border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)] shadow-sm"
                              : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                          )}
                        >
                          <Icon className="h-4 w-4 shrink-0" />
                          {sidebarMode === "full" && (
                            <span className="flex flex-1 items-center justify-between gap-1 truncate">
                              <span className="truncate">{t(`nav_${item.id}`)}</span>
                              {item.id === "planner" && overdueTodoCount > 0 && (
                                <span className="rounded-full bg-rose-500/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-rose-500">
                                  {overdueTodoCount}
                                </span>
                              )}
                              {item.id === "knowledge" && dueFlashcardCount > 0 && (
                                <span className="rounded-full bg-[var(--accent-soft)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--accent)]">
                                  {dueFlashcardCount}
                                </span>
                              )}
                            </span>
                          )}
                        </button>
                        {sidebarMode === "full" && (
                          <button
                            type="button"
                            onClick={() => togglePinTab(item.id)}
                            title={isPinned ? "Bỏ ghim" : "Ghim lên đầu"}
                            className={cn(
                              "ml-0.5 rounded-lg p-1 text-[var(--text-muted)] transition-opacity hover:text-amber-500",
                              isPinned ? "opacity-100 text-amber-500" : "opacity-0 group-hover:opacity-100"
                            )}
                          >
                            <Pin className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
                )}
              </div>
            ))}
          </nav>
        </div>

        <div className={cn("border-t border-[var(--border-subtle)] pt-3", sidebarMode === "full" ? "w-56" : "w-full")}>
          {sidebarMode === "full" && (
            <div
              className="mb-3 px-1"
              title={`Cấp ${levelInfo.level} · ${levelInfo.rank} (${levelInfo.xp} XP tổng) — Tiến độ lên Cấp ${levelInfo.level + 1}`}
            >
              <div className="flex items-center justify-between text-[10px] text-[var(--text-muted)]">
                <span className="font-semibold text-[var(--text-secondary)]">
                  Cấp {levelInfo.level} · {levelInfo.rank}
                </span>
                <span className="font-mono">
                  {levelInfo.currentLevelXp}/{levelInfo.nextLevelXp} XP
                </span>
              </div>
              <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
                <div className="h-full rounded-full bg-[var(--accent)] transition-all" style={{ width: `${levelInfo.pct}%` }} />
              </div>
            </div>
          )}
          <div className={cn("flex items-center text-xs text-[var(--text-muted)]", sidebarMode === "full" ? "justify-between px-1" : "flex-col gap-2")}>
            <span className="flex items-center gap-1.5" title={props.dbStatus === "connected" ? "PostgreSQL" : "Offline"}>
              <Database
                className={cn(
                  "h-3.5 w-3.5",
                  props.dbStatus === "connected" ? "text-emerald-500" : "text-rose-500"
                )}
              />
              {sidebarMode === "full" && (props.dbStatus === "connected" ? `PG · ${lastSyncedAt}` : "Offline")}
              {sidebarMode === "full" && (
                <button
                  type="button"
                  onClick={() => {
                    props.onRefresh();
                    setLastSyncedAt(new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }));
                    notify("Đã đồng bộ dữ liệu mới nhất từ PostgreSQL!");
                  }}
                  title="Tải lại dữ liệu từ PostgreSQL"
                  className="ml-1 rounded p-0.5 text-[var(--text-muted)] hover:text-[var(--accent)]"
                >
                  <RefreshCw className="h-3 w-3" />
                </button>
              )}
            </span>
            <button
              type="button"
              onClick={handleSafeLogout}
              title={t("logout")}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-rose-500"
            >
              <LogOut className="h-3.5 w-3.5" />
              {sidebarMode === "full" && t("logout")}
            </button>
          </div>
        </div>
      </aside>

      <div className="min-w-0 flex-1 pb-24 lg:pb-10">
        <header className="sticky top-0 z-20 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/92 px-4 py-2.5 backdrop-blur-md sm:px-8">
          {/* TẦNG 1: THANH CHÍNH CỐ ĐỊNH, GỌN GÀNG & CÂN ĐỐI */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={cycleSidebar}
                title="Đổi chế độ thanh bên: Đầy đủ → Thu gọn Icon → Ẩn (Phím B)"
                className="hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2 text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)] lg:inline-flex"
              >
                {sidebarMode === "hidden" ? (
                  <PanelLeftOpen className="h-4 w-4" />
                ) : (
                  <PanelLeftClose className="h-4 w-4" />
                )}
              </button>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className="truncate text-base font-semibold text-[var(--text-primary)]">
                    {t(`nav_${selectedTab}`)}
                  </h2>
                  <span
                    title={props.dbStatus === "connected" ? `Đã đồng bộ PostgreSQL (${lastSyncedAt})` : "Đang ngoại tuyến"}
                    className={cn(
                      "h-2 w-2 shrink-0 rounded-full",
                      props.dbStatus === "connected" ? "bg-emerald-500" : "bg-amber-500 animate-pulse"
                    )}
                  />
                </div>
                <p className="truncate text-xs text-[var(--text-muted)]">{t(`nav_${selectedTab}_desc`)}</p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              {selectedTab !== "focus" && <MiniTimerBadge onOpenFocus={() => setTab("focus")} />}
              <button
                type="button"
                onClick={() => setSpotlightOpen(true)}
                title="Tìm kiếm toàn cục (Alt+K)"
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2 text-[var(--text-secondary)] transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
              >
                <Search className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setDockOpen(true)}
                title="Kho Công cụ Học tập (Alt+T)"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-2.5 py-1.5 text-xs font-semibold text-[var(--accent)] transition hover:opacity-90"
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Công cụ</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const nextTheme = isDarkTheme(props.themeId) ? "pure-white" : "true-black";
                  safeSetItem("kronoflow-auto-theme", "off");
                  props.onApplyLocalTheme(
                    nextTheme,
                    props.wallpaper,
                    props.customAccent,
                    props.fontStyle,
                    props.borderRadius
                  );
                  fetch("/api/user", {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ theme: nextTheme }),
                  }).catch(() => {});
                }}
                title="Chuyển nhanh Giao diện Sáng / Tối 1 chạm"
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2 text-[var(--text-secondary)] transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
              >
                <Moon className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={toggleToolbarCollapsed}
                title={toolbarCollapsed ? "Mở rộng thanh tiện ích (Alt+H)" : "Thu gọn thanh tiện ích lên trên (Alt+H)"}
                className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
              >
                <ChevronUp
                  className={cn(
                    "h-4 w-4 transition-transform duration-300 ease-out",
                    toolbarCollapsed ? "rotate-180" : "rotate-0"
                  )}
                />
                <span className="hidden md:inline">{toolbarCollapsed ? "Mở rộng" : "Thu gọn"}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const next = !toolbarCollapsed;
                  setToolbarCollapsed(next);
                  try {
                    safeSetItem("kronoflow-toolbar-collapsed", next ? "on" : "off");
                  } catch {
                    // ignore
                  }
                  setSidebarMode(next ? "hidden" : "full");
                }}
                title="Chế độ Siêu Tối giản: thu gọn cả Sidebar & Header (Alt+Z)"
                className="hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2 text-[var(--text-secondary)] transition hover:border-[var(--accent)] hover:text-[var(--accent)] lg:inline-flex"
              >
                <Maximize2 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setTab("settings")}
                onMouseEnter={() => prefetchTabChunk("settings")}
                onFocus={() => prefetchTabChunk("settings")}
                title={props.user?.name ?? "Hồ sơ & Cài đặt"}
                className="h-8 w-8 overflow-hidden rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] transition hover:border-[var(--accent)]"
              >
                {props.user?.avatarUrl ? (
                  <img src={props.user.avatarUrl} alt="Avatar" className="h-full w-full object-cover" />
                ) : (
                  <span className="text-[11px] font-semibold text-[var(--accent)]">
                    {(props.user?.name ?? "KF").slice(0, 2).toUpperCase()}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={handleSafeLogout}
                className="rounded-xl border border-[var(--border-subtle)] p-2 text-[var(--text-secondary)] hover:text-rose-500 lg:hidden"
                title={t("logout")}
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* TẦNG 2: THANH TIỆN ÍCH PHỤ CHIA 3 CỤM — TRƯỢT LÊN NHẸ NHÀNG & MỜ DẦN KHI THU GỌN */}
          <div
            className={cn(
              "grid transition-all duration-300 ease-out",
              toolbarCollapsed
                ? "pointer-events-none grid-rows-[0fr] -translate-y-2 opacity-0"
                : "grid-rows-[1fr] translate-y-0 opacity-100"
            )}
          >
            <div className={toolbarCollapsed ? "overflow-hidden" : "overflow-visible"}>
              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)]/70 pt-2.5">
                {/* CỤM 1: HỌC NHANH */}
                <div className="flex flex-wrap items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 p-1">
                  <button
                    type="button"
                    onClick={() => setPadOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs text-[var(--text-secondary)] transition hover:bg-[var(--bg-surface)] hover:text-[var(--accent)]"
                  >
                    <NotebookPen className="h-3.5 w-3.5" />
                    <span>Nháp</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setCheatOpen(true)}
                    title="Kho công thức & đoạn mã tra nhanh"
                    className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs text-[var(--text-secondary)] transition hover:bg-[var(--bg-surface)] hover:text-[var(--accent)]"
                  >
                    <Code2 className="h-3.5 w-3.5" />
                    <span>Công thức</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setCodePolyglotOpen(true)}
                    title="Polyglot Lab: C++ · C# · Python · TypeScript"
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-[var(--text-secondary)] transition hover:bg-[var(--bg-surface)] hover:text-[var(--accent)]"
                  >
                    <Terminal className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">C++/C#/Py</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setCramOpen(true)}
                    title="Chế độ Ôn gấp trước giờ thi 15 phút"
                    className="inline-flex items-center gap-1 rounded-lg bg-amber-500/10 px-2 py-1 text-xs font-medium text-amber-700 transition hover:bg-amber-500/20 dark:text-amber-300"
                  >
                    <Flame className="h-3.5 w-3.5" />
                    <span>Ôn gấp 15p</span>
                  </button>
                  {nextExamInfo && (
                    <button
                      type="button"
                      onClick={() => setTab("dashboard")}
                      onContextMenu={(e) => {
                        e.preventDefault();
                        setShowExamPill(false);
                      }}
                      title={`${nextExamInfo.exam.title} (${nextExamInfo.exam.examDate.slice(0, 10)}) — Nhấp phải để ẩn`}
                      className="inline-flex items-center gap-1 rounded-lg bg-rose-500/10 px-2 py-1 text-[11px] font-medium text-rose-600 transition hover:bg-rose-500/20 dark:text-rose-400"
                    >
                      <span className="max-w-[110px] truncate">{nextExamInfo.exam.title}</span>
                      <span className="font-mono font-bold">· {nextExamInfo.days === 0 ? "Hôm nay" : `${nextExamInfo.days}d`}</span>
                    </button>
                  )}
                </div>

                {/* CỤM 2: TIỆN ÍCH & HIỂN THỊ GỌN */}
                <div className="flex flex-wrap items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 p-1">
                  <button
                    type="button"
                    onClick={() => setMediaOpen((v) => !v)}
                    title={
                      mediaState.title
                        ? `Nhạc (${mediaState.title}) · Alt+M`
                        : "Trình phát Nhạc tập trung (YouTube/TikTok/FB/IG & tệp máy tính)"
                    }
                    className={cn(
                      "inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs transition",
                      mediaOpen || mediaState.active
                        ? "bg-[var(--accent-soft)] font-medium text-[var(--accent)]"
                        : "text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--accent)]"
                    )}
                  >
                    <Music2 className={cn("h-3.5 w-3.5", mediaState.playing && !mediaState.muted && "animate-pulse")} />
                    <span className="hidden sm:inline">Nhạc</span>
                  </button>
                  {mediaState.active && (
                    <div className="flex items-center gap-0.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1 py-0.5">
                      <button
                        type="button"
                        onClick={() => dispatchMediaCommand({ type: "prev" })}
                        disabled={!mediaState.canPrevNext}
                        title="Bài trước"
                        className="rounded p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--accent)] disabled:opacity-35"
                      >
                        <SkipBack className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => dispatchMediaCommand({ type: "seek", deltaSeconds: -10 })}
                        disabled={!mediaState.canSeek}
                        title="Tua lại 10s"
                        className="rounded p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--accent)] disabled:opacity-35"
                      >
                        <RotateCcw className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => dispatchMediaCommand({ type: "togglePlay" })}
                        title={mediaState.playing ? "Tạm dừng nhạc" : "Phát tiếp nhạc"}
                        className="rounded bg-[var(--accent)] p-1 text-white hover:opacity-90"
                      >
                        {mediaState.playing ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => dispatchMediaCommand({ type: "seek", deltaSeconds: 10 })}
                        disabled={!mediaState.canSeek}
                        title="Tua tới 10s"
                        className="rounded p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--accent)] disabled:opacity-35"
                      >
                        <RotateCw className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => dispatchMediaCommand({ type: "next" })}
                        disabled={!mediaState.canPrevNext}
                        title="Qua bài"
                        className="rounded p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--accent)] disabled:opacity-35"
                      >
                        <SkipForward className="h-3 w-3" />
                      </button>
                      <span className="mx-0.5 h-3.5 w-px bg-[var(--border-subtle)]" />
                      <button
                        type="button"
                        onClick={() => dispatchMediaCommand({ type: "toggleMute" })}
                        title={mediaState.muted ? "Mở âm" : "Tắt âm"}
                        className={cn(
                          "rounded p-1 hover:bg-[var(--bg-elevated)]",
                          mediaState.muted ? "text-rose-500" : "text-[var(--text-secondary)] hover:text-[var(--accent)]"
                        )}
                      >
                        {mediaState.muted || mediaState.volume === 0 ? (
                          <VolumeX className="h-3 w-3" />
                        ) : (
                          <Volume2 className="h-3 w-3" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => dispatchMediaCommand({ type: "volumeDelta", delta: -0.1 })}
                        title="Giảm âm lượng"
                        className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="w-7 text-center font-mono text-[10px] font-semibold text-[var(--text-secondary)]">
                        {mediaState.muted ? "0%" : `${Math.round(mediaState.volume * 100)}%`}
                      </span>
                      <button
                        type="button"
                        onClick={() => dispatchMediaCommand({ type: "volumeDelta", delta: 0.1 })}
                        title="Tăng âm lượng"
                        className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => setStandbyOpen(true)}
                    title="Mở Đồng hồ để bàn chờ (Alt+S)"
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-[var(--text-secondary)] transition hover:bg-[var(--bg-surface)] hover:text-[var(--accent)]"
                  >
                    <Monitor className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Đồng hồ chờ</span>
                  </button>
                  <EyeCareToggle />
                  <button
                    type="button"
                    onClick={() => setHelpOpen(true)}
                    title="Phím tắt (?)"
                    className="rounded-lg p-1.5 text-[var(--text-secondary)] transition hover:bg-[var(--bg-surface)] hover:text-[var(--accent)]"
                  >
                    <HelpCircle className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setCmdOpen(true)}
                    title="Bảng lệnh nhanh (Ctrl+K)"
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-[var(--text-secondary)] transition hover:bg-[var(--bg-surface)] hover:text-[var(--accent)]"
                  >
                    <Command className="h-3.5 w-3.5" />
                    <kbd className="rounded bg-[var(--bg-elevated)] px-1 py-0.5 font-mono text-[10px]">
                      Ctrl+K
                    </kbd>
                  </button>

                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setDisplayOpen((v) => !v)}
                      title="Tùy chỉnh hiển thị nhanh (Cỡ chữ, Độ thoáng, Viền, Ánh sáng xanh, Riêng tư)"
                      className={cn(
                        "inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium transition",
                        displayOpen || warmLevel > 0 || privacyMode || crispBorder || uiDensity !== "cozy" || fontScale !== "100%"
                          ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                          : "text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--accent)]"
                      )}
                    >
                      <Sliders className="h-3.5 w-3.5" />
                      <span className="hidden md:inline">Hiển thị</span>
                    </button>

                    {displayOpen && (
                      <>
                        <div className="fixed inset-0 z-30" onClick={() => setDisplayOpen(false)} />
                        <div className="animate-pop absolute right-0 top-full z-40 mt-2 w-60 space-y-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 text-xs shadow-2xl">
                          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-1.5">
                            <span className="font-semibold text-[var(--text-primary)]">Tùy chỉnh hiển thị</span>
                            <button
                              type="button"
                              onClick={() => setDisplayOpen(false)}
                              className="rounded p-0.5 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={cycleFontScale}
                            className="flex w-full items-center justify-between rounded-xl px-2.5 py-1.5 hover:bg-[var(--bg-elevated)]"
                          >
                            <span className="text-[var(--text-secondary)]">Cỡ chữ toàn trang</span>
                            <span className="font-mono font-semibold text-[var(--accent)]">{fontScale}</span>
                          </button>
                          <button
                            type="button"
                            onClick={cycleUiDensity}
                            className="flex w-full items-center justify-between rounded-xl px-2.5 py-1.5 hover:bg-[var(--bg-elevated)]"
                          >
                            <span className="text-[var(--text-secondary)]">Độ thoáng thẻ</span>
                            <span className="font-medium text-[var(--text-primary)]">
                              {uiDensity === "compact" ? "Gọn" : uiDensity === "spacious" ? "Thoáng" : "Cân bằng"}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={toggleCrispBorder}
                            className="flex w-full items-center justify-between rounded-xl px-2.5 py-1.5 hover:bg-[var(--bg-elevated)]"
                          >
                            <span className="text-[var(--text-secondary)]">Độ tương phản viền</span>
                            <span className={crispBorder ? "font-semibold text-[var(--accent)]" : "text-[var(--text-primary)]"}>
                              {crispBorder ? "Viền rõ" : "Viền mảnh"}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={cycleWarm}
                            className="flex w-full items-center justify-between rounded-xl px-2.5 py-1.5 hover:bg-[var(--bg-elevated)]"
                          >
                            <span className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
                              <Sun className="h-3.5 w-3.5 text-amber-500" /> Lọc ánh sáng xanh
                            </span>
                            <span className="font-mono font-semibold text-amber-600 dark:text-amber-400">{warmLevel}%</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setPrivacyMode((v) => !v)}
                            className="flex w-full items-center justify-between rounded-xl px-2.5 py-1.5 hover:bg-[var(--bg-elevated)]"
                          >
                            <span className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
                              {privacyMode ? <EyeOff className="h-3.5 w-3.5 text-[var(--accent)]" /> : <Eye className="h-3.5 w-3.5" />}
                              Chế độ riêng tư (P)
                            </span>
                            <span className={privacyMode ? "font-semibold text-[var(--accent)]" : "text-[var(--text-muted)]"}>
                              {privacyMode ? "Bật" : "Tắt"}
                            </span>
                          </button>
                        </div>
                      </>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      const next = !dndMode;
                      setDndMode(next);
                      safeSetItem("kronoflow-dnd", next ? "on" : "off");
                      notify(next ? "Đã bật chế độ Im lặng (DND)" : "Đã tắt chế độ Im lặng");
                    }}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      setFabLeft((v) => !v);
                    }}
                    title="Bật/Tắt Im lặng không làm phiền (Chuột phải để đổi góc nút nổi AI)"
                    className={cn(
                      "rounded-lg p-1.5 text-xs transition",
                      dndMode
                        ? "bg-rose-500/15 text-rose-500"
                        : "text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--accent)]"
                    )}
                  >
                    {dndMode ? <BellOff className="h-3.5 w-3.5" /> : <Bell className="h-3.5 w-3.5" />}
                  </button>
                  <span
                    title="Tiến độ mục tiêu tập trung hôm nay"
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1 font-mono text-[11px] font-medium text-[var(--accent)]"
                  >
                    <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 -rotate-90">
                      <circle cx="12" cy="12" r="9" fill="none" stroke="var(--border-subtle)" strokeWidth="3" />
                      <circle
                        cx="12"
                        cy="12"
                        r="9"
                        fill="none"
                        stroke={headerGoalPct >= 100 ? "#10b981" : "var(--accent)"}
                        strokeWidth="3"
                        strokeDasharray={`${Math.round((headerGoalPct / 100) * 56.5)} 56.5`}
                        strokeLinecap="round"
                      />
                    </svg>
                    {headerGoalPct}%
                  </span>
                  <LanguageToggle />
                </div>
              </div>
            </div>
          </div>
        </header>

        {upcomingClass && (
          <div className="mx-auto mt-3 max-w-6xl px-4 sm:px-8">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-2 text-xs text-amber-700 dark:text-amber-300">
              <span className="inline-flex items-center gap-2 font-medium">
                <BellRing className="h-4 w-4 shrink-0" />
                Sắp vào tiết lúc {upcomingClass.startTime}: <strong>{upcomingClass.title}</strong>
                {upcomingClass.location ? ` · Phòng ${upcomingClass.location}` : ""}
              </span>
              <button
                type="button"
                onClick={() => setUpcomingClass(null)}
                className="text-[11px] underline opacity-80 hover:opacity-100"
              >
                Đã rõ
              </button>
            </div>
          </div>
        )}
        {bedtimeWarning && (
          <div className="mx-auto mt-3 max-w-6xl px-4 sm:px-8">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-indigo-500/40 bg-indigo-500/10 px-4 py-2 text-xs text-indigo-700 dark:text-indigo-300">
              <span className="inline-flex items-center gap-2 font-medium">
                <MoonStar className="h-4 w-4 shrink-0" />
                {bedtimeWarning}
              </span>
              <button
                type="button"
                onClick={() => setBedtimeWarning(null)}
                className="text-[11px] underline opacity-80"
              >
                Ẩn
              </button>
            </div>
          </div>
        )}
        {isOffline && (
          <div className="mx-auto mt-3 max-w-6xl px-4 sm:px-8">
            <div className="flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2 text-xs font-medium text-rose-600 dark:text-rose-400">
              <WifiOff className="h-4 w-4 shrink-0" />
              Bạn đang ngoại tuyến — các thao tác lưu lên PostgreSQL sẽ tự đồng bộ lại ngay khi có mạng.
            </div>
          </div>
        )}
        <main
          className={cn(
            "mx-auto px-4 py-6 sm:px-8",
            wideLayout ? "max-w-[1440px]" : "max-w-6xl",
            isTabPending && "opacity-90 transition-opacity duration-75"
          )}
        >
          {tab === "dashboard" && (
            <div data-active-tab="true" className="animate-tab-in">
              <DashboardBento
                user={props.user}
                subjects={props.subjects}
                sessions={props.sessions}
                todos={props.todos}
                roadmaps={props.roadmaps}
                flashcards={props.flashcards}
                exams={props.exams}
                timeBlocks={props.timeBlocks}
                notes={props.notes}
                resources={props.resources}
                slots={props.slots}
                onOpenWeeklyReview={handleOpenWeeklyReview}
                onResumeTab={handleResumeTab}
                onJumpFocus={handleJumpFocus}
                onRefresh={props.onRefresh}
              />
            </div>
          )}
          {tab === "focus" && (
            <div data-active-tab="true" className="animate-tab-in">
              <PomodoroTimer
                subjects={props.subjects}
                sessions={props.sessions}
                focusedTaskTitle={focusedTaskTitle}
                onClearFocusedTask={handleClearFocusedTask}
                onSessionSaved={handleSessionSaved}
              />
            </div>
          )}
          {(visitedTabs.schedule || tab === "schedule") && (
            <CachedTabPanel active={tab === "schedule"}>
              <ScheduleGpaPanel
                slots={props.slots}
                grades={props.grades}
                onRefresh={props.onRefresh}
              />
            </CachedTabPanel>
          )}
          {(visitedTabs.planner || tab === "planner") && (
            <CachedTabPanel active={tab === "planner"}>
              <SubjectTodoPanel
                subjects={props.subjects}
                todos={props.todos}
                sessions={props.sessions}
                notes={props.notes}
                flashcards={props.flashcards}
                exams={props.exams}
                onFocusTask={handleFocusTask}
                onUndoableDelete={notifyUndoable}
                onRefresh={props.onRefresh}
              />
            </CachedTabPanel>
          )}
          {tab === "goals" && (
            <div data-active-tab="true" className="animate-tab-in">
              <GoalsTimeblockPanel
                goals={props.goals}
                timeBlocks={props.timeBlocks}
                onNotify={notify}
                onRefresh={props.onRefresh}
              />
            </div>
          )}
          {(visitedTabs.habits || tab === "habits") && (
            <CachedTabPanel active={tab === "habits"}>
              <HabitsVaultPanel
                subjects={props.subjects}
                habits={props.habits}
                resources={props.resources}
                reflections={props.reflections}
                books={props.books}
                onNotify={notify}
                onRefresh={props.onRefresh}
              />
            </CachedTabPanel>
          )}
          {(visitedTabs.roadmaps || tab === "roadmaps") && (
            <CachedTabPanel active={tab === "roadmaps"}>
              <RoadmapPanel roadmaps={props.roadmaps} onRefresh={props.onRefresh} />
            </CachedTabPanel>
          )}
          {tab === "knowledge" && (
            <div data-active-tab="true" className="animate-tab-in">
              <NotesFlashcardsPanel
                subjects={props.subjects}
                notes={props.notes}
                flashcards={props.flashcards}
                mistakes={props.mistakes}
                onUndoableDelete={notifyUndoable}
                onFocusNote={handleFocusTask}
                onRefresh={props.onRefresh}
              />
            </div>
          )}
          {(visitedTabs.expenses || tab === "expenses") && (
            <CachedTabPanel active={tab === "expenses"}>
              <div className="privacy-sensitive">
                <ExpensesPanel
                  expenses={props.expenses}
                  totalStudyHours={totalStudyHours}
                  onNotify={notify}
                  onRefresh={props.onRefresh}
                />
              </div>
            </CachedTabPanel>
          )}
          {(visitedTabs.analytics || tab === "analytics") && (
            <CachedTabPanel active={tab === "analytics"}>
              <AnalyticsPanel
                sessions={props.sessions}
                subjects={props.subjects}
                totalHabits={props.habits.length}
                totalCards={props.flashcards.length}
                todos={props.todos}
              />
            </CachedTabPanel>
          )}
          {tab === "settings" && (
            <div data-active-tab="true" className="animate-tab-in">
              <StudioSettingsPanel
                user={props.user}
                themeId={props.themeId}
                customAccent={props.customAccent}
                fontStyle={props.fontStyle}
                borderRadius={props.borderRadius}
                wallpaper={props.wallpaper}
                onApplyLocalTheme={props.onApplyLocalTheme}
                onApplyLocalAvatar={props.onApplyLocalAvatar}
                onResetAppearance={handleResetAppearance}
                onExportBackup={handleExportBackup}
                onOpenOnboarding={handleOpenOnboarding}
                onRefresh={props.onRefresh}
              />
            </div>
          )}
        </main>
        {showHints && (
          <div className="no-print mx-auto mt-2 hidden max-w-6xl items-center justify-between px-8 pb-4 text-[11px] text-[var(--text-muted)] lg:flex">
            <span>
              Phím tắt nhanh:{" "}
              {selectedTab === "focus"
                ? "Space (Chạy/Dừng) · R (Đặt lại) · A (AI Copilot)"
                : selectedTab === "knowledge"
                ? "Ctrl+Enter (Lưu ghi chú) · Ctrl+K (Tìm nhanh) · N (Nháp)"
                : "Ctrl+K (Bảng lệnh) · Q (Thêm nhanh) · P (Làm mờ riêng tư) · Alt+1..9 (Chuyển tab)"}
            </span>
            <button
              type="button"
              onClick={() => {
                setShowHints(false);
                safeSetItem("kronoflow-hide-hints", "1");
              }}
              className="hover:text-[var(--text-primary)]"
            >
              Ẩn gợi ý
            </button>
          </div>
        )}
      </div>

      {toast && (
        <div className="animate-pop fixed bottom-20 right-5 z-50 flex items-center gap-2.5 rounded-xl border border-[var(--accent)]/40 bg-[var(--bg-surface)] px-4 py-2.5 text-xs font-medium text-[var(--text-primary)] shadow-xl lg:bottom-6">
          <CheckCircle2 className="h-4 w-4 text-emerald-500" />
          <span>{toast.msg}</span>
          {toast.onUndo && (
            <button
              type="button"
              onClick={async () => {
                const fn = toast.onUndo;
                setToast(null);
                if (fn) {
                  await fn();
                  notify("Đã hoàn tác khôi phục dữ liệu!");
                }
              }}
              className="inline-flex items-center gap-1 rounded-lg bg-[var(--accent)] px-2.5 py-1 text-[11px] font-semibold text-white hover:opacity-90"
            >
              <Undo2 className="h-3 w-3" /> Hoàn tác
            </button>
          )}
        </div>
      )}

      {cmdOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 p-4 pt-24 backdrop-blur-sm"
          onClick={() => setCmdOpen(false)}
        >
          <div
            className="animate-pop w-full max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
              <span className="text-xs font-medium text-[var(--text-secondary)]">
                {t("quickJump")}
              </span>
              <button type="button" onClick={() => setCmdOpen(false)} aria-label="Đóng" title="Đóng (Esc)">
                <X className="h-4 w-4 text-[var(--text-muted)]" />
              </button>
            </div>
            <div className="mt-2.5 flex flex-wrap gap-1 text-[10px]">
              {[
                { lbl: "> music", run: () => { setMediaOpen(true); setCmdOpen(false); } },
                { lbl: "> focus", run: () => { setTab("focus"); setCmdOpen(false); } },
                { lbl: "> dock", run: () => { setDockOpen(true); setCmdOpen(false); } },
                { lbl: "> code", run: () => { setCodePolyglotOpen(true); setCmdOpen(false); } },
                { lbl: "> ai", run: () => { setAiOpen(true); setCmdOpen(false); } },
                { lbl: "> backup", run: () => { handleExportBackup(); setCmdOpen(false); } },
              ].map((ch) => (
                <button
                  key={ch.lbl}
                  type="button"
                  onClick={ch.run}
                  className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-0.5 font-mono font-semibold text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                >
                  {ch.lbl}
                </button>
              ))}
            </div>
            <input
              type="text"
              autoFocus
              value={cmdQuery}
              onChange={(e) => setCmdQuery(e.target.value)}
              onKeyDown={async (e) => {
                if (e.key === "Enter" && cmdQuery.trim().startsWith(">")) {
                  const cmd = cmdQuery.trim().slice(1).trim();
                  const lower = cmd.toLowerCase();
                  if (lower === "music" || lower === "nhac") {
                        setMediaOpen(true);
                        setCmdOpen(false);
                        setCmdQuery("");
                        return;
                      } else if (lower === "focus" || lower === "pomodoro") {
                        setTab("focus");
                        setCmdOpen(false);
                        setCmdQuery("");
                        return;
                      } else if (lower === "dock" || lower === "tools") {
                        setDockOpen(true);
                        setCmdOpen(false);
                        setCmdQuery("");
                        return;
                      } else if (lower === "code" || lower === "cpp" || lower === "c#" || lower === "csharp" || lower === "python") {
                        setCodePolyglotOpen(true);
                        setCmdOpen(false);
                        setCmdQuery("");
                        return;
                      } else if (lower.startsWith("todo ") && cmd.slice(5).trim()) {
                    const todoRes = await fetch("/api/todos", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ title: cmd.slice(5).trim(), priority: "medium" }),
                    });
                    if (todoRes.ok) {
                      notify(`Đã thêm việc: ${cmd.slice(5).trim()}`);
                      props.onRefresh();
                    } else {
                      notify("Không thể thêm việc lúc này.");
                    }
                  } else if (lower.startsWith("theme dark")) {
                    safeSetItem("kronoflow-auto-theme", "off");
                    props.onApplyLocalTheme("charcoal", props.wallpaper, props.customAccent, props.fontStyle, props.borderRadius);
                    fetch("/api/user", {
                      method: "PATCH",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ theme: "charcoal" }),
                    }).catch(() => {});
                    notify("Đã chuyển sang chủ đề Tối (Than Chì Tối Giản)");
                  } else if (lower.startsWith("theme light")) {
                    safeSetItem("kronoflow-auto-theme", "off");
                    props.onApplyLocalTheme("pure-white", props.wallpaper, props.customAccent, props.fontStyle, props.borderRadius);
                    fetch("/api/user", {
                      method: "PATCH",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ theme: "pure-white" }),
                    }).catch(() => {});
                    notify("Đã chuyển sang chủ đề Sáng (Trắng Tinh Khôi)");
                  } else if (lower.startsWith("pomodoro") || lower.startsWith("focus")) {
                    setTab("focus");
                  } else if (lower.startsWith("backup")) {
                    handleExportBackup();
                  } else if (lower.startsWith("review")) {
                    setReviewOpen(true);
                  } else if (lower.startsWith("ai")) {
                    setAiOpen(true);
                  } else if (lower.startsWith("cheat")) {
                    setCheatOpen(true);
                  } else if (lower.startsWith("privacy")) {
                    setPrivacyMode((v) => !v);
                  }
                  setCmdOpen(false);
                  setCmdQuery("");
                } else if (e.key === "Enter" && cmdQuery.trim().length > 0) {
                  const qNorm = normalizeVi(cmdQuery.trim());
                  const matchedTab = NAV_DEF.find(
                    (n) => normalizeVi(t(`nav_${n.id}`)).includes(qNorm) || n.id.includes(qNorm)
                  );
                  if (matchedTab) {
                    e.preventDefault();
                    setTab(matchedTab.id);
                    setCmdOpen(false);
                    setCmdQuery("");
                  }
                }
              }}
              placeholder="Tìm nhanh hoặc gõ lệnh: > todo ..., > theme dark, > review, > backup"
              className="mt-3 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 pr-8 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
            />
            {cmdQuery && (
              <div className="mt-1 flex justify-end">
                <button
                  type="button"
                  onClick={() => setCmdQuery("")}
                  aria-label="Xóa từ khóa lệnh"
                  className="text-[11px] font-semibold text-[var(--text-muted)] hover:text-[var(--accent)]"
                >
                  Xóa từ khóa
                </button>
              </div>
            )}
            <div className="mt-2 flex flex-wrap gap-1.5 text-[11px]">
              <button
                type="button"
                onClick={() => {
                  setTab("focus");
                  setCmdOpen(false);
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1 text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
              >
                <Terminal className="h-3 w-3" /> &gt; Pomodoro 25p
              </button>
              <button
                type="button"
                onClick={() => {
                  setReviewOpen(true);
                  setCmdOpen(false);
                }}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1 text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
              >
                &gt; Tổng kết tuần
              </button>
              <button
                type="button"
                onClick={() => {
                  const nextTheme = isDarkTheme(props.themeId) ? "pure-white" : "charcoal";
                  safeSetItem("kronoflow-auto-theme", "off");
                  props.onApplyLocalTheme(
                    nextTheme,
                    props.wallpaper,
                    props.customAccent,
                    props.fontStyle,
                    props.borderRadius
                  );
                  fetch("/api/user", {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ theme: nextTheme }),
                  }).catch(() => {});
                  setCmdOpen(false);
                }}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1 text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
              >
                &gt; Đổi Sáng/Tối
              </button>
              <button
                type="button"
                onClick={() => {
                  handleExportBackup();
                  setCmdOpen(false);
                }}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1 text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
              >
                &gt; Sao lưu JSON
              </button>
            </div>
            <div className="mt-2 max-h-80 space-y-1 overflow-y-auto">
              {cmdQuery.trim().length > 0 && (
                <>
                  {props.todos
                    .filter((x) => normalizeVi(x.title).includes(normalizeVi(cmdQuery)))
                    .slice(0, 4)
                    .map((x) => (
                      <button
                        key={x.id}
                        type="button"
                        onClick={() => {
                          setTab("planner");
                          setCmdOpen(false);
                          setCmdQuery("");
                        }}
                        className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
                      >
                        <span className="truncate">✓ {x.title}</span>
                        <span className="text-[10px] text-[var(--accent)]">Công việc</span>
                      </button>
                    ))}
                  {props.notes
                    .filter((x) => normalizeVi(x.title).includes(normalizeVi(cmdQuery)))
                    .slice(0, 4)
                    .map((x) => (
                      <button
                        key={x.id}
                        type="button"
                        onClick={() => {
                          setTab("knowledge");
                          setCmdOpen(false);
                          setCmdQuery("");
                        }}
                        className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
                      >
                        <span className="truncate">✎ {x.title}</span>
                        <span className="text-[10px] text-[var(--accent)]">Ghi chú</span>
                      </button>
                    ))}
                  {props.subjects
                    .filter((x) => normalizeVi(x.name).includes(normalizeVi(cmdQuery)))
                    .slice(0, 3)
                    .map((x) => (
                      <button
                        key={x.id}
                        type="button"
                        onClick={() => {
                          setTab("planner");
                          setCmdOpen(false);
                          setCmdQuery("");
                        }}
                        className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
                      >
                        <span className="truncate">📚 {x.name}</span>
                        <span className="text-[10px] text-[var(--accent)]">Môn học</span>
                      </button>
                    ))}
                  {props.exams
                    .filter((x) => normalizeVi(x.title).includes(normalizeVi(cmdQuery)))
                    .slice(0, 3)
                    .map((x) => (
                      <button
                        key={x.id}
                        type="button"
                        onClick={() => {
                          setTab("dashboard");
                          setCmdOpen(false);
                          setCmdQuery("");
                        }}
                        className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
                      >
                        <span className="truncate">⏳ {x.title} ({x.examDate.slice(0, 10)})</span>
                        <span className="text-[10px] text-amber-500">Kỳ thi</span>
                      </button>
                    ))}
                  {props.mistakes
                    .filter((x) => normalizeVi(x.question).includes(normalizeVi(cmdQuery)))
                    .slice(0, 3)
                    .map((x) => (
                      <button
                        key={x.id}
                        type="button"
                        onClick={() => {
                          setTab("knowledge");
                          setCmdOpen(false);
                          setCmdQuery("");
                        }}
                        className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
                      >
                        <span className="truncate">⚠ {x.question}</span>
                        <span className="text-[10px] text-rose-500">Sổ Lỗi Sai</span>
                      </button>
                    ))}
                  {(() => {
                    try {
                      const raw = localStorage.getItem("kronoflow-cheatsheets");
                      const arr = raw ? (JSON.parse(raw) as { id: string; title: string; body: string }[]) : [];
                      return arr
                        .filter(
                          (c) =>
                            c.title.toLowerCase().includes(cmdQuery.toLowerCase()) ||
                            c.body.toLowerCase().includes(cmdQuery.toLowerCase())
                        )
                        .slice(0, 3)
                        .map((c) => (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => {
                              navigator.clipboard?.writeText(c.body).catch(() => {});
                              notify(`Đã chép nhanh: ${c.title}`);
                              setCmdOpen(false);
                              setCmdQuery("");
                            }}
                            className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
                          >
                            <span className="truncate">📋 {c.title}</span>
                            <span className="text-[10px] text-emerald-500">Chép công thức</span>
                          </button>
                        ));
                    } catch {
                      return null;
                    }
                  })()}
                </>
              )}
              {NAV_DEF.filter((item) =>
                normalizeVi(t(`nav_${item.id}`)).includes(normalizeVi(cmdQuery))
              ).map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setTab(item.id);
                      setCmdOpen(false);
                    }}
                    className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="h-4 w-4 text-[var(--accent)]" />
                      {t(`nav_${item.id}`)}
                    </span>
                    <span className="text-xs text-[var(--text-muted)]">
                      {t(`nav_${item.id}_desc`)}
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between border-t border-[var(--border-subtle)] pt-2 text-[10px] text-[var(--text-muted)]">
              <span>
                {props.todos.filter((t) => !t.isCompleted).length} việc chưa xong ·{" "}
                {props.flashcards.filter((c) => !c.nextReviewAt || new Date(c.nextReviewAt).getTime() <= Date.now()).length} thẻ cần ôn ·{" "}
                {props.exams.length} kỳ thi
              </span>
              <span>Alt+F: Tìm nhanh</span>
            </div>
          </div>
        </div>
      )}

      {mobileMoreOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end bg-black/45 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileMoreOpen(false)}
        >
          <div
            className="animate-tab-in w-full rounded-t-2xl border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between text-xs font-semibold text-[var(--text-secondary)]">
              <span>Tất cả không gian</span>
              <button type="button" onClick={() => setMobileMoreOpen(false)}>
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mb-3 grid grid-cols-3 gap-2 text-xs">
              <button
                type="button"
                onClick={() => {
                  setMobileMoreOpen(false);
                  setDockOpen(true);
                }}
                className="flex flex-col items-center gap-1 rounded-xl border border-[var(--accent)]/40 bg-[var(--accent-soft)] py-2.5 font-semibold text-[var(--accent)]"
              >
                <LayoutGrid className="h-4 w-4" /> Công cụ
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMoreOpen(false);
                  setSpotlightOpen(true);
                }}
                className="flex flex-col items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] py-2.5 font-semibold"
              >
                <Search className="h-4 w-4" /> Tìm kiếm
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMoreOpen(false);
                  setMediaOpen((v) => !v);
                }}
                className="flex flex-col items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] py-2.5 font-semibold"
              >
                <Music2 className="h-4 w-4" /> Nhạc
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {NAV_DEF.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setTab(item.id);
                      setMobileMoreOpen(false);
                    }}
                    onMouseEnter={() => prefetchTabChunk(item.id)}
                    onFocus={() => prefetchTabChunk(item.id)}
                    className={cn(
                      "flex flex-col items-center gap-1.5 rounded-xl border p-3 text-[11px] font-medium",
                      selectedTab === item.id
                        ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                        : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]"
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    <span className="truncate">{t(`nav_${item.id}`)}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      <nav className="fixed bottom-0 left-0 right-0 z-30 flex border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] lg:hidden">
        {(["dashboard", "focus", "schedule", "planner"] as TabId[]).map((id) => {
          const item = NAV_BY_ID[id];
          const Icon = item.icon;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              onMouseEnter={() => prefetchTabChunk(id)}
              onFocus={() => prefetchTabChunk(id)}
              className={cn(
                "flex flex-1 flex-col items-center gap-1 py-2 text-[10px] font-medium",
                selectedTab === id ? "text-[var(--accent)]" : "text-[var(--text-muted)]"
              )}
            >
              <Icon className="h-4 w-4" />
              {t(`nav_${id}`)}
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileMoreOpen(true)}
          className="flex flex-1 flex-col items-center gap-1 py-2 text-[10px] font-medium text-[var(--text-muted)]"
        >
          <Sliders className="h-4 w-4" />
          Mở rộng
        </button>
      </nav>
    </div>
  );
}

function AppShell() {
  const { t } = useLang();
  const [authState, setAuthState] = useState<"loading" | "guest" | "authed">("loading");
  const [user, setUser] = useState<ExtendedUserProfile | null>(null);
  const [themeId, setThemeId] = useState("pure-white");
  const [customAccent, setCustomAccent] = useState<string | null>(null);
  const [fontStyle, setFontStyle] = useState("editorial");
  const [borderRadius, setBorderRadius] = useState("normal");
  const [wallpaper, setWallpaper] = useState("none");
  const [subjects, setSubjects] = useState<SubjectRecord[]>([]);
  const [todos, setTodos] = useState<TodoItem[]>([]);
  const [roadmaps, setRoadmaps] = useState<RoadmapRecord[]>([]);
  const [sessions, setSessions] = useState<SessionLogItem[]>([]);
  const [notes, setNotes] = useState<NoteRecord[]>([]);
  const [flashcards, setFlashcards] = useState<FlashcardRecord[]>([]);
  const [exams, setExams] = useState<ExamRecord[]>([]);
  const [slots, setSlots] = useState<ScheduleSlotRecord[]>([]);
  const [grades, setGrades] = useState<GradeRecord[]>([]);
  const [goals, setGoals] = useState<GoalRecord[]>([]);
  const [timeBlocks, setTimeBlocks] = useState<TimeBlockRecord[]>([]);
  const [habits, setHabits] = useState<HabitRecord[]>([]);
  const [resources, setResources] = useState<ResourceRecord[]>([]);
  const [reflections, setReflections] = useState<ReflectionRecord[]>([]);
  const [expenses, setExpenses] = useState<ExpenseRecord[]>([]);
  const [books, setBooks] = useState<BookRecord[]>([]);
  const [mistakes, setMistakes] = useState<MistakeRecord[]>([]);
  const [dbStatus, setDbStatus] = useState<"checking" | "connected" | "disconnected">("checking");

  const loadAll = useCallback(async () => {
    try {
      const [hRes, uRes] = await Promise.all([fetch("/api/health"), fetch("/api/user")]);
      setDbStatus(hRes.ok ? "connected" : "disconnected");

      if (!uRes.ok) {
        setAuthState("guest");
        return;
      }

      const u: ExtendedUserProfile | null = (await uRes.json()).data;
      if (!u) {
        setAuthState("guest");
        return;
      }
      const normalizedTheme = resolveThemeId(u.theme);
      const normalizedAccent = resolveCustomAccent(u.customAccent);
      const normalizedFont = resolveFontStyleId(u.fontStyle);
      const normalizedRadius = resolveBorderRadiusId(u.borderRadius);
      const normalizedWallpaper = resolveWallpaper(u.wallpaper);
      setUser({
        ...u,
        theme: normalizedTheme,
        customAccent: normalizedAccent,
        fontStyle: normalizedFont,
        borderRadius: normalizedRadius,
        wallpaper: normalizedWallpaper,
      });
      setThemeId(normalizedTheme);
      setCustomAccent(normalizedAccent);
      setFontStyle(normalizedFont);
      setBorderRadius(normalizedRadius);
      setWallpaper(normalizedWallpaper);
      setAuthState("authed");

      const [
        sRes,
        tRes,
        rRes,
        seRes,
        nRes,
        cRes,
        eRes,
        scRes,
        gRes,
        hbRes,
        resRes,
        refRes,
        glRes,
        tbRes,
        exRes,
        bkRes,
        mkRes,
      ] = await Promise.all([
        fetch("/api/subjects"),
        fetch("/api/todos"),
        fetch("/api/roadmaps"),
        fetch("/api/sessions"),
        fetch("/api/notes"),
        fetch("/api/flashcards"),
        fetch("/api/exams"),
        fetch("/api/schedule"),
        fetch("/api/grades"),
        fetch("/api/habits"),
        fetch("/api/resources"),
        fetch("/api/reflections"),
        fetch("/api/goals"),
        fetch("/api/timeblocks"),
        fetch("/api/expenses"),
        fetch("/api/books"),
        fetch("/api/mistakes"),
      ]);

      if (sRes.ok) setSubjects((await sRes.json()).data ?? []);
      if (tRes.ok) setTodos((await tRes.json()).data ?? []);
      if (rRes.ok) setRoadmaps((await rRes.json()).data ?? []);
      if (seRes.ok) setSessions((await seRes.json()).data ?? []);
      if (nRes.ok) setNotes((await nRes.json()).data ?? []);
      if (cRes.ok) setFlashcards((await cRes.json()).data ?? []);
      if (eRes.ok) setExams((await eRes.json()).data ?? []);
      if (scRes.ok) setSlots((await scRes.json()).data ?? []);
      if (gRes.ok) setGrades((await gRes.json()).data ?? []);
      if (hbRes.ok) setHabits((await hbRes.json()).data ?? []);
      if (resRes.ok) setResources((await resRes.json()).data ?? []);
      if (refRes.ok) setReflections((await refRes.json()).data ?? []);
      if (glRes.ok) setGoals((await glRes.json()).data ?? []);
      if (tbRes.ok) setTimeBlocks((await tbRes.json()).data ?? []);
      if (exRes.ok) setExpenses((await exRes.json()).data ?? []);
      if (bkRes.ok) setBooks((await bkRes.json()).data ?? []);
      if (mkRes.ok) setMistakes((await mkRes.json()).data ?? []);
    } catch {
      setDbStatus("disconnected");
      setAuthState("guest");
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleApplyLocalAvatar = useCallback((url: string | null) => {
    setUser((prev) => (prev ? { ...prev, avatarUrl: url } : prev));
  }, []);

  const handleApplyLocalTheme = useCallback(
    (tId: string, wp: string, acc: string | null, f: string, r: string) => {
      const nextTheme = resolveThemeId(tId);
      const nextWp = resolveWallpaper(wp);
      const nextAcc = resolveCustomAccent(acc);
      const nextFont = resolveFontStyleId(f);
      const nextRadius = resolveBorderRadiusId(r);
      setThemeId(nextTheme);
      setWallpaper(nextWp);
      setCustomAccent(nextAcc);
      setFontStyle(nextFont);
      setBorderRadius(nextRadius);
      setUser((prev) =>
        prev
          ? {
              ...prev,
              theme: nextTheme,
              wallpaper: nextWp,
              customAccent: nextAcc,
              fontStyle: nextFont,
              borderRadius: nextRadius,
            }
          : prev
      );
    },
    []
  );

  const handleLogout = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    setUser(null);
    setSubjects([]);
    setTodos([]);
    setRoadmaps([]);
    setSessions([]);
    setNotes([]);
    setFlashcards([]);
    setExams([]);
    setSlots([]);
    setGrades([]);
    setGoals([]);
    setTimeBlocks([]);
    setHabits([]);
    setResources([]);
    setReflections([]);
    setExpenses([]);
    setBooks([]);
    setMistakes([]);
    setAuthState("guest");
  }, []);

  if (authState === "loading") {
    return (
      <div className="mx-auto min-h-screen max-w-6xl space-y-6 p-6 sm:p-10">
        <div className="h-12 w-48 animate-pulse rounded-2xl bg-[var(--bg-elevated)]" />
        <div className="h-40 w-full animate-pulse rounded-2xl bg-[var(--bg-elevated)]" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl bg-[var(--bg-elevated)]" />
          ))}
        </div>
      </div>
    );
  }

  if (authState === "guest") {
    return <AuthScreen onSuccess={loadAll} />;
  }

  return (
    <TimerProvider onSessionCompleted={loadAll}>
      <KronoFlowWorkspace
        user={user}
        subjects={subjects}
        todos={todos}
        roadmaps={roadmaps}
        sessions={sessions}
        notes={notes}
        flashcards={flashcards}
        exams={exams}
        slots={slots}
        grades={grades}
        goals={goals}
        timeBlocks={timeBlocks}
        habits={habits}
        resources={resources}
        reflections={reflections}
        expenses={expenses}
        books={books}
        mistakes={mistakes}
        dbStatus={dbStatus}
        themeId={themeId}
        customAccent={customAccent}
        fontStyle={fontStyle}
        borderRadius={borderRadius}
        wallpaper={wallpaper}
        onApplyLocalAvatar={handleApplyLocalAvatar}
        onApplyLocalTheme={handleApplyLocalTheme}
        onLogout={handleLogout}
        onRefresh={loadAll}
      />
    </TimerProvider>
  );
}

export default function HomePage() {
  return (
    <LanguageProvider>
      <AppShell />
    </LanguageProvider>
  );
}
