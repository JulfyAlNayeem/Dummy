import { useState, useMemo, JSX } from "react";
import { ArrowLeft, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  useGetCalendarStatusQuery,
  useGetSubmissionsQuery,
} from "@/redux/api/formApi";
import { useUserAuth } from "@/context-reducer/UserAuthContext";
import SubmissionReviewer from "./SubmissionReviewer";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const COLOR_MAP = {
  green: { bg: "bg-green-500", ring: "ring-green-400", text: "text-green-400", label: "All accepted" },
  yellow: { bg: "bg-yellow-500", ring: "ring-yellow-400", text: "text-yellow-400", label: "Partially accepted" },
  red: { bg: "bg-red-500", ring: "ring-red-400", text: "text-red-400", label: "Past due, not submitted" },
  gray: { bg: "bg-gray-500", ring: "ring-gray-400", text: "text-gray-400", label: "Pending review" },
};

/**
 * Calendar Status view for a form assignment.
 * Shows a month grid with color-coded days.
 */
const CalendarStatus = ({ assignment, onClose }: any): JSX.Element => {
  const { user }: any = useUserAuth();
  const now = new Date();
  const todayDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  const [year, setYear] = useState<number>(now.getFullYear());
  const [month, setMonth] = useState<number>(now.getMonth());
  const assignees = (assignment.assignees || [])
    .map((assignee: any) => ({
      id: typeof assignee === "string"
        ? assignee
        : assignee._id || assignee.userId || assignee.user?._id,
      name: typeof assignee === "string"
        ? "User"
        : assignee.name || assignee.user?.name || "User",
    }))
    .filter((assignee: any) => assignee.id);
  const isAssigner =
    (assignment.reviewer?._id ||
      assignment.reviewer ||
      assignment.assigner?._id ||
      assignment.assigner ||
      assignment.assignedBy?._id)
      ?.toString() === user?._id?.toString();
  const [selectedSubmitterId, setSelectedSubmitterId] = useState<string>(
    assignees[0]?.id || ""
  );
  const [selectedSubmissionId, setSelectedSubmissionId] = useState<string | null>(
    null
  );

  // Date range for the displayed month
  const startDate = `${year}-${String(month + 1).padStart(2, "0")}-01`;
  const lastDay = new Date(year, month + 1, 0).getDate();
  const endDate = `${year}-${String(month + 1).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;

  const { data, isLoading }: any = useGetCalendarStatusQuery({
    assignmentId: assignment._id,
    startDate,
    endDate,
    submitterId: isAssigner ? selectedSubmitterId : undefined,
  });
  const {
    data: submissionsData,
    isLoading: isSubmissionsLoading,
    isError: isSubmissionsError,
  }: any = useGetSubmissionsQuery(
    {
      assignmentId: assignment._id,
      submitterId: isAssigner ? selectedSubmitterId : undefined,
    },
    { skip: isAssigner && !selectedSubmitterId }
  );

  const calendarEntries = data?.calendar || [];
  const submissions = submissionsData?.submissions || [];
  const submissionByDate = useMemo(() => {
    const map = new Map();
    submissions.forEach((submission: any) => {
      const date = new Date(submission.dueDate).toISOString().slice(0, 10);
      map.set(date, submission._id);
    });
    return map;
  }, [submissions]);
  const pastDueEntries = calendarEntries.filter(
    (entry) => entry.date < todayDate
  );
  const notFilledDays = pastDueEntries.filter(
    (entry) => entry.status === "not_submitted"
  ).length;
  const filledDays = pastDueEntries.length - notFilledDays;
  const pastDuePercentage = pastDueEntries.length
    ? Math.round((notFilledDays / pastDueEntries.length) * 100)
    : 0;
  const allAcceptedPercentage = submissions.length
    ? Math.round(
        (submissions.filter((submission) => submission.status === "accepted")
          .length /
          submissions.length) *
          100
      )
    : 0;
  const partiallyAcceptedPercentage = submissions.length
    ? Math.round(
        (submissions.filter(
          (submission) => submission.status === "partially_accepted"
        ).length /
          submissions.length) *
          100
      )
    : 0;

  // Build date → color map
  const dateColorMap = useMemo(() => {
    const map = {};
    calendarEntries.forEach((entry) => {
      map[entry.date] = entry.color;
    });
    return map;
  }, [calendarEntries]);

  // Build calendar grid
  const firstDayOfMonth = new Date(year, month, 1).getDay();
  const totalDays = lastDay;
  const weeks = [];
  let currentWeek = new Array(firstDayOfMonth).fill(null);

  for (let day = 1; day <= totalDays; day++) {
    currentWeek.push(day);
    if (currentWeek.length === 7) {
      weeks.push(currentWeek);
      currentWeek = [];
    }
  }
  if (currentWeek.length > 0) {
    while (currentWeek.length < 7) currentWeek.push(null);
    weeks.push(currentWeek);
  }

  const prevMonth = () => {
    if (month === 0) { setMonth(11); setYear(year - 1); }
    else setMonth(month - 1);
  };

  const nextMonth = () => {
    if (month === 11) { setMonth(0); setYear(year + 1); }
    else setMonth(month + 1);
  };

  if (selectedSubmissionId) {
    return (
      <SubmissionReviewer
        assignment={assignment}
        onClose={onClose}
        readOnly={!isAssigner}
        initialSubmissionId={selectedSubmissionId}
        onBackToCalendar={() => setSelectedSubmissionId(null)}
      />
    );
  }

  return (
    <div className="flex h-full min-h-0 max-w-full flex-col bg-gray-900 text-gray-100">
      {/* Header */}
      <div className="flex items-center gap-3 p-4 border-b border-gray-700">
        <Button
          variant="ghost"
          size="sm"
          className="p-2 hover:bg-white/10"
          onClick={onClose}
        >
          <ArrowLeft className="h-5 w-5 text-gray-100" />
        </Button>
        <h2 className="text-lg font-semibold text-gray-100 flex-1">
          Calendar — {assignment.form?.name || "Form"}
        </h2>
      </div>

      {/* Month Navigation */}
      <div className="flex items-center justify-between px-6 py-3 border-b border-gray-700/50">
        <Button variant="ghost" size="sm" onClick={prevMonth} className="text-gray-300 hover:bg-white/10">
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <span className="text-gray-100 font-medium">
          {MONTHS[month]} {year}
        </span>
        <Button variant="ghost" size="sm" onClick={nextMonth} className="text-gray-300 hover:bg-white/10">
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>

      {isAssigner && assignees.length > 0 && (
        <div className="flex items-center gap-3 px-6 py-3 border-b border-gray-700/50">
          <label htmlFor="calendar-assignee" className="text-sm text-gray-400">
            Assignee
          </label>
          <select
            id="calendar-assignee"
            value={selectedSubmitterId}
            onChange={(event) => setSelectedSubmitterId(event.target.value)}
            className="rounded-md border border-gray-600 bg-gray-800 px-3 py-1.5 text-sm text-gray-100"
          >
            {assignees.map((assignee: any) => (
              <option key={assignee.id} value={assignee.id}>
                {assignee.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Calendar Grid */}
      <div className="min-h-0 flex-1 overflow-y-auto p-6">
        {isLoading || isSubmissionsLoading ? (
          <p className="text-gray-400 text-sm text-center py-8">Loading calendar...</p>
        ) : isSubmissionsError ? (
          <p className="text-red-400 text-sm text-center py-8">
            Failed to load submission statistics.
          </p>
        ) : (
          <>
            {/* Day headers */}
            <div className="grid grid-cols-7 gap-1 mb-2">
              {DAYS.map((d) => (
                <div key={d} className="text-center text-xs text-gray-500 font-medium py-1">
                  {d}
                </div>
              ))}
            </div>

            {/* Weeks */}
            <div className="space-y-1">
              {weeks.map((week, wi) => (
                <div key={wi} className="grid grid-cols-7 gap-1">
                  {week.map((day, di) => {
                    if (!day) {
                      return <div key={di} className="aspect-square" />;
                    }

                    const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
                    const entryColor = dateColorMap[dateStr];
                    const isNeutralDueDate =
                      entryColor === "red" && dateStr >= todayDate;
                    const color = isNeutralDueDate ? undefined : entryColor;
                    const colorConfig = color ? COLOR_MAP[color] : null;
                    const isToday =
                      day === now.getDate() &&
                      month === now.getMonth() &&
                      year === now.getFullYear();

                    const submissionId = submissionByDate.get(dateStr);

                    return (
                      <button
                        key={di}
                        type="button"
                        className={`aspect-square flex items-center justify-center rounded-lg text-sm relative transition-colors ${
                          isToday ? "ring-2 ring-blue-400" : ""
                        } ${
                          colorConfig
                            ? `${colorConfig.bg}/20 ${colorConfig.text} font-medium`
                            : isNeutralDueDate
                              ? "bg-gray-400/10 text-gray-300"
                              : "text-gray-400 hover:bg-gray-800"
                        }`}
                        title={colorConfig ? `${dateStr}: ${colorConfig.label}` : dateStr}
                        aria-label={`${dateStr}${submissionId ? ": View submission" : ": No submission"}`}
                        onClick={() => {
                          if (submissionId) setSelectedSubmissionId(submissionId);
                        }}
                      >
                        {day}
                        {colorConfig && (
                          <span
                            className={`absolute bottom-0.5 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full ${colorConfig.bg}`}
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>

            {/* Legend */}
            <div className="flex flex-wrap gap-4 mt-6 pt-4 border-t border-gray-700/50">
              {Object.entries(COLOR_MAP).map(([key, config]) => (
                <div key={key} className="flex items-center gap-2 text-xs">
                  <span className={`w-3 h-3 rounded-full ${config.bg}`} />
                  <span className="text-gray-400">
                    {config.label}
                    {key === "green" && ` (${allAcceptedPercentage}%)`}
                    {key === "red" && ` (${pastDuePercentage}%)`}
                    {key === "yellow" &&
                      ` (${partiallyAcceptedPercentage}%)`}
                  </span>
                </div>
              ))}
            </div>
            <div className="mt-3 flex items-center gap-2 text-xs text-gray-400">
              <span
                className="h-3 w-3 rounded-full"
                style={{
                  background:
                    "linear-gradient(90deg, #22c55e 50%, #ef4444 50%)",
                }}
              />
              <p>
                Past expected days: {filledDays} filled, {notFilledDays} not
                filled.
              </p>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default CalendarStatus;
