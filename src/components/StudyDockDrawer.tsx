"use client";

import { useEffect, useRef, useState } from "react";
import {
  Award,
  FlaskConical,
  ShieldCheck,
  Binary,
  BarChart2,
  Bookmark,
  BookMarked,
  Briefcase,
  CalendarDays,
  Brain,
  CalendarSearch,
  ClipboardCheck,
  Coffee,
  Target,
  ListFilter,
  Banknote,
  Braces,
  Calculator,
  Compass,
  FileCheck2,
  Flame,
  Cpu,
  Clock,
  BookOpen,
  Wallet,
  Layers,
  LayoutGrid,
  GraduationCap,
  FileText,
  Lock,
  Mail,
  Monitor,
  Music2,
  PenTool,
  PiggyBank,
  Presentation,
  Repeat,
  Rocket,
  Radar,
  Search,
  ShieldAlert,
  Sparkles,
  Star,
  StickyNote,
  Sun,
  Table2,
  Timer,
  ListChecks,
  Scale,
  Trophy,
  Users,
  Wrench,
  X,
  Zap,
} from "lucide-react";

const PINS_KEY = "kronoflow-dock-pins-v1";
const RECENT_KEY = "kronoflow-dock-recent-v1";

type DockCategory = "all" | "pinned" | "exam" | "tech" | "life";

function normVi(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "d")
    .toLowerCase();
}

