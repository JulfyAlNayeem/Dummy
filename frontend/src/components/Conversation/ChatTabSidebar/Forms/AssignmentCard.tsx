import { useState, JSX } from "react";
import {
  ChevronDown,
  ChevronUp,
  CalendarDays,
  Users,
  Clock,
  FileText,
  XCircle,
  Trash2,
  UserCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  useDeactivateAssignmentMutation,
  useDeleteAssignmentMutation,
  useGetSubmissionsQuery,
  useUpdateAssignmentReviewerMutation,
} from "@/redux/api/formApi";
import { useFetchConversationByIdQuery } from "@/redux/api/conversationApi";
import { useUserAuth } from "@/context-reducer/UserAuthContext";
import { useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";

import FormFiller from "./FormFiller";
import SubmissionReviewer from "./SubmissionReviewer";
import CalendarStatus from "./CalendarStatus";

const FREQUENCY_LABELS = {
  daily: "Daily",
  weekly: "Weekly",
  "bi-weekly": "Bi-weekly",
  monthly: "Monthly",
};

/**
 * Displays a single form assignment card with expandable details.
 * Actions differ based on whether the user is the assigner (reviewer) or assignee.
 */
const AssignmentCard = ({ assignment, conversationId }: any): JSX.Element => {
  const { user }: any = useUserAuth();
  const [expanded, setExpanded] = useState<boolean>(false);
  const [isEditingReviewer, setIsEditingReviewer] = useState<boolean>(false);
  const [selectedReviewerId, setSelectedReviewerId] = useState<string>("");
  const [searchParams, setSearchParams] = useSearchParams();

  const [deactivateAssignment, { isLoading: isDeactivating }]: any =
    useDeactivateAssignmentMutation();
  const [deleteAssignment, { isLoading: isDeleting }]: any =
    useDeleteAssignmentMutation();
  const [updateAssignmentReviewer, { isLoading: isUpdatingReviewer }]: any =
    useUpdateAssignmentReviewerMutation();
  const modalAssignmentId = searchParams.get("formAssignment");
  const modalView = searchParams.get("formView");
  const isCalendarOpen =
    modalAssignmentId === assignment._id && modalView === "calendar";
  const isReviewOpen =
    modalAssignmentId === assignment._id && modalView === "review";
  const isFillerOpen =
    modalAssignmentId === assignment._id && modalView === "fill";
  const isHistoryOpen =
    modalAssignmentId === assignment._id && modalView === "history";

  const isAssigner =
    (assignment.assigner?._id || assignment.assigner || assignment.assignedBy?._id)
      ?.toString() === user?._id?.toString();
  const isReviewer =
    (assignment.reviewer?._id || assignment.reviewer || assignment.assigner?._id || assignment.assigner)
      ?.toString() === user?._id?.toString();
  const isAssignee = assignment.assignees?.some(
    (a: any) => (a.userId || a.user?._id || a._id)?.toString() === user?._id?.toString()
  );
  const { data: conversationData, isLoading: isLoadingConversation }: any =
    useFetchConversationByIdQuery(
      { chatId: conversationId, userId: user?._id },
      {
        skip:
          !isEditingReviewer ||
          !conversationId ||
          conversationId === "new" ||
          !user?._id,
      }
    );
  const reviewerOptions = (conversationData?.participants || []).filter(
    (person: any) =>
      String(typeof person === "string" ? person : person?._id) !==
      String(user?._id)
  );

  const form = assignment.form;
  const today = new Date().toISOString().slice(0, 10);
  const { data: todaySubmissionsData, isLoading: isCheckingToday } =
    useGetSubmissionsQuery(
      {
        assignmentId: assignment._id,
        startDate: `${today}T00:00:00.000Z`,
        endDate: `${today}T23:59:59.999Z`,
      },
      { skip: !isAssignee || assignment.isActive === false }
    );
  const isFilledToday = (todaySubmissionsData?.submissions || []).some(
    (submission: any) =>
      new Date(submission.dueDate).toISOString().slice(0, 10) === today
  );

  const handleDeactivate = async (): Promise<void> => {
    if (!assignment.isActive) return;
    if (!window.confirm("Deactivate this assignment? Assignees will no longer be able to submit responses.")) {
      return;
    }

    try {
      await deactivateAssignment(assignment._id).unwrap();
      toast.success("Assignment deactivated.");
    } catch (error) {
      toast.error(error?.data?.message || "Failed to deactivate assignment.");
    }
  };

  const openAssignmentView = (
    view: "calendar" | "review" | "fill" | "history"
  ): void => {
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set("formAssignment", assignment._id);
    nextParams.set("formView", view);
    setSearchParams(nextParams);
  };

  const closeAssignmentView = (): void => {
    if (modalAssignmentId !== assignment._id) return;
    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete("formAssignment");
    nextParams.delete("formView");
    setSearchParams(nextParams, { replace: true });
  };

  const handleDelete = async (): Promise<void> => {
    if (
      !window.confirm(
        "Permanently delete this assignment and all its submissions? The reusable form will be kept."
      )
    ) {
      return;
    }

    try {
      await deleteAssignment(assignment._id).unwrap();
      toast.success("Assignment and submissions deleted.");
    } catch (error) {
      toast.error(error?.data?.message || "Failed to delete assignment.");
    }
  };

  const saveReviewer = async (): Promise<void> => {
    if (!selectedReviewerId) {
      toast.error("Select someone to monitor this form.");
      return;
    }
    try {
      await updateAssignmentReviewer({
        assignmentId: assignment._id,
        reviewerId: selectedReviewerId,
      }).unwrap();
      setIsEditingReviewer(false);
      toast.success("Form monitor updated.");
    } catch (error) {
      toast.error(error?.data?.message || "Failed to update the form monitor.");
    }
  };

  return (
    <>
    <div className="bg-gray-800/60 rounded-lg border border-gray-700/50 overflow-hidden">
      {/* Header */}
      <button
        className="w-full flex items-center justify-between px-4 py-3 hover:bg-gray-800/80 transition-colors"
        onClick={() => setExpanded(!expanded)}
      >
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <FileText className="h-4 w-4 text-blue-400 flex-shrink-0" />
          <div className="text-left min-w-0">
            <span className="text-gray-100 text-sm font-medium block truncate">
              {form?.name || "Form"}
            </span>
            <div className="flex items-center gap-2 mt-0.5">
              <Badge
                variant="outline"
                className="text-[10px] px-1.5 py-0 border-gray-600 text-gray-400"
              >
                {FREQUENCY_LABELS[assignment.frequency] || assignment.frequency}
              </Badge>
              {isReviewer && (
                <span className="text-[10px] text-green-400">Reviewer</span>
              )}
              {isAssignee && !isAssigner && (
                <span className="text-[10px] text-blue-400">Assigned</span>
              )}
              {assignment.isActive === false && (
                <span className="text-[10px] text-gray-400">Inactive</span>
              )}
            </div>
          </div>
        </div>
        {expanded ? (
          <ChevronUp className="h-4 w-4 text-gray-400" />
        ) : (
          <ChevronDown className="h-4 w-4 text-gray-400" />
        )}
      </button>

      {/* Expanded Details */}
      {expanded && (
        <div className="px-4 pb-4 pt-1 space-y-3 border-t border-gray-700/30">
          {/* Info */}
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="flex items-center gap-1.5 text-gray-400">
              <Users className="h-3 w-3" />
              {assignment.assignees?.length || 0} assignee{assignment.assignees?.length !== 1 ? "s" : ""}
            </div>
            <div className="flex items-center gap-1.5 text-gray-400">
              <Clock className="h-3 w-3" />
              {FREQUENCY_LABELS[assignment.frequency]}
            </div>
            <div className="flex items-center gap-1.5 text-gray-400">
              <FileText className="h-3 w-3" />
              {form?.fields?.length || 0} question{(form?.fields?.length || 0) !== 1 ? "s" : ""}
            </div>
            <div className="flex items-center gap-1.5 text-gray-400">
              <CalendarDays className="h-3 w-3" />
              Since {new Date(assignment.startDate || assignment.createdAt).toLocaleDateString()}
            </div>
          </div>

          {assignment.isSelfAssigned && isAssignee && (
            <div className="space-y-2 rounded-md border border-gray-700/50 p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-xs text-gray-400">
                  <UserCheck className="h-3.5 w-3.5" />
                  Monitor: {assignment.reviewer?.name || "Not selected"}
                </span>
                {!isEditingReviewer && (
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-7 text-xs text-blue-400"
                    onClick={() => {
                      setSelectedReviewerId(
                        assignment.reviewer?._id ||
                          (typeof assignment.reviewer === "string"
                            ? assignment.reviewer
                            : "")
                      );
                      setIsEditingReviewer(true);
                    }}
                  >
                    Change
                  </Button>
                )}
              </div>
              {isEditingReviewer && (
                <>
                  {isLoadingConversation ? (
                    <p className="text-xs text-gray-500">Loading participants...</p>
                  ) : reviewerOptions.length === 0 ? (
                    <p className="text-xs text-gray-500">
                      No other conversation participants are available.
                    </p>
                  ) : (
                    <select
                      value={selectedReviewerId}
                      onChange={(event) =>
                        setSelectedReviewerId(event.target.value)
                      }
                      className="w-full rounded-md border border-gray-600 bg-gray-800 px-3 py-2 text-xs text-gray-100"
                    >
                      <option value="" disabled>
                        Select a monitor
                      </option>
                      {reviewerOptions.map((person: any) => {
                        const id =
                          typeof person === "string" ? person : person._id;
                        const name =
                          typeof person === "string"
                            ? "User"
                            : person.name || "User";
                        return (
                          <option key={id} value={String(id)}>
                            {name}
                          </option>
                        );
                      })}
                    </select>
                  )}
                  <div className="flex justify-end gap-2">
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 text-xs text-gray-400"
                      onClick={() => setIsEditingReviewer(false)}
                      disabled={isUpdatingReviewer}
                    >
                      Cancel
                    </Button>
                    <Button
                      size="sm"
                      className="h-7 bg-blue-600 text-xs hover:bg-blue-700"
                      onClick={saveReviewer}
                      disabled={
                        isUpdatingReviewer ||
                        isLoadingConversation ||
                        reviewerOptions.length === 0 ||
                        !selectedReviewerId
                      }
                    >
                      {isUpdatingReviewer ? "Saving..." : "Save"}
                    </Button>
                  </div>
                </>
              )}
            </div>
          )}

          {/* Assignee names */}
          {assignment.assignees && assignment.assignees.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {assignment.assignees.map((a) => (
                <Badge
                  key={a._id || a.userId}
                  variant="secondary"
                  className="bg-gray-700 text-gray-300 text-[10px] capitalize"
                >
                  {a.user?.name || a.name || "User"}
                </Badge>
              ))}
            </div>
          )}

          {/* Actions */}
          <div className="flex flex-wrap gap-2 pt-1">
            {/* Calendar view for everyone */}
            <Button
              size="sm"
              variant="outline"
              className="border-gray-600 text-gray-700 hover:bg-gray-700 text-xs gap-1"
              onClick={() => openAssignmentView("calendar")}
            >
              <CalendarDays className="h-3.5 w-3.5" /> Calendar
            </Button>

            {/* Fill form (assignees only) */}
            {isAssignee && assignment.isActive !== false && (
              <Button
                size="sm"
                className="bg-blue-600 hover:bg-blue-700 text-white text-xs gap-1"
                onClick={() => openAssignmentView("fill")}
                disabled={isCheckingToday || isFilledToday}
                aria-label={
                  isFilledToday
                    ? "This form is already filled today"
                    : "Fill this form"
                }
              >
                <FileText className="h-3.5 w-3.5" />
                {isCheckingToday
                  ? "Checking..."
                  : isFilledToday
                    ? "Filled"
                    : "Fill Form"}
              </Button>
            )}

            {isAssignee && (
              <Button
                size="sm"
                variant="outline"
                className="border-gray-600 text-gray-700 hover:bg-gray-700 text-xs gap-1"
                onClick={() => openAssignmentView("history")}
              >
                <FileText className="h-3.5 w-3.5" /> My Submissions
              </Button>
            )}

            {/* Review submissions (assigner only) */}
            {isReviewer && (
              <Button
                size="sm"
                className="bg-green-600 hover:bg-green-700 text-white text-xs gap-1"
                onClick={() => openAssignmentView("review")}
              >
                <FileText className="h-3.5 w-3.5" /> Review
              </Button>
            )}

            {/* Deactivate (assigner only) */}
            {isAssigner && assignment.isActive !== false && (
              <Button
                size="sm"
                variant="ghost"
                className="text-red-400 hover:bg-red-500/10 text-xs gap-1"
                onClick={handleDeactivate}
                disabled={isDeactivating}
              >
                <XCircle className="h-3.5 w-3.5" />
                {isDeactivating ? "Deactivating..." : "Deactivate"}
              </Button>
            )}
            {isAssigner && (
              <Button
                size="sm"
                variant="ghost"
                className="text-red-400 hover:bg-red-500/10 text-xs gap-1"
                onClick={handleDelete}
                disabled={isDeleting}
              >
                <Trash2 className="h-3.5 w-3.5" />
                {isDeleting ? "Deleting..." : "Delete"}
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
    <Dialog
      open={isCalendarOpen || isReviewOpen || isFillerOpen || isHistoryOpen}
      onOpenChange={(open) => {
        if (!open) closeAssignmentView();
      }}
    >
      <DialogContent className="flex h-[85vh] min-h-0 w-[calc(100vw-2rem)] max-w-4xl flex-col overflow-hidden border-gray-700 bg-gray-900 p-0 text-gray-100">
        <DialogTitle className="sr-only">
          {isCalendarOpen
            ? "Assignment calendar"
            : isReviewOpen
              ? "Review submissions"
              : isHistoryOpen
                ? "My submissions"
              : "Fill form"}
        </DialogTitle>
        {modalView === "calendar" && isCalendarOpen && (
          <CalendarStatus assignment={assignment} onClose={closeAssignmentView} />
        )}
        {modalView === "review" && isReviewOpen && (
          <SubmissionReviewer assignment={assignment} onClose={closeAssignmentView} />
        )}
        {isFillerOpen && isAssignee && assignment.isActive !== false && (
          <FormFiller assignment={assignment} onClose={closeAssignmentView} />
        )}
        {isHistoryOpen && isAssignee && (
          <SubmissionReviewer
            assignment={assignment}
            onClose={closeAssignmentView}
            readOnly
          />
        )}
      </DialogContent>
    </Dialog>
    </>
  );
};

export default AssignmentCard;
