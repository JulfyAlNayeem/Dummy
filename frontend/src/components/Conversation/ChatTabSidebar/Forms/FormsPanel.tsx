// @ts-nocheck
import { useState } from "react";
import {
  ArrowLeft,
  Plus,
  Search,
  ClipboardList,
  Globe,
  Lock,
  Archive,
  Pencil,
  UserPlus,
  MoreVertical,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  useGetMyFormsQuery,
  useGetMyAssignmentsQuery,
  useSearchPublicFormsQuery,
  useGetAssignmentsByConversationQuery,
  useArchiveFormMutation,
} from "@/redux/api/formApi";
import toast from "react-hot-toast";
import { useSearchParams } from "react-router-dom";

import FormCreator from "./FormCreator";
import FormAssigner from "./FormAssigner";
import AssignmentCard from "./AssignmentCard";

/**
 * Main Forms management panel.
 * Tabs: Assignments (for this conversation), My Forms, Public Forms
 */
const FormsPanel = ({ conversationId, onClose }: any): JSX.Element => {
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedTab = searchParams.get("formsTab");
  const activeTab = ["assignments", "my-forms", "public"].includes(requestedTab)
    ? requestedTab
    : "assignments";
  const formsView = searchParams.get("formsView");
  const selectedFormId = searchParams.get("formId");
  const [publicSearch, setPublicSearch] = useState<string>('');

  // Queries
  const { data: myFormsData, isLoading: loadingMyForms }: any =
    useGetMyFormsQuery();
  const { data: publicFormsData, isLoading: loadingPublic }: any =
    useSearchPublicFormsQuery(publicSearch);
  const { data: assignmentsData, isLoading: loadingAssignments }: any =
    useGetAssignmentsByConversationQuery(conversationId, {
      skip: !conversationId || conversationId === 'new',
    });
  const { data: myAssignmentsData, isLoading: loadingMyAssignments }: any =
    useGetMyAssignmentsQuery();
  const [archiveForm, { isLoading: isArchiving }]: any = useArchiveFormMutation();

  const myForms = myFormsData?.forms || [];
  const publicForms = publicFormsData?.forms || [];
  const assignments = assignmentsData?.assignments || [];
  const myAssignments = myAssignmentsData?.assignments || [];
  const allForms = [...myForms, ...publicForms];
  const selectedForm = allForms.find((form) => form._id === selectedFormId);
  const isFormAssignedToCurrentUser = (form: any) =>
    myAssignments.some(
      (assignment) =>
        assignment.isActive !== false &&
        (assignment.form?._id || assignment.form)?.toString() ===
          form._id?.toString()
    );

  const updateFormsUrl = (
    updates: Record<string, string | null>,
    replace = false
  ) => {
    const nextParams = new URLSearchParams(searchParams);
    Object.entries(updates).forEach(([key, value]) => {
      if (value) nextParams.set(key, value);
      else nextParams.delete(key);
    });
    setSearchParams(nextParams, { replace });
  };

  const handleTabChange = (tab: string) => {
    updateFormsUrl({ formsTab: tab });
  };

  const openFormsView = (view: string, form?: any) => {
    updateFormsUrl({
      formsTab: view === "assign" || view === "self-assign" ? "my-forms" : activeTab,
      formsView: view,
      formId: form?._id || null,
    }, false);
  };

  const closeFormsView = (tab = activeTab) => {
    updateFormsUrl({ formsTab: tab, formsView: null, formId: null }, true);
  };

  const handleDeleteForm = async (formId) => {
    if (!window.confirm("Delete this form? It will be archived and any active assignments will be deactivated.")) {
      return;
    }

    try {
      await archiveForm(formId).unwrap();
      toast.success("Form deleted.");
    } catch (error) {
      toast.error(error?.data?.message || "Failed to delete form.");
    }
  };

  // ─── Sub-views ───

  if (formsView === "create" || formsView === "edit") {
    return (
      <FormCreator
        form={formsView === "edit" ? selectedForm : null}
        onClose={() => {
          closeFormsView();
        }}
        onCreated={() => closeFormsView("my-forms")}
      />
    );
  }

  if ((formsView === "assign" || formsView === "self-assign") && selectedForm) {
    return (
      <FormAssigner
        form={selectedForm}
        conversationId={conversationId}
        selfAssign={formsView === "self-assign"}
        onClose={() => {
          closeFormsView();
        }}
        onAssigned={() => closeFormsView("assignments")}
      />
    );
  }

  // ─── Main Panel ───
  return (
    <div className="flex flex-col h-full max-w-full bg-gray-900 text-gray-100">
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
        <ClipboardList className="h-5 w-5 text-blue-400" />
        <h2 className="text-lg font-semibold text-gray-100 flex-1">Forms</h2>
        <Button
          size="sm"
          className="bg-blue-600 hover:bg-blue-700 text-white gap-1"
          onClick={() => openFormsView("create")}
        >
          <Plus className="h-4 w-4" /> New Form
        </Button>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={handleTabChange} className="flex-1 flex flex-col overflow-hidden">
        <TabsList className="w-full justify-start bg-gray-800/50 border-b border-gray-700 rounded-none px-4">
          <TabsTrigger value="assignments" className="data-[state=active]:bg-gray-700 text-gray-300 data-[state=active]:text-white">
            Assignments
            {assignments.length > 0 && (
              <Badge variant="secondary" className="ml-1.5 h-5 px-1.5 text-[10px] bg-blue-500/20 text-blue-400">
                {assignments.length}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="my-forms" className="data-[state=active]:bg-gray-700 text-gray-300 data-[state=active]:text-white">
            My Forms
          </TabsTrigger>
          <TabsTrigger value="public" className="data-[state=active]:bg-gray-700 text-gray-300 data-[state=active]:text-white">
            Public
          </TabsTrigger>
        </TabsList>

        {/* ─── Assignments Tab ─── */}
        <TabsContent value="assignments" className="flex-1 overflow-y-auto p-4 space-y-3 mt-0">
          {loadingAssignments ? (
            <p className="text-gray-400 text-sm text-center py-8">Loading assignments...</p>
          ) : assignments.length === 0 ? (
            <div className="text-center py-12 text-gray-400">
              <ClipboardList className="h-10 w-10 mx-auto mb-3 opacity-50" />
              <p className="text-sm">No form assignments yet</p>
              <p className="text-xs mt-1">Create a form and assign it to start</p>
            </div>
          ) : (
            assignments.map((assignment) => (
              <AssignmentCard
                key={assignment._id}
                assignment={assignment}
                conversationId={conversationId}
              />
            ))
          )}
        </TabsContent>

        {/* ─── My Forms Tab ─── */}
        <TabsContent value="my-forms" className="flex-1 overflow-y-auto p-4 space-y-2 mt-0">
          {loadingMyForms ? (
            <p className="text-gray-400 text-sm text-center py-8">Loading...</p>
          ) : myForms.length === 0 ? (
            <div className="text-center py-12 text-gray-400">
              <ClipboardList className="h-10 w-10 mx-auto mb-3 opacity-50" />
              <p className="text-sm">No forms created yet</p>
              <Button
                size="sm"
                variant="outline"
                className="mt-3 border-gray-600 text-gray-600 hover:bg-gray-700"
                onClick={() => openFormsView("create")}
              >
                <Plus className="h-4 w-4 mr-1" /> Create your first form
              </Button>
            </div>
          ) : (
            myForms.map((form) => (
              <FormListItem
                key={form._id}
                form={form}
                onAssign={() => openFormsView("assign", form)}
                onSelfAssign={() => openFormsView("self-assign", form)}
                onEdit={() => openFormsView("edit", form)}
                onDelete={() => handleDeleteForm(form._id)}
                isDeleting={isArchiving}
                isSelfAssigned={isFormAssignedToCurrentUser(form)}
                isCheckingAssignments={loadingMyAssignments}
              />
            ))
          )}
        </TabsContent>

        {/* ─── Public Forms Tab ─── */}
        <TabsContent value="public" className="flex-1 overflow-y-auto p-4 space-y-3 mt-0">
          <div className="relative mb-2">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Search public forms..."
              value={publicSearch}
              onChange={(e) => setPublicSearch(e.target.value)}
              className="pl-9 bg-gray-800 border-gray-700 text-gray-100"
            />
          </div>
          {loadingPublic ? (
            <p className="text-gray-400 text-sm text-center py-8">Searching...</p>
          ) : publicForms.length === 0 ? (
            <p className="text-gray-400 text-sm text-center py-8">No public forms found</p>
          ) : (
            publicForms.map((form) => (
              <FormListItem
                key={form._id}
                form={form}
                onAssign={() => openFormsView("assign", form)}
                onSelfAssign={() => openFormsView("self-assign", form)}
                showCreator
                isSelfAssigned={isFormAssignedToCurrentUser(form)}
                isCheckingAssignments={loadingMyAssignments}
              />
            ))
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
};

// ─── Form List Item (reused in My Forms & Public tabs) ───

const FormListItem = ({
  form,
  onAssign,
  onSelfAssign,
  onEdit,
  onDelete,
  isDeleting,
  isSelfAssigned,
  isCheckingAssignments,
  showCreator = false,
}: any): JSX.Element => {
  const actions = [
    onSelfAssign && {
      label: isCheckingAssignments
        ? "Checking..."
        : isSelfAssigned
          ? "Assigned to me"
          : "Assign to me",
      icon: <UserPlus className="h-4 w-4" />,
      onClick: onSelfAssign,
      disabled: isCheckingAssignments || isSelfAssigned,
    },
    onEdit && {
      label: "Edit",
      icon: <Pencil className="h-4 w-4" />,
      onClick: onEdit,
    },
    onDelete && {
      label: "Delete",
      icon: <Archive className="h-4 w-4" />,
      onClick: onDelete,
      disabled: isDeleting,
    },
    onAssign && {
      label: "Assign",
      icon: <UserPlus className="h-4 w-4" />,
      onClick: onAssign,
    },
  ].filter(Boolean);

  return (
  <div className="flex items-center justify-between bg-gray-800/60 rounded-lg px-4 py-3 hover:bg-gray-800 transition-colors">
    <div className="flex-1 min-w-0">
      <div className="flex items-center gap-2">
        <span className="text-gray-100 text-sm font-medium truncate">
          {form.name}
        </span>
        {form.visibility === "public" ? (
          <Globe className="h-3 w-3 text-green-400 flex-shrink-0" />
        ) : (
          <Lock className="h-3 w-3 text-yellow-400 flex-shrink-0" />
        )}
      </div>
      <div className="flex items-center gap-2 mt-0.5">
        <span className="text-gray-400 text-xs">
          {form.fields?.length || 0} question{(form.fields?.length || 0) !== 1 ? "s" : ""}
        </span>
        {showCreator && form.creator?.name && (
          <span className="text-gray-500 text-xs">by {form.creator.name}</span>
        )}
      </div>
    </div>
    <div className="hidden sm:flex items-center gap-2 ml-3">
      {onSelfAssign && (
        <Button
          size="sm"
          variant="outline"
          className="border-blue-500 bg-blue-600/20 text-blue-200 hover:bg-blue-600/40 gap-1"
          onClick={onSelfAssign}
          disabled={isCheckingAssignments || isSelfAssigned}
        >
          <UserPlus className="h-3.5 w-3.5" />
          {isCheckingAssignments
            ? "Checking..."
            : isSelfAssigned
              ? "Assigned to me"
              : "Assign to me"}
        </Button>
      )}
      {onEdit && (
        <Button
          size="sm"
          variant="default"
          className="border border-blue-500 bg-blue-600 text-white hover:bg-blue-300 gap-1"
          onClick={onEdit}
        >
          <Pencil className="h-3.5 w-3.5" /> Edit
        </Button>
      )}
      {onDelete && (
        <Button
          size="sm"
          variant="default"
          className="border border-red-500 bg-red-600 text-white hover:bg-red-500 gap-1"
          onClick={onDelete}
          disabled={isDeleting}
        >
          <Archive className="h-3.5 w-3.5" /> Delete
        </Button>
      )}
      <Button
        size="sm"
        variant="default"
        className="border border-green-500 bg-green-600 text-white hover:bg-green-500 gap-1"
        onClick={onAssign}
      >
        Assign
      </Button>
    </div>
    <div className="ml-2 sm:hidden">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            size="icon"
            variant="ghost"
            className="h-9 w-9 text-gray-300 hover:bg-gray-700"
            aria-label={`Actions for ${form.name}`}
          >
            <MoreVertical className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="bg-gray-800 border-gray-700 text-gray-100  z-[130]">
          {actions.map((action) => (
            <DropdownMenuItem
              key={action.label}
              disabled={action.disabled}
              onSelect={action.onClick}
              className="focus:bg-gray-700 focus:text-white  z-[130]"
            >
              {action.icon}
              {action.label}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  </div>
  );
};

export default FormsPanel;