export function StudyDockDrawer({
  open,
  onClose,
  onOpenSpotlight,
  onOpenWhiteboard,
  onOpenAllocator,
  onOpenToolkit,
  onOpenUtils,
  onOpenProSuite,
  onToggleSticky,
  onOpenStandby,
  onToggleMedia,
  onOpenTechLab,
  onOpenPacer,
  onOpenPortals,
  onOpenMindRead,
  onOpenLifePin,
  onOpenWrappedDiff,
  onOpenAcademicHub,
  onOpenRubricQa,
  onOpenCramReport,
  onOpenMicroBreak,
  onOpenRehearsalGuard,
  onOpenDeadlineSim,
  onOpenGroupCpa,
  onOpenPaceBulk,
  onOpenEveningTable,
  onOpenTeamSlot,
  onOpenFreeGap,
  onOpenSavingsPass,
  onOpenSprintEssay,
  onOpenEnergyCurve,
  onOpenSpacedDaily,
  onOpenPartTimeText,
  onOpenInstallmentEmail,
  onOpenStarPeer,
  onOpenBacklogStats,
  onOpenRaciPaper,
  onOpenLogbookScore,
  onOpenScholarshipPalette,
  onOpenCreditAttendance,
  onOpenFileNamer,
  onOpenCitationBudget,
  onOpenQuizPacer,
  onOpenOutlineLangCv,
  onOpenStudyBalance,
  onOpenInternSprint,
  onOpenDrlSevenDay,
  onOpenExamRoomLab,
  onOpenDevEnvRegex,
  onOpenBaseColorPass,
  onOpenWpmCaffeine,
  onOpenFinalTarget,
  onOpenListToc,
  onOpenTuitionEmail,
  onOpenJsonCodec,
  onOpenMdTableUnix,
  onOpenReadmeDorm,
  onOpenGitStopwatch,
  onOpenDiffPxRem,
  onOpenCronMath,
  onOpenCornellAspect,
  onOpenSnippetFund,
  onOpenIeltsPercent,
  onOpenStatsMatrix,
  onOpenBmiPassphrase,
  onOpenTextCaseFuel,
  onOpenCurrencyTdee,
  onOpenSqlGcd,
  onOpenCsvJsonZscore,
  onOpenHttpUrlChmod,
  onOpenJwtSubnetMock,
  onOpenWcagGitignoreSeo,
  onOpenCurlEnvBitwise,
  onOpenJsonTsXmlSymbols,
  onOpenEvnSalaryUnit,
  onOpenProbAlgebraCalc,
  onOpenWeekly168Budget,
  onOpenAiTokenYamlHash,
  onOpenSqlDialectJoinNorm,
  onOpenVndWordsWorkdays,
  onOpenBigOHashEssay,
  onOpenCssFlexShadowTailwind,
  onOpenCompoundPaceRecipe,
  onOpenMolarVectorConst,
  onOpenGitPortsDocker,
  onOpenSizeDownloadLoan,
  onOpenMermaidLatexPitch,
  onOpenSvgWaveClipEncode,
  onOpenUnitPriceVatSavings52,
  onOpenFinanceNpvBepMargin,
  onOpenSemverLicenseChangelog,
  onOpenWattPickerSleep90,
  onOpenRegressionCiSampleSize,
  onOpenTreeRegexShades,
  onOpenMacroRoomSplitTz,
  onOpenSeriesComplexLog,
  onOpenCssGridKeycodeSec,
  onOpenMotorWarrantyCycle,
  onOpenDiffBase64Cron,
  onOpenMatrixTruthCramer,
  onOpenRentPowerTrip,
  onOpenUuidSlugUrl,
  onOpenPhysicsCircuitZscore,
  onOpenCodePolyglot,
}: {
  open: boolean;
  onClose: () => void;
  onOpenSpotlight: () => void;
  onOpenWhiteboard: () => void;
  onOpenAllocator: () => void;
  onOpenToolkit: () => void;
  onOpenUtils: () => void;
  onOpenProSuite: () => void;
  onToggleSticky: () => void;
  onOpenStandby: () => void;
  onToggleMedia: () => void;
  onOpenTechLab: () => void;
  onOpenPacer: () => void;
  onOpenPortals: () => void;
  onOpenMindRead: () => void;
  onOpenLifePin: () => void;
  onOpenWrappedDiff: () => void;
  onOpenAcademicHub: () => void;
  onOpenRubricQa: () => void;
  onOpenCramReport: () => void;
  onOpenMicroBreak: () => void;
  onOpenRehearsalGuard: () => void;
  onOpenDeadlineSim: () => void;
  onOpenGroupCpa: () => void;
  onOpenPaceBulk: () => void;
  onOpenEveningTable: () => void;
  onOpenTeamSlot: () => void;
  onOpenFreeGap: () => void;
  onOpenSavingsPass: () => void;
  onOpenSprintEssay: () => void;
  onOpenEnergyCurve: () => void;
  onOpenSpacedDaily: () => void;
  onOpenPartTimeText: () => void;
  onOpenInstallmentEmail: () => void;
  onOpenStarPeer: () => void;
  onOpenBacklogStats: () => void;
  onOpenRaciPaper: () => void;
  onOpenLogbookScore: () => void;
  onOpenScholarshipPalette: () => void;
  onOpenCreditAttendance: () => void;
  onOpenFileNamer: () => void;
  onOpenCitationBudget: () => void;
  onOpenQuizPacer: () => void;
  onOpenOutlineLangCv: () => void;
  onOpenStudyBalance: () => void;
  onOpenInternSprint: () => void;
  onOpenDrlSevenDay: () => void;
  onOpenExamRoomLab: () => void;
  onOpenDevEnvRegex: () => void;
  onOpenBaseColorPass: () => void;
  onOpenWpmCaffeine: () => void;
  onOpenFinalTarget: () => void;
  onOpenListToc: () => void;
  onOpenTuitionEmail: () => void;
  onOpenJsonCodec: () => void;
  onOpenMdTableUnix: () => void;
  onOpenReadmeDorm: () => void;
  onOpenGitStopwatch: () => void;
  onOpenDiffPxRem: () => void;
  onOpenCronMath: () => void;
  onOpenCornellAspect: () => void;
  onOpenSnippetFund: () => void;
  onOpenIeltsPercent: () => void;
  onOpenStatsMatrix: () => void;
  onOpenBmiPassphrase: () => void;
  onOpenTextCaseFuel: () => void;
  onOpenCurrencyTdee: () => void;
  onOpenSqlGcd: () => void;
  onOpenCsvJsonZscore: () => void;
  onOpenHttpUrlChmod: () => void;
  onOpenJwtSubnetMock: () => void;
  onOpenWcagGitignoreSeo: () => void;
  onOpenCurlEnvBitwise: () => void;
  onOpenJsonTsXmlSymbols: () => void;
  onOpenEvnSalaryUnit: () => void;
  onOpenProbAlgebraCalc: () => void;
  onOpenWeekly168Budget: () => void;
  onOpenAiTokenYamlHash: () => void;
  onOpenSqlDialectJoinNorm: () => void;
  onOpenVndWordsWorkdays: () => void;
  onOpenBigOHashEssay: () => void;
  onOpenCssFlexShadowTailwind: () => void;
  onOpenCompoundPaceRecipe: () => void;
  onOpenMolarVectorConst: () => void;
  onOpenGitPortsDocker: () => void;
  onOpenSizeDownloadLoan: () => void;
  onOpenMermaidLatexPitch: () => void;
  onOpenSvgWaveClipEncode: () => void;
  onOpenUnitPriceVatSavings52: () => void;
  onOpenFinanceNpvBepMargin: () => void;
  onOpenSemverLicenseChangelog: () => void;
  onOpenWattPickerSleep90: () => void;
  onOpenRegressionCiSampleSize: () => void;
  onOpenTreeRegexShades: () => void;
  onOpenMacroRoomSplitTz: () => void;
  onOpenSeriesComplexLog: () => void;
  onOpenCssGridKeycodeSec: () => void;
  onOpenMotorWarrantyCycle: () => void;
  onOpenDiffBase64Cron: () => void;
  onOpenMatrixTruthCramer: () => void;
  onOpenRentPowerTrip: () => void;
  onOpenUuidSlugUrl: () => void;
  onOpenPhysicsCircuitZscore: () => void;
  onOpenCodePolyglot: () => void;
}) {
  const [pinned, setPinned] = useState<string[]>([]);
  const [recentIds, setRecentIds] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onSlash = (e: KeyboardEvent) => {
      if (e.key !== "/") return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      e.preventDefault();
      searchInputRef.current?.focus();
    };
    window.addEventListener("keydown", onSlash);
    return () => window.removeEventListener("keydown", onSlash);
  }, [open]);
  const [category, setCategory] = useState<DockCategory>("all");
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [compactGrid, setCompactGrid] = useState(false);
  const [sortAZ, setSortAZ] = useState(false);

  useEffect(() => {
    if (!open) return;
    setQuery("");
    try {
      const raw = localStorage.getItem(PINS_KEY);
      if (raw) setPinned(JSON.parse(raw) as string[]);
      const rawRec = localStorage.getItem(RECENT_KEY);
      if (rawRec) setRecentIds(JSON.parse(rawRec) as string[]);
      setSelectedIdx(0);
    } catch {
      // ignore
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !document.querySelector('[data-kf-dialog="true"]')) {
        if (query.trim()) {
          setQuery("");
        } else {
          onClose();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose, query]);

  if (!open) return null;

  const togglePin = (id: string) => {
    setPinned((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [id, ...prev];
      try {
        localStorage.setItem(PINS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const actions: {
    id: string;
    cat: Exclude<DockCategory, "all" | "pinned">;
    title: string;
    desc: string;
    icon: typeof Search;
    color: string;
    onClick: () => void;
  }[] = [
    {
      id: "spotlight",
      cat: "tech",
      title: "Tìm kiếm Toàn cục (Alt+K)",
      desc: "Tìm xuyên suốt Ghi chú, Flashcard, Công thức, Todo, Kỳ thi",
      icon: Search,
      color: "text-sky-500",
      onClick: onOpenSpotlight,
    },
    {
      id: "code-polyglot",
      cat: "tech",
      title: "Polyglot Lab: C++ · C# (.NET) · Python",
      desc: "Sinh struct/class/dataclass từ JSON, đối chiếu mẫu thuật toán 3 ngôn ngữ & ước lượng TLE/RAM.",
      icon: Braces,
      color: "text-blue-500",
      onClick: onOpenCodePolyglot,
    },
    {
      id: "cssgrid-keycode-sec",
      cat: "tech",
      title: "CSS Grid Live, Soi Mã Phím & Security Headers",
      desc: "Dựng lưới CSS Grid/Tailwind trực quan, soi trực tiếp e.key/e.code & tra HTTP Security Headers.",
      icon: ShieldCheck,
      color: "text-emerald-600",
      onClick: onOpenCssGridKeycodeSec,
    },
    {
      id: "motor-warranty-cycle",
      cat: "life",
      title: "Chi Phí Nuôi Xe Máy, Sổ Bảo Hành & Lịch Lặp N Ngày",
      desc: "Tính chi phí xăng/nhớt/gửi xe theo tháng, lưu hạn bảo hành & giấy tờ cục bộ và xuất 5 mốc lặp N ngày.",
      icon: Wrench,
      color: "text-amber-500",
      onClick: onOpenMotorWarrantyCycle,
    },
    {
      id: "diff-base64-cron",
      cat: "tech",
      title: "So Sánh Line Diff, Base64 UTF-8 & Đọc Lịch Cron",
      desc: "Đối chiếu khác biệt từng dòng code/văn bản, mã hóa Base64 chuẩn tiếng Việt & tính 5 mốc Cron.",
      icon: Braces,
      color: "text-cyan-500",
      onClick: onOpenDiffBase64Cron,
    },
    {
      id: "matrix-truth-cramer",
      cat: "exam",
      title: "Ma Trận 2×2/3×3, Bảng Chân Trị & Hệ Cramer",
      desc: "Tính định thức det(A), nghịch đảo A⁻¹, lập bảng chân trị logic mệnh đề & giải hệ phương trình 2–3 ẩn.",
      icon: Table2,
      color: "text-indigo-500",
      onClick: onOpenMatrixTruthCramer,
    },
    {
      id: "rent-power-trip",
      cat: "life",
      title: "Chia Tiền Trọ, Tính Điện Máy Lạnh & Quỹ Chuyến Đi",
      desc: "Chia tiền phòng + điện nước gửi nhóm, ước tính điện thiết bị theo giờ & lập quỹ dã ngoại.",
      icon: Wallet,
      color: "text-emerald-500",
      onClick: onOpenRentPowerTrip,
    },
    {
      id: "uuid-slug-url",
      cat: "tech",
      title: "Sinh UUID/Token, Tiếng Việt → Slug & Ghép URL/UTM",
      desc: "Tạo UUID v4/NanoID/API Secret bảo mật, đổi tiếng Việt sang slug/biến code & ghép tham số URL.",
      icon: Lock,
      color: "text-violet-500",
      onClick: onOpenUuidSlugUrl,
    },
    {
      id: "physics-circuit-zscore",
      cat: "exam",
      title: "Mạch Điện Ohm, Đổi Đơn Vị Lý–Hóa & Z-Score",
      desc: "Giải nhanh U/I/R/P & điện trở nối tiếp–song song, đổi đơn vị khoa học và tra xác suất chuẩn Z.",
      icon: FlaskConical,
      color: "text-sky-500",
      onClick: onOpenPhysicsCircuitZscore,
    },
    {
      id: "series-complex-log",
      cat: "exam",
      title: "Cấp Số Cộng/Nhân, Số Phức & Logarit/Đổi Góc",
      desc: "Tính uₙ và tổng Sₙ của CSC/CSN, phép toán số phức a+bi, logₐ(b) & đổi góc Độ ↔ Radian ↔ π.",
      icon: Calculator,
      color: "text-blue-600",
      onClick: onOpenSeriesComplexLog,
    },
    {
      id: "macro-roomsplit-tz",
      cat: "life",
      title: "Macro Dinh Dưỡng, Chia Tiền Trọ & Giờ Họp Quốc Tế",
      desc: "Tính gram Protein/Carb/Fat mỗi ngày, tạo tin nhắn chia tiền trọ Zalo & đổi giờ họp từ UTC+7.",
      icon: Users,
      color: "text-emerald-500",
      onClick: onOpenMacroRoomSplitTz,
    },
    {
      id: "tree-regex-shades",
      cat: "tech",
      title: "Cây Thư Mục ASCII, Regex Replace & Dải Màu 100–900",
      desc: "Tạo sơ đồ cây thư mục README, tìm/thay thế hàng loạt bằng Regex & pha 9 bậc màu Tailwind.",
      icon: Braces,
      color: "text-violet-600",
      onClick: onOpenTreeRegexShades,
    },
    {
      id: "regression-ci-samplesize",
      cat: "exam",
      title: "Hồi Quy Tuyến Tính, Khoảng Tin Cậy & Cỡ Mẫu",
      desc: "Tính y = ax + b, tương quan r/R², khoảng tin cậy CI 95% & cỡ mẫu khảo sát Slovin/Cochran.",
      icon: Target,
      color: "text-cyan-600",
      onClick: onOpenRegressionCiSampleSize,
    },
    {
      id: "watt-picker-sleep90",
      cat: "life",
      title: "Tiền Điện Thiết Bị (W), Bốc Thăm & Ngủ 90 Phút",
      desc: "Tính chi phí điện điều hòa/PC theo Watt, quay số/xáo trộn thứ tự & tính giờ đi ngủ 90 phút.",
      icon: Sun,
      color: "text-amber-500",
      onClick: onOpenWattPickerSleep90,
    },
    {
      id: "semver-license-changelog",
      cat: "tech",
      title: "Tính SemVer, Giấy Phép SPDX & Tạo CHANGELOG.md",
      desc: "Kiểm tra range phiên bản ^/~ npm, tạo SPDX header giấy phép & sinh ghi chú GitHub Release.",
      icon: FileCheck2,
      color: "text-sky-600",
      onClick: onOpenSemverLicenseChangelog,
    },
    {
      id: "finance-npv-bep-margin",
      cat: "exam",
      title: "Tính NPV Dòng Tiền, Điểm Hòa Vốn & Margin/Markup",
      desc: "Chiết khấu dòng tiền NPV/PI, tính sản lượng hòa vốn BEP & phân biệt Gross Margin vs Markup.",
      icon: BarChart2,
      color: "text-emerald-600",
      onClick: onOpenFinanceNpvBepMargin,
    },
    {
      id: "unitprice-vat-52w",
      cat: "life",
      title: "So Sánh Giá Đơn Vị, Tính VAT & Tiết Kiệm 52 Tuần",
      desc: "Tìm gói mua hời nhất ở siêu thị, tách ngược VAT 8%/10% & đánh dấu thử thách 52 tuần.",
      icon: Scale,
      color: "text-emerald-500",
      onClick: onOpenUnitPriceVatSavings52,
    },
    {
      id: "svg-wave-clip-encode",
      cat: "tech",
      title: "Sóng SVG Wave, CSS clip-path & Mã Hóa HTML/URL",
      desc: "Tạo sóng SVG trang trí web, xem trước CSS clip-path polygon & đổi HTML Entities/URL 2 chiều.",
      icon: Sparkles,
      color: "text-indigo-600",
      onClick: onOpenSvgWaveClipEncode,
    },
    {
      id: "mermaid-latex-pitch",
      cat: "exam",
      title: "Sơ Đồ Mermaid, Mẫu LaTeX & Đồng Hồ Vấn Đáp",
      desc: "Tạo nhanh lưu đồ/ER Mermaid, copy công thức LaTeX báo cáo & bấm giờ tập bảo vệ đồ án.",
      icon: Presentation,
      color: "text-purple-500",
      onClick: onOpenMermaidLatexPitch,
    },
    {
      id: "size-download-loan",
      cat: "life",
      title: "Đổi Size Giày/Áo, Thời Gian Tải & So Sánh Trả Góp",
      desc: "Quy đổi size EU/US/UK/cm, tính thời gian tải file Mbps/GB & so sánh trả góp phẳng vs giảm dần.",
      icon: Wallet,
      color: "text-lime-600",
      onClick: onOpenSizeDownloadLoan,
    },
    {
      id: "git-ports-docker",
      cat: "tech",
      title: "Cứu Hộ Git, Cổng Mạng (Ports) & Docker Compose",
      desc: "Sổ tay lệnh Git xử lý sự cố nhanh, bảng cổng dịch vụ phổ biến & tạo nhanh docker-compose.yml.",
      icon: Wrench,
      color: "text-orange-600",
      onClick: onOpenGitPortsDocker,
    },
    {
      id: "molar-vector-const",
      cat: "exam",
      title: "Khối Lượng Mol, Vector 2D/3D & Hằng Số Lý/Hóa",
      desc: "Tính g/mol & % nguyên tố hóa học, tích vô hướng/có hướng vector & tra hằng số chuẩn SI.",
      icon: FlaskConical,
      color: "text-teal-600",
      onClick: onOpenMolarVectorConst,
    },
    {
      id: "compound-pace-recipe",
      cat: "life",
      title: "Lãi Kép Tích Lũy, Pace Chạy Bộ & Chia Khẩu Phần",
      desc: "Tính tăng trưởng lãi kép hàng tháng, đo Pace chạy bộ/calo & nhân chia nguyên liệu nấu ăn.",
      icon: Flame,
      color: "text-orange-500",
      onClick: onOpenCompoundPaceRecipe,
    },
    {
      id: "css-flex-shadow-tailwind",
      cat: "tech",
      title: "CSS Flexbox Live, Shadow/Gradient & Tailwind",
      desc: "Dựng bố cục Flexbox xem trước trực tiếp, tạo đổ bóng/gradient & tra nhanh Tailwind ↔ px/rem.",
      icon: LayoutGrid,
      color: "text-pink-500",
      onClick: onOpenCssFlexShadowTailwind,
    },
    {
      id: "bigo-hash-essay",
      cat: "exam",
      title: "Big-O Thuật Toán, Bảng Băm & Soát Lặp Từ Luận",
      desc: "Tra độ phức tạp DSA, mô phỏng đụng độ Hash Table & kiểm tra từ lặp/câu quá dài trong bài luận.",
      icon: Brain,
      color: "text-indigo-500",
      onClick: onOpenBigOHashEssay,
    },
    {
      id: "vnd-words-workdays-age",
      cat: "life",
      title: "Đổi Tiền Thành Chữ, Ngày Làm Việc & Tính Tuổi",
      desc: "Đọc số tiền VNĐ bằng chữ chuẩn biên lai, đếm ngày làm việc trừ T7/CN & đếm ngược sinh nhật.",
      icon: Banknote,
      color: "text-emerald-600",
      onClick: onOpenVndWordsWorkdays,
    },
    {
      id: "sql-dialect-join-norm",
      cat: "tech",
      title: "SQL Server ↔ PostgreSQL, JOIN & Chuẩn Hóa 1NF–3NF",
      desc: "Chuyển đổi cú pháp T-SQL/PostgreSQL, tra cứu mẫu JOIN/Index/ACID & chẩn đoán dạng chuẩn CSDL.",
      icon: Layers,
      color: "text-blue-500",
      onClick: onOpenSqlDialectJoinNorm,
    },
    {
      id: "ai-token-yaml-hash",
      cat: "tech",
      title: "Ước Tính Token AI, JSON ↔ YAML & Hash SHA",
      desc: "Đo token/chi phí prompt AI, chuyển JSON ↔ YAML cấu hình & tạo/so khớp mã băm SHA-256/512.",
      icon: Cpu,
      color: "text-fuchsia-500",
      onClick: onOpenAiTokenYamlHash,
    },
    {
      id: "weekly-168-budget-countdown",
      cat: "life",
      title: "Quỹ 168 Giờ/Tuần, Ngân Sách & Đếm Ngược Mốc",
      desc: "Kiểm toán giờ rảnh mỗi tuần, chia ngân sách 50/30/20 sinh viên & đếm ngược mốc sự kiện cá nhân.",
      icon: PiggyBank,
      color: "text-teal-500",
      onClick: onOpenWeekly168Budget,
    },
    {
      id: "prob-algebra-calc",
      cat: "exam",
      title: "Xác Suất (Nhị Thức/Bayes), Giải PT & Giải Tích",
      desc: "Tính Nhị thức, Poisson, định lý Bayes, giải PT bậc 2 / hệ 2 ẩn & tra công thức đạo hàm/tích phân.",
      icon: Calculator,
      color: "text-rose-500",
      onClick: onOpenProbAlgebraCalc,
    },
    {
      id: "evn-salary-unit",
      cat: "life",
      title: "Tiền Điện EVN vs Trọ, Lương Net & Đổi Đơn Vị",
      desc: "Tính hóa đơn điện 6 bậc EVN so với giá trọ, ước tính lương Gross → Net & đổi đơn vị đời sống.",
      icon: Zap,
      color: "text-yellow-500",
      onClick: onOpenEvnSalaryUnit,
    },
    {
      id: "json-ts-xml-symbols",
      cat: "tech",
      title: "JSON → TypeScript, XML/HTML & Ký Hiệu Toán",
      desc: "Sinh interface TypeScript từ JSON, định dạng/nén XML-HTML & copy nhanh ký hiệu toán/ASCII.",
      icon: Braces,
      color: "text-sky-500",
      onClick: onOpenJsonTsXmlSymbols,
    },
    {
      id: "curl-env-bitwise",
      cat: "tech",
      title: "Đổi cURL → fetch(), So Sánh .env & Bitwise",
      desc: "Chuyển lệnh cURL sang fetch() TS, soi thiếu biến môi trường Vercel & máy tính toán tử bit.",
      icon: Binary,
      color: "text-amber-500",
      onClick: onOpenCurlEnvBitwise,
    },
    {
      id: "wcag-gitignore-seo",
      cat: "tech",
      title: "Tương Phản WCAG, Tạo .gitignore & SEO",
      desc: "Chấm tỷ lệ tương phản màu AA/AAA, sinh .gitignore theo stack & xem trước Google SEO/robots.txt.",
      icon: Compass,
      color: "text-violet-500",
      onClick: onOpenWcagGitignoreSeo,
    },
    {
      id: "jwt-subnet-mock",
      cat: "tech",
      title: "Giải Mã JWT, Tính Subnet IPv4 & Mock Data",
      desc: "Giải mã Header/Payload JWT kiểm tra hạn exp, tính mạng con CIDR & sinh dữ liệu mẫu JSON/CSV.",
      icon: Lock,
      color: "text-emerald-500",
      onClick: onOpenJwtSubnetMock,
    },
    {
      id: "http-url-chmod",
      cat: "tech",
      title: "Tra Mã HTTP, Phân Tích URL/UTM & chmod",
      desc: "Tra cứu mã lỗi HTTP 2xx–5xx, tách query/gắn UTM cho link & tính quyền Linux chmod nhanh.",
      icon: ShieldAlert,
      color: "text-cyan-500",
      onClick: onOpenHttpUrlChmod,
    },
    {
      id: "csvjson-zscore-mic",
      cat: "tech",
      title: "Đổi CSV ↔ JSON, Z-Score & Chia Mic Nhóm",
      desc: "Chuyển bảng CSV/JSON 2 chiều, tính điểm chuẩn hóa Z-score & chia mốc thời gian thuyết trình nhóm.",
      icon: Table2,
      color: "text-blue-600",
      onClick: onOpenCsvJsonZscore,
    },
    {
      id: "sql-gcd-roman",
      cat: "tech",
      title: "Tạo SQL CRUD, ƯCLN/BCNN & Số La Mã",
      desc: "Sinh nhanh bộ lệnh PostgreSQL CRUD, tính GCD/LCM/thừa số nguyên tố & đổi số La Mã 2 chiều.",
      icon: Braces,
      color: "text-indigo-500",
      onClick: onOpenSqlGcd,
    },
    {
      id: "currency-tdee-geom",
      cat: "life",
      title: "Đổi Ngoại Tệ, Tính Calo TDEE & Hình Học 2D",
      desc: "Quy đổi USD/EUR/JPY/KRW ↔ VND tùy chỉnh tỷ giá, tính calo BMR/TDEE & phương trình đường thẳng 2 điểm.",
      icon: Wallet,
      color: "text-teal-500",
      onClick: onOpenCurrencyTdee,
    },
    {
      id: "textcase-fuel-installment",
      cat: "life",
      title: "Chữ HOA/thường, Tiền Xăng & Trả Góp",
      desc: "Chuẩn hóa chữ tiếng Việt & gộp dòng PDF, tính tiền xăng đi học tháng & ước lượng trả góp.",
      icon: FileText,
      color: "text-amber-600",
      onClick: onOpenTextCaseFuel,
    },
    {
      id: "bmi-savings-passphrase",
      cat: "life",
      title: "BMI & Nước, Tiết Kiệm Tháng & Passphrase",
      desc: "Tính BMI chuẩn châu Á & lượng nước uống, gửi góp hàng tháng & tạo mật khẩu cụm từ dễ nhớ.",
      icon: ShieldCheck,
      color: "text-rose-500",
      onClick: onOpenBmiPassphrase,
    },
    {
      id: "stats-matrix-units",
      cat: "exam",
      title: "Thống Kê Mẫu, Định Thức Ma Trận & Đơn Vị",
      desc: "Tính Mean/Median/StdDev, định thức ma trận 2×2 & 3×3 (det A) & đổi đơn vị khoa học.",
      icon: Calculator,
      color: "text-cyan-600",
      onClick: onOpenStatsMatrix,
    },
    {
      id: "ielts-hotkeys-percent",
      cat: "exam",
      title: "Tính Band IELTS, Phím Tắt & Phần Trăm",
      desc: "Tính Overall IELTS làm tròn chuẩn, tra phím tắt Word/Excel/VS Code & tính % 3 chế độ.",
      icon: Award,
      color: "text-indigo-600",
      onClick: onOpenIeltsPercent,
    },
    {
      id: "snippet-read-clubfund",
      cat: "life",
      title: "Kho Snippet, Thời Gian Đọc/Nghe & Quỹ Nhóm",
      desc: "Lưu mẫu chữ/lệnh copy 1 chạm, tính phút đọc/nghe audio & quản lý thu chi quỹ nhóm/CLB.",
      icon: Wallet,
      color: "text-emerald-500",
      onClick: onOpenSnippetFund,
    },
    {
      id: "cornell-datediff-aspect",
      cat: "exam",
      title: "Ghi Chú Cornell, Đếm Ngày & Tỷ Lệ 16:9",
      desc: "Tạo ghi chú Cornell chuẩn Markdown, đếm số ngày làm việc giữa 2 mốc & tính tỷ lệ khung hình.",
      icon: BookOpen,
      color: "text-emerald-600",
      onClick: onOpenCornellAspect,
    },
    {
      id: "cron-math-datefmt",
      cat: "tech",
      title: "Biểu Thức Cron, PT Bậc 2 & Đổi Ngày",
      desc: "Tạo & giải nghĩa lịch Cron Vercel/GitHub, giải PT bậc 2 / hệ 2 ẩn & xuất 5 định dạng ngày.",
      icon: Clock,
      color: "text-sky-600",
      onClick: onOpenCronMath,
    },
    {
      id: "diff-pxrem-comb",
      cat: "tech",
      title: "So Sánh Văn Bản, Đổi px/rem & Tổ Hợp nCr",
      desc: "So sánh khác biệt 2 bản thảo/code, đổi px ↔ rem Tailwind & tính n!, nPr, nCr chính xác.",
      icon: Calculator,
      color: "text-purple-500",
      onClick: onOpenDiffPxRem,
    },
    {
      id: "git-stopwatch-discount",
      cat: "tech",
      title: "Git Commit Chuẩn, Bấm Giờ Lap & Giảm Giá",
      desc: "Tạo lệnh Git Conventional Commits, đồng hồ bấm giờ thuyết trình có Lap & tính bill giảm giá.",
      icon: Timer,
      color: "text-orange-500",
      onClick: onOpenGitStopwatch,
    },
    {
      id: "readme-dorm-creditload",
      cat: "tech",
      title: "Tạo README.md, Điện Nước Trọ & Tải Tín Chỉ",
      desc: "Tạo nhanh README.md GitHub, chia hóa đơn điện nước phòng trọ & tính tải tự học theo số tín chỉ.",
      icon: FileText,
      color: "text-blue-600",
      onClick: onOpenReadmeDorm,
    },
    {
      id: "mdtable-unix-logic",
      cat: "tech",
      title: "Bảng Markdown, Unix Timestamp & Chân Trị",
      desc: "Tạo bảng Markdown căn lề chuẩn, đổi Unix timestamp ↔ giờ VN & bảng chân trị logic.",
      icon: Table2,
      color: "text-teal-600",
      onClick: onOpenMdTableUnix,
    },
    {
      id: "json-base64-uuid-slug",
      cat: "tech",
      title: "JSON Formatter, Base64/URL & UUID/Slug",
      desc: "Làm đẹp/kiểm tra lỗi JSON, mã hóa Base64 UTF-8/URL & tạo hàng loạt UUID v4 + Slug tiếng Việt.",
      icon: Braces,
      color: "text-blue-500",
      onClick: onOpenJsonCodec,
    },
    {
      id: "tuition-intern-email-bio",
      cat: "life",
      title: "Học Phí Tín Chỉ, Email Thực Tập & Bio",
      desc: "Tính học phí theo TC lý thuyết/thực hành, tạo email xin thực tập VN/EN & đo ký tự Bio.",
      icon: Banknote,
      color: "text-emerald-600",
      onClick: onOpenTuitionEmail,
    },
    {
      id: "list-toc-difficulty",
      cat: "tech",
      title: "Xử Lý Danh Sách, Mục Lục MD & Độ Khó",
      desc: "Lọc trùng & xếp A–Z tiếng Việt, tạo mục lục Markdown tự động & chia giờ ôn theo độ khó.",
      icon: ListFilter,
      color: "text-cyan-600",
      onClick: onOpenListToc,
    },
    {
      id: "final-target-weights-essay",
      cat: "exam",
      title: "Điểm Cuối Kỳ Cần Đạt, Trọng Số & Giờ Tự Luận",
      desc: "Tính cần thi mấy điểm để đạt A/B+, tính trung bình nhiều cột & chia giờ thi tự luận theo điểm.",
      icon: Target,
      color: "text-rose-600",
      onClick: onOpenFinalTarget,
    },
    {
      id: "wpm-caffeine-energy",
      cat: "life",
      title: "Gõ Phím WPM, Giờ Ngưng Caffeine & Nhịp Học",
      desc: "Đo tốc độ gõ tiếng Việt WPM, tính giờ ngưng cà phê ngủ ngon & chia khung học theo năng lượng.",
      icon: Coffee,
      color: "text-amber-600",
      onClick: onOpenWpmCaffeine,
    },
    {
      id: "base-pass-color-wcag",
      cat: "tech",
      title: "Hệ Cơ Số, Độ Mạnh Mật Khẩu & Màu WCAG",
      desc: "Chuyển đổi BIN/OCT/DEC/HEX, đo entropy mật khẩu offline & đổi màu HEX/RGB/HSL chuẩn WCAG.",
      icon: Binary,
      color: "text-indigo-500",
      onClick: onOpenBaseColorPass,
    },
    {
      id: "devenv-video-regex",
      cat: "tech",
      title: "Checklist Deploy, Video Demo & Regex/HTTP",
      desc: "Soát 8 bước deploy Git/Vercel, tính dung lượng video MP4 & copy nhanh Regex + mã HTTP.",
      icon: ShieldCheck,
      color: "text-sky-500",
      onClick: onOpenDevEnvRegex,
    },
    {
      id: "examroom-lab-fv",
      cat: "exam",
      title: "Đồ Phòng Thi, Sai Số Lab & Tính FV/PV",
      desc: "Checklist 10 món vào phòng thi, tính sai số thí nghiệm Δx/δ% & lãi kép FV/PV.",
      icon: FlaskConical,
      color: "text-emerald-500",
      onClick: onOpenExamRoomLab,
    },
    {
      id: "drl-7day-msg",
      cat: "exam",
      title: "Điểm Rèn Luyện, Lịch Ôn 7 Ngày & Tin Nhắn",
      desc: "Tự chấm ĐRL 5 tiêu chí (thang 100), tạo lịch ôn 7 ngày trước giờ G & mẫu tin nhắn học đường.",
      icon: Award,
      color: "text-amber-500",
      onClick: onOpenDrlSevenDay,
    },
    {
      id: "intern-word-lms",
      cat: "life",
      title: "Săn Thực Tập, Giới Hạn Từ & Dung Lượng LMS",
      desc: "Theo dõi hồ sơ thực tập/học bổng, kiểm tra Min–Max từ tiểu luận & đổi dung lượng upload LMS.",
      icon: Briefcase,
      color: "text-violet-500",
      onClick: onOpenInternSprint,
    },
    {
      id: "study-balance-teams",
      cat: "life",
      title: "Quỹ 168 Giờ/Tuần, Tích Lũy & Chia Nhóm",
      desc: "Cân bằng quỹ 168h/tuần, tính tích lũy thói quen 21-66-90 ngày & bốc thăm chia nhóm công bằng.",
      icon: Scale,
      color: "text-cyan-500",
      onClick: onOpenStudyBalance,
    },
    {
      id: "outline-lang-cv",
      cat: "exam",
      title: "Đề Cương Checklist, Ngoại Ngữ & Soát CV",
      desc: "Biến mục lục ôn thi thành checklist, tính ngày đạt IELTS/TOEIC/JLPT & rà 10 tiêu chí CV thực tập.",
      icon: ListChecks,
      color: "text-emerald-500",
      onClick: onOpenOutlineLangCv,
    },
    {
      id: "quiz-slide-reading",
      cat: "exam",
      title: "Nhịp Trắc Nghiệm, Mật Độ Slide & Lịch Đọc Sách",
      desc: "Canh giây/câu khi thi trắc nghiệm, soát tường chữ slide 6×6 & tính ngày đọc xong giáo trình.",
      icon: Timer,
      color: "text-rose-500",
      onClick: onOpenQuizPacer,
    },
    {
      id: "citation-budget-thesis",
      cat: "exam",
      title: "Trích Dẫn APA/IEEE, Hạn Mức Ngày & Soát Đồ Án",
      desc: "Tạo trích dẫn APA 7 / IEEE chuẩn, chia hạn mức chi tiêu sinh viên mỗi ngày & 12 bước soát đồ án.",
      icon: BookMarked,
      color: "text-amber-500",
      onClick: onOpenCitationBudget,
    },
    {
      id: "filenamer-videospeed",
      cat: "tech",
      title: "Đặt Tên File Nộp Bài, Tốc Độ Video & Nhịp Slide",
      desc: "Tạo tên file không dấu chuẩn học thuật, tính giờ xem video 1.5x–2x & chia nhịp slide thuyết trình.",
      icon: FileText,
      color: "text-teal-500",
      onClick: onOpenFileNamer,
    },
    {
      id: "credit-attendance",
      cat: "exam",
      title: "Tiến Độ Tín Chỉ, Chuyên Cần & Đổi Điểm",
      desc: "Tính % tín chỉ tốt nghiệp từ bảng Điểm, số buổi nghỉ an toàn chống cấm thi & đổi điểm 10 ↔ 4.0.",
      icon: GraduationCap,
      color: "text-indigo-500",
      onClick: onOpenCreditAttendance,
    },
    {
      id: "scholarpalette",
      cat: "life",
      title: "Xét Học Bổng, Phối Màu Slide & Ngủ 90 Phút",
      desc: "Đối chiếu ngưỡng học bổng GPA+ĐRL, chép bảng màu HEX PowerPoint & báo thức 90p",
      icon: GraduationCap,
      color: "text-blue-600",
      onClick: onOpenScholarshipPalette,
    },
    {
      id: "logbookscore",
      cat: "exam",
      title: "Phong Độ Tuần, Nhật Ký Thực Tập & Đổi Giờ VN",
      desc: "Chấm điểm phong độ S/A/B/C từ dữ liệu thật, nhật ký thực tập & đổi giờ quốc tế",
      icon: Trophy,
      color: "text-amber-500",
      onClick: onOpenLogbookScore,
    },
    {
      id: "racipaper",
      cat: "tech",
      title: "Ma Trận RACI, Tóm Tắt Bài Báo & Tiền In Ấn",
      desc: "Phân vai đồ án RACI, lưu thẻ tóm tắt bài báo vào Ghi chú & dự trù tiền in",
      icon: FileCheck2,
      color: "text-emerald-600",
      onClick: onOpenRaciPaper,
    },
    {
      id: "backlogstats",
      cat: "exam",
      title: "Học Bù, Thống Kê Nhanh & Đề Xuất Đồ Án",
      desc: "Chia chỉ tiêu xóa nợ bài tập, tính Mean/Median/StdDev & tạo bản pitch 1 trang",
      icon: Rocket,
      color: "text-indigo-500",
      onClick: onOpenBacklogStats,
    },
    {
      id: "starpeer",
      cat: "tech",
      title: "Phỏng Vấn STAR, Chấm Điểm Chéo & Dọn Link",
      desc: "Kho câu chuyện phỏng vấn STAR, chia điểm đóng góp nhóm & xóa mã theo dõi link",
      icon: Award,
      color: "text-purple-600",
      onClick: onOpenStarPeer,
    },
    {
      id: "installmentemail",
      cat: "life",
      title: "Tính Trả Góp, Soạn Email & Điểm Ngoại Ngữ",
      desc: "Tính tiền góp laptop/học phí, tạo email xin nghỉ/thực tập & đổi IELTS/TOEIC",
      icon: Mail,
      color: "text-blue-600",
      onClick: onOpenInstallmentEmail,
    },
    {
      id: "parttimetext",
      cat: "life",
      title: "Ca Làm Thêm, Sáng Ngày Thi & Xử Lý Chữ VN",
      desc: "Tính thu nhập part-time, tính ngược giờ dậy sáng thi & dọn chữ copy từ PDF",
      icon: Briefcase,
      color: "text-amber-600",
      onClick: onOpenPartTimeText,
    },
    {
      id: "spaceddaily",
      cat: "exam",
      title: "Ôn Lặp 1-3-7-14-30, Hạn Mức Ngày & Phím Tắt SV",
      desc: "Lịch ôn ngắt quãng 5 mốc, tính tiền tiêu an toàn mỗi ngày & phím tắt Word/Excel/VS Code",
      icon: Repeat,
      color: "text-emerald-600",
      onClick: onOpenSpacedDaily,
    },
    {
      id: "energycurve",
      cat: "life",
      title: "Nhịp Sinh Học, Điểm Cộng/Curve & Hành Lý",
      desc: "Xếp lịch học theo giờ tỉnh táo nhất, ước lượng điểm cộng/curve & checklist đi xa",
      icon: Sun,
      color: "text-amber-500",
      onClick: onOpenEnergyCurve,
    },
    {
      id: "sprintessay",
      cat: "exam",
      title: "Lưới Ôn 14 Ngày, Soát Tiểu Luận & Chia Tiền Nhóm",
      desc: "Lưới D-14 → D-1, phát hiện câu dài/từ lặp tiểu luận & rút gọn chuyển khoản nhóm",
      icon: CalendarDays,
      color: "text-cyan-600",
      onClick: onOpenSprintEssay,
    },
    {
      id: "savingspass",
      cat: "life",
      title: "Quỹ Dự Phòng, Tạo Mật Khẩu & Soát Nộp Bài",
      desc: "Lộ trình tiết kiệm sinh viên, tạo mật khẩu an toàn cục bộ & checklist 8 bước nộp bài",
      icon: PiggyBank,
      color: "text-pink-600",
      onClick: onOpenSavingsPass,
    },
    {
      id: "freegap",
      cat: "exam",
      title: "Giờ trống TKB, Ôn Feynman 4 Bước & Uống nước",
      desc: "Quét khoảng trống tự học từ TKB, tự giảng Feynman lưu Ghi chú & đếm ly nước",
      icon: Brain,
      color: "text-sky-500",
      onClick: onOpenFreeGap,
    },
    {
      id: "teamslot",
      cat: "life",
      title: "Tìm Giờ Họp Nhóm, Sẵn sàng Thi & Đổi Đơn vị",
      desc: "Chốt lịch rảnh chung cả nhóm, chấm điểm sẵn sàng trước thi & quy đổi đơn vị",
      icon: CalendarSearch,
      color: "text-emerald-600",
      onClick: onOpenTeamSlot,
    },
    {
      id: "eveningtable",
      cat: "life",
      title: "Phản tư Cuối ngày, Đếm ngược & Đổi Bảng",
      desc: "Chốt 3 câu cuối ngày, ghim mốc bảo vệ/học bổng & đổi CSV/Excel sang Markdown",
      icon: Table2,
      color: "text-teal-600",
      onClick: onOpenEveningTable,
    },
    {
      id: "pacebulk",
      cat: "exam",
      title: "Tốc độ Học, Tạo Flashcard Nhanh & So sánh Trọng số",
      desc: "Tính ngày xong video/PDF, dán tạo hàng loạt thẻ Flashcard & bảng chấm điểm",
      icon: Layers,
      color: "text-violet-600",
      onClick: onOpenPaceBulk,
    },
    {
      id: "groupcpa",
      cat: "tech",
      title: "Chia việc Nhóm, Kéo CPA & Mẫu Tra Nhanh",
      desc: "Quản lý tiến độ bài tập lớn Markdown, tính tín chỉ kéo CPA & kho định lý/code",
      icon: Users,
      color: "text-indigo-600",
      onClick: onOpenGroupCpa,
    },
    {
      id: "deadlinesim",
      cat: "exam",
      title: "Radar Hạn chót, Trang sách & Phòng thi thử",
      desc: "Gom mọi hạn chót Todo/Thi/Mục tiêu, đánh dấu trang PDF & mô phỏng phòng thi 50 câu",
      icon: Radar,
      color: "text-sky-600",
      onClick: onOpenDeadlineSim,
    },
    {
      id: "rehearsalguard",
      cat: "exam",
      title: "Tập Thuyết Trình, Chống Rớt Môn & Đọc chính tả",
      desc: "Đồng hồ chia chặng slide + Cue Cards, tính điểm tối thiểu cuối kỳ & ghi chú giọng nói",
      icon: ShieldAlert,
      color: "text-rose-500",
      onClick: onOpenRehearsalGuard,
    },
    {
      id: "microbreak",
      cat: "life",
      title: "Nghỉ 2p, Mốc thi 7-3-1 & Đếm từ/Nói",
      desc: "Hướng dẫn nghỉ giải lao 2 phút, mốc ôn thi D-7/D-3/D-1 & tính phút thuyết trình",
      icon: Coffee,
      color: "text-amber-600",
      onClick: onOpenMicroBreak,
    },
    {
      id: "cramreport",
      cat: "exam",
      title: "Ôn cấp tốc 15p, Time-Blocking & Báo cáo Tuần",
      desc: "Luyện Flashcard + Lỗi sai 15 phút, khóa giờ học 24h & xuất báo cáo A4/MD",
      icon: Flame,
      color: "text-orange-500",
      onClick: onOpenCramReport,
    },
    {
      id: "rubricqa",
      cat: "exam",
      title: "Khởi động 5p, Rubric, Sổ hỏi GV, Lịch thi A4 & Múi giờ",
      desc: "Phá lười 5 phút, tự chấm điểm đồ án, hỏi đáp giảng viên & giờ thế giới",
      icon: Compass,
      color: "text-emerald-500",
      onClick: onOpenRubricQa,
    },
    {
      id: "prosuite",
      cat: "exam",
      title: "Thuyết trình, Tiểu luận, Eisenhower & Học bổng",
      desc: "Teleprompter, Soát bài, Ma trận 4 ô, Ngủ 90p & Thẻ PNG",
      icon: Presentation,
      color: "text-indigo-500",
      onClick: onOpenProSuite,
    },
    {
      id: "toolkit",
      cat: "exam",
      title: "Bộ công cụ Ôn thi thực chiến",
      desc: "Phiếu A4, Làm đề, So sánh, D-14, Chống cấm thi & Chốt ngày",
      icon: ClipboardCheck,
      color: "text-emerald-600",
      onClick: onOpenToolkit,
    },
    {
      id: "allocator",
      cat: "exam",
      title: "Sổ tay Công thức & Phân bổ giờ ôn",
      desc: "Lưu công thức theo môn & chia giờ ôn theo độ tự tin",
      icon: BookMarked,
      color: "text-amber-500",
      onClick: onOpenAllocator,
    },
    {
      id: "whiteboard",
      cat: "tech",
      title: "Bảng Nháp Vẽ tay (Whiteboard)",
      desc: "Vẽ sơ đồ cây CTDL, lưu đồ, nháp toán & lưu ảnh PNG",
      icon: PenTool,
      color: "text-rose-500",
      onClick: onOpenWhiteboard,
    },
    {
      id: "utils",
      cat: "life",
      title: "Tiện ích Sinh viên",
      desc: "Trích dẫn APA/IEEE, Lịch 1 ngày, Chia tiền nhóm, Cà phê",
      icon: Wrench,
      color: "text-violet-500",
      onClick: onOpenUtils,
    },
    {
      id: "techlab",
      cat: "tech",
      title: "Phòng Lab Kỹ thuật, Big-O, Tài chính & JSON",
      desc: "Hệ cơ số DEC/BIN/HEX, Big-O TLE, Lãi kép FV/PV & JSON",
      icon: Cpu,
      color: "text-teal-500",
      onClick: onOpenTechLab,
    },
    {
      id: "pacer",
      cat: "exam",
      title: "Chia chặng Bài thi, Biên bản Họp & Kho Lệnh",
      desc: "Đồng hồ nhiều phần thi, Biên bản Markdown & Lệnh Git/SQL",
      icon: Timer,
      color: "text-orange-500",
      onClick: onOpenPacer,
    },
    {
      id: "portals",
      cat: "life",
      title: "Cổng Học tập, Ảnh Kế hoạch & Mốc Ghi chú",
      desc: "Ghim link trường/LMS, xuất ảnh Checklist PNG, mốc ghi chú & so sánh tuần",
      icon: Bookmark,
      color: "text-blue-500",
      onClick: onOpenPortals,
    },
    {
      id: "mindread",
      cat: "exam",
      title: "Đọc nhanh RSVP, Từ vựng, Sơ đồ Cây & Bốc thăm",
      desc: "Đọc 200-600 WPM, phát âm từ vựng, cây tư duy & chia nhóm",
      icon: Zap,
      color: "text-fuchsia-500",
      onClick: onOpenMindRead,
    },
    {
      id: "lifepin",
      cat: "life",
      title: "Tiến độ Học kỳ, Hũ Tiết kiệm, Hít thở & Khóa PIN",
      desc: "Thanh tiến độ kỳ học, mục tiêu tiết kiệm, thở 4-7-8 & PIN 4 số",
      icon: Lock,
      color: "text-emerald-600",
      onClick: onOpenLifePin,
    },
    {
      id: "wrapped",
      cat: "tech",
      title: "Tổng kết Học kỳ, So sánh Văn bản & Xoay vòng Nhóm",
      desc: "Xuất ảnh Semester Wrapped PNG, Diff 2 bản nháp & Lịch trực nhóm",
      icon: Sparkles,
      color: "text-purple-500",
      onClick: onOpenWrappedDiff,
    },
    {
      id: "academichub",
      cat: "life",
      title: "Hiệu suất Điểm, Ngân sách 50/30/20, Mẫu Email & Hành chính",
      desc: "Giờ học ↔ GPA, chia quỹ tháng, mẫu email SV, hạn tín chỉ & thẻ share PNG",
      icon: BarChart2,
      color: "text-cyan-600",
      onClick: onOpenAcademicHub,
    },
    {
      id: "sticky",
      cat: "life",
      title: "Giấy nhớ Dán nổi (Sticky Notes)",
      desc: "Ghi chú dán nhanh màu pastel ngay góc màn hình",
      icon: StickyNote,
      color: "text-yellow-500",
      onClick: onToggleSticky,
    },
    {
      id: "media",
      cat: "life",
      title: "Trình phát Nhạc Tập trung",
      desc: "Tìm 30 kết quả, Lặp 1, Hàng đợi, Spotify/SoundCloud & Âm nền offline",
      icon: Music2,
      color: "text-pink-500",
      onClick: onToggleMedia,
    },
    {
      id: "standby",
      cat: "life",
      title: "Đồng hồ để bàn chờ (Alt+S)",
      desc: "Màn hình chờ tối giản kèm đếm ngược kỳ thi gần nhất",
      icon: Monitor,
      color: "text-cyan-500",
      onClick: onOpenStandby,
    },
  ];

  const qNorm = normVi(query.trim());
  const filteredActions = actions
    .filter((a) => {
      if (category === "pinned" && !pinned.includes(a.id)) return false;
      if (category !== "all" && category !== "pinned" && a.cat !== category) return false;
      if (qNorm && !normVi(`${a.title} ${a.desc}`).includes(qNorm)) return false;
      return true;
    })
    .sort((a, b) => {
      const pa = pinned.includes(a.id) ? 0 : 1;
      const pb = pinned.includes(b.id) ? 0 : 1;
      if (pa !== pb) return pa - pb;
      if (sortAZ) return a.title.localeCompare(b.title, 'vi');
      return 0;
    });

  const runAction = (act: (typeof actions)[number]) => {
    const nextRec = [act.id, ...recentIds.filter((x) => x !== act.id)].slice(0, 4);
    setRecentIds(nextRec);
    try {
      localStorage.setItem(RECENT_KEY, JSON.stringify(nextRec));
    } catch {
      // ignore
    }
    onClose();
    act.onClick();
  };

  const recentTools = recentIds
    .map((id) => actions.find((a) => a.id === id))
    .filter((a): a is (typeof actions)[number] => Boolean(a));

  const catCounts: Record<DockCategory, number> = {
    all: actions.length,
    pinned: actions.filter((a) => pinned.includes(a.id)).length,
    exam: actions.filter((a) => a.cat === "exam").length,
    tech: actions.filter((a) => a.cat === "tech").length,
    life: actions.filter((a) => a.cat === "life").length,
  };

  return (
    <div
      className="no-print fixed inset-0 z-[75] flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="kf-modal-in max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
          <div className="flex items-center gap-2">
            <LayoutGrid className="h-4 w-4 text-[var(--accent)]" />
            <div>
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                Kho Công cụ Học tập (Study Dock · Alt+T)
              </h3>
              <p className="text-[11px] text-[var(--text-muted)]">
                Gõ để tìm nhanh hoặc nhấn sao ⭐ để ghim công cụ lên đầu.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose} aria-label="Đóng" title="Đóng (Esc)"
            className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* SEARCH + CATEGORY PILLS */}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <div className="flex min-w-[180px] flex-1 items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5">
            <Search className="h-3.5 w-3.5 text-[var(--text-muted)]" />
            <input
              type="text"
              autoFocus
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setSelectedIdx(0);
              }}
              onKeyDown={(e) => {
                if (filteredActions.length === 0) return;
                if (e.key === "ArrowDown") {
                  e.preventDefault();
                  setSelectedIdx((i) => (i + 1) % filteredActions.length);
                } else if (e.key === "ArrowUp") {
                  e.preventDefault();
                  setSelectedIdx((i) => (i - 1 + filteredActions.length) % filteredActions.length);
                } else if (e.key === "Enter") {
                  e.preventDefault();
                  const pick = filteredActions[selectedIdx] ?? filteredActions[0];
                  if (pick) runAction(pick);
                }
              }}
              ref={searchInputRef}
              placeholder="Tìm công cụ (VD: email, vẽ, nhạc, gpa, rubric)..."
              className="w-full bg-transparent text-xs text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)]"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setSelectedIdx(0);
                }}
                aria-label="Xóa từ khóa"
                title="Xóa từ khóa"
                className="text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-1 text-[11px] font-medium">
            {(
              [
                ["all", "Tất cả"],
                ["pinned", "Đã ghim ⭐"],
                ["exam", "Ôn thi"],
                ["tech", "Kỹ thuật"],
                ["life", "Đời sống"],
              ] as const
            ).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                onClick={() => { setCategory(k); setSelectedIdx(0); }}
                className={`rounded-lg border px-2 py-1 ${
                  category === k
                    ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]"
                }`}
              >
                {lbl} ({catCounts[k]})
              </button>
            ))}
            <button
              type="button"
              onClick={() => setCompactGrid((v) => !v)}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 text-[var(--text-secondary)] hover:border-[var(--accent)]"
              title="Đổi kiểu hiển thị 2 cột chi tiết / 3 cột gọn"
            >
              {compactGrid ? "3 cột" : "2 cột"}
            </button>
            <button
              type="button"
              onClick={() => setSortAZ((v) => !v)}
              className={`rounded-lg border px-2 py-1 ${
                sortAZ
                  ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                  : "border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]"
              }`}
              title="Sắp xếp công cụ theo thứ tự A–Z"
            >
              A–Z
            </button>
          </div>
        </div>

        {recentTools.length > 0 && !query.trim() && (
          <div className="mt-3 flex flex-wrap items-center gap-1.5 rounded-xl bg-[var(--bg-elevated)]/70 px-3 py-2 text-[11px]">
            <span className="inline-flex items-center gap-1 font-semibold text-[var(--text-muted)]">
              <Clock className="h-3 w-3" /> Vừa dùng:
            </span>
            {recentTools.map((rt) => (
              <button
                key={`rec-${rt.id}`}
                type="button"
                onClick={() => runAction(rt)}
                className="max-w-[180px] truncate rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-0.5 text-[10px] font-semibold hover:border-[var(--accent)] hover:text-[var(--accent)]"
              >
                {rt.title}
              </button>
            ))}
          </div>
        )}

        <div className={`mt-3 grid gap-2 ${compactGrid ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}>
          {filteredActions.length === 0 ? (
            <div className="col-span-full flex flex-col items-center gap-2 py-6 text-center text-xs text-[var(--text-muted)]">
              <p>Không tìm thấy công cụ nào khớp với bộ lọc hiện tại.</p>
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setCategory("all");
                }}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1 text-[11px] font-semibold text-[var(--accent)] hover:border-[var(--accent)]"
              >
                Xóa bộ lọc
              </button>
            </div>
          ) : (
            filteredActions.map((act, idx) => {
              const Icon = act.icon;
              const isPinned = pinned.includes(act.id);
              return (
                <div
                  key={act.id}
                  className={`relative flex items-start gap-3 rounded-xl border p-3 transition hover:border-[var(--accent)] hover:bg-[var(--accent-soft)]/40 ${
                    idx === selectedIdx
                      ? "border-[var(--accent)] bg-[var(--accent-soft)]/50"
                      : isPinned
                      ? "border-amber-500/40 bg-amber-500/5"
                      : "border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => runAction(act)}
                    className="flex min-w-0 flex-1 items-start gap-3 text-left"
                  >
                    <div className={`mt-0.5 rounded-lg bg-[var(--bg-surface)] p-2 ${act.color}`}>
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1 pr-5">
                      <div className="text-xs font-semibold text-[var(--text-primary)]">{act.title}</div>
                      <div className="mt-0.5 text-[11px] text-[var(--text-muted)]">{act.desc}</div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => togglePin(act.id)}
                    title={isPinned ? "Bỏ ghim" : "Ghim lên đầu"}
                    className={`absolute right-2.5 top-2.5 rounded p-1 transition ${
                      isPinned ? "text-amber-500" : "text-[var(--text-muted)] opacity-50 hover:opacity-100"
                    }`}
                  >
                    <Star className={`h-3.5 w-3.5 ${isPinned ? "fill-amber-500" : ""}`} />
                  </button>
                </div>
              );
            })
          )}
        </div>
        <div className="mt-3 flex items-center justify-between border-t border-[var(--border-subtle)] pt-2 text-[10px] text-[var(--text-muted)]">
          <span>/ tìm nhanh · ↑ ↓ chọn · Enter mở · Esc đóng</span>
          <span>{filteredActions.length} công cụ</span>
        </div>
      </div>
    </div>
  );
}
